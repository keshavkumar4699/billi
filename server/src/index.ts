import Anthropic from '@anthropic-ai/sdk';
import { createApp } from './app.ts';
import { MODEL, chapterToGroups } from './beats.ts';
import { readPdf } from './pdf.ts';

const number = (v: string | undefined, or: number) => (Number(v) > 0 ? Number(v) : or);
const claude = new Anthropic({ maxRetries: 4, timeout: 120_000 }), port = number(process.env.PORT, 8787);

const app = createApp({
  beats: (c, signal) => chapterToGroups(claude, c, signal), pdf: readPdf,
  daily: { each: number(process.env.BILLI_DAILY_EACH, 60_000), all: number(process.env.BILLI_DAILY_ALL, 2_000_000) },
  origins: (process.env.BILLI_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean),
  proxied: process.env.BILLI_PROXIED === '1', log: (l) => console.log(new Date().toISOString(), l),
});
app.listen(port, () => console.log(`billi server on port ${port}, using ${MODEL}`));
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { app.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
