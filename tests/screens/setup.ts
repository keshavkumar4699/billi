import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TestProject } from 'vitest/node';

declare module 'vitest' { export interface ProvidedContext { app: string } }

const KIND: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };

/** The app is built as if this were its server. Nothing is there: each test answers for it, or sees that it was asked. */
export const SERVER = 'https://beats.example';

/** Builds the app for the browser once and serves it for as long as the tests run. */
export default async function setup(project: TestProject) {
  const root = fileURLToPath(new URL('../../', import.meta.url)), dist = join(root, 'node_modules/.cache/billi-screens');
  execFileSync(process.execPath, [join(root, 'node_modules/expo/bin/cli'), 'export', '-p', 'web', '--output-dir', dist], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, EXPO_OFFLINE: '1', CI: '1', EXPO_PUBLIC_BILLI_SERVER: SERVER } });
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)), file = join(dist, path === '/' ? 'index.html' : path);
    try {
      const body = file.startsWith(dist) ? await readFile(file) : null;
      res.writeHead(body ? 200 : 403, { 'content-type': KIND[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  project.provide('app', `http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  return () => new Promise<void>((ok) => { server.close(() => ok()); server.closeAllConnections(); });
}
