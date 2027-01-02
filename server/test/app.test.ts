import Anthropic from '@anthropic-ai/sdk';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, describe, it } from 'node:test';
import { groupHere } from '../../src/books/group.ts';
import { BookError } from '../../src/books/types.ts';
import { createApp, type Parts } from '../src/app.ts';

const open: ReturnType<typeof createApp>[] = [];
after(() => open.forEach((s) => s.close()));
const beats: Parts['beats'] = async (c) => ({ beats: groupHere(c.sentences.map((text, i) => ({ n: i + 1, text, para: i }))), use: { calls: 1, input: 1000, output: 1000, here: 0 } });
async function up(p: Partial<Parts> = {}) {
  const s = createApp({ beats, pdf: async () => ({ title: 'T', author: '', chapters: [{ title: 'One', paragraphs: ['x'] }] }), ...p });
  open.push(s);
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  const at = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  return (path: string, body?: unknown, headers: Record<string, string> = {}) => fetch(at + path, body === undefined ? { headers } : { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers });
}
const ask = { title: 'One', sentences: ['First.', 'Second.', 'Third.'], paragraphs: [0, 0, 1] };

describe('14.5 The server turns a chapter into beats', () => {
  it('answers with beats', async () => {
    const call = await up(), r = await call('/beats', ask);
    assert.equal(r.status, 200);
    assert.deepEqual(((await r.json()) as { beats: { sentences: number[] }[] }).beats.flatMap((b) => b.sentences), [1, 2, 3]);
    assert.equal((await call('/health')).status, 200);
    assert.equal((await call('/else')).status, 404);
  });
  it('turns away what isn’t a chapter', async () => {
    const call = await up();
    for (const b of ['no', '[]', {}, { ...ask, sentences: [] }, { ...ask, sentences: [1] }, { ...ask, paragraphs: [0] }]) assert.equal((await call('/beats', b)).status, 400);
  });
  it('stops at the daily limit, for one address and for everyone', async () => {
    const call = await up({ daily: { each: 6, all: 9 }, proxied: true }), from = (ip: string) => call('/beats', ask, { 'x-forwarded-for': `9.9.9.9, ${ip}` });
    assert.deepEqual([(await from('1.1.1.1')).status, (await from('1.1.1.1')).status, (await from('1.1.1.1')).status], [200, 200, 429]);
    assert.deepEqual([(await from('2.2.2.2')).status, (await from('2.2.2.2')).status], [200, 429]);
  });
  it('says why a PDF can’t be read, and when the model is out of reach', async () => {
    const call = await up({ pdf: async () => { throw new BookError('empty'); }, beats: async () => { throw new Anthropic.APIConnectionError({ message: 'down' }); } });
    const r = await call('/pdf', 'x'); assert.equal(r.status, 422); assert.deepEqual(await r.json(), { why: 'empty' });
    assert.equal((await call('/beats', ask)).status, 503);
  });
  it('17.4 logs how much was read, and never what', async () => {
    const lines: string[] = [], call = await up({ log: (l) => lines.push(l) });
    await call('/beats', { title: 'Secret title', sentences: ['A private sentence.'] });
    assert.match(lines[0], /1 sentences, 1 beats/); assert.ok(!/Secret|private/.test(lines.join()));
  });
  it('lets in only the websites it was told about', async () => {
    const call = await up({ origins: ['https://billi.example'] });
    assert.equal((await call('/health', undefined, { origin: 'https://billi.example' })).headers.get('access-control-allow-origin'), 'https://billi.example');
    assert.equal((await call('/health', undefined, { origin: 'https://other.example' })).headers.get('access-control-allow-origin'), null);
  });
});
