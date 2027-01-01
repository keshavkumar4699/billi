import Anthropic from '@anthropic-ai/sdk';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { z } from 'zod';
import { BookError, type RawBook } from '../../src/books/types.ts';
import { cost, type Chapter, type Use } from './beats.ts';
import type { Group } from '../../src/books/group.ts';

const MB = 1024 * 1024;
const Body = z.object({
  title: z.string().max(400),
  sentences: z.array(z.string().min(1).max(6000)).min(1).max(8000),
  paragraphs: z.array(z.number().int().min(0)).optional(),
}).refine((b) => !b.paragraphs || b.paragraphs.length === b.sentences.length, 'paragraphs must match sentences');

export type Parts = {
  beats: (c: Chapter, signal: AbortSignal) => Promise<{ beats: Group[]; use: Use }>;
  pdf: (bytes: Uint8Array) => Promise<RawBook>;
  /** Sentences a day, for one address and for everyone. Each one costs money. */
  daily?: { each: number; all: number };
  /** Websites that may call this server. The phone app needs none. */
  origins?: string[];
  /** True behind a proxy that adds the caller's address. */
  proxied?: boolean;
  log?: (line: string) => void;
};

class Refused extends Error { status: number; constructor(status: number, why: string) { super(why); this.status = status; } }

async function read(req: IncomingMessage, most: number): Promise<Buffer> {
  if (Number(req.headers['content-length'] ?? 0) > most) throw new Refused(413, 'large');
  const parts: Buffer[] = [];
  let size = 0;
  for await (const p of req) { size += (p as Buffer).length; if (size > most) throw new Refused(413, 'large'); parts.push(p as Buffer); }
  return Buffer.concat(parts);
}

export function createApp({ beats, pdf, daily = { each: 60_000, all: 2_000_000 }, origins = [], proxied = false, log = () => {} }: Parts): Server {
  const used = new Map<string, number>();
  let day = '';
  /** Counts before the work starts, so that many requests at once can't slip past. */
  const spend = (who: string, n: number) => {
    const now = new Date().toISOString().slice(0, 10);
    if (now !== day) { day = now; used.clear(); }
    const mine = (used.get(who) ?? 0) + n, all = (used.get('*') ?? 0) + n;
    if (mine > daily.each || all > daily.all) throw new Refused(429, 'limit');
    used.set(who, mine); used.set('*', all);
  };

  const answer = async (req: IncomingMessage, res: ServerResponse, gone: AbortSignal): Promise<{ status: number; body?: unknown; note?: string }> => {
    const path = (req.url ?? '/').split('?')[0];
    if (req.method === 'GET' && path === '/health') return { status: 200, body: { ok: true } };
    if (req.method === 'OPTIONS') return { status: 204 };
    if (req.method !== 'POST' || (path !== '/beats' && path !== '/pdf')) throw new Refused(404, 'nothing here');
    const sent = proxied ? String(req.headers['x-forwarded-for'] ?? '').split(',').pop()?.trim() : '', who = sent || req.socket.remoteAddress || '?';
    if (path === '/pdf') {
      const bytes = await read(req, 60 * MB);
      spend(who, Math.max(20, Math.round(bytes.length / 20_000)));
      const book = await pdf(new Uint8Array(bytes));
      return { status: 200, body: book, note: `${book.chapters.length} chapters` };
    }
    let json: unknown;
    try { json = JSON.parse((await read(req, 6 * MB)).toString('utf8')); } catch (e) { throw e instanceof Refused ? e : new Refused(400, 'not json'); }
    const body = Body.safeParse(json);
    if (!body.success) throw new Refused(400, 'wrong shape');
    spend(who, body.data.sentences.length);
    const { beats: list, use } = await beats(body.data, gone);
    return { status: 200, body: { beats: list }, note: `${body.data.sentences.length} sentences, ${list.length} beats, ${use.calls} calls, ${use.here} split here, $${cost(use).toFixed(5)}` };
  };

  return createServer(async (req, res) => {
    const t0 = Date.now(), gone = new AbortController(), origin = req.headers.origin;
    res.on('close', () => { if (!res.writableEnded) gone.abort(); });
    let status = 500, body: unknown, note = '';
    try { const a = await answer(req, res, gone.signal); status = a.status; body = a.body; note = a.note ?? ''; }
    catch (e) {
      if (e instanceof Refused) { status = e.status; body = { why: e.message }; }
      else if (e instanceof BookError) { status = 422; body = { why: e.why }; }
      else if (e instanceof Anthropic.APIError) { status = 503; body = { why: 'busy' }; note = `${e.name} ${e.status ?? ''}`; }
      else { body = { why: 'broken' }; note = (e as Error).name; }
    }
    // What was read is never written down: only how much, and how long it took.
    log(`${req.method} ${(req.url ?? '').split('?')[0]} ${status} ${Date.now() - t0} ms${note ? `, ${note}` : ''}`);
    if (res.destroyed) return;
    if (origin && origins.includes(origin)) { res.setHeader('access-control-allow-origin', origin); res.setHeader('access-control-allow-headers', 'content-type'); res.setHeader('vary', 'origin'); }
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(status === 413 ? { connection: 'close' } : {}) });
    res.end(body === undefined ? undefined : JSON.stringify(body));
  });
}
