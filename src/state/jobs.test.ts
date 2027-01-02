import { strToU8 } from 'fflate';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { booksLeft, jobLine, makeBook, pickBook, timeLeft, useJob, type Job } from './jobs';
import { useBilli } from './store';

const phone = vi.hoisted(() => ({ file: { name: '', text: '' }, full: false, told: [] as string[][], saved: [] as string[] }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-document-picker', () => ({ getDocumentAsync: async () => ({ canceled: !phone.file.name, assets: [{ name: phone.file.name, uri: 'x' }] }) }));
vi.mock('../services/files', () => ({ readPicked: async () => strToU8(phone.file.text), loadText: async () => '', saveText: async (id: string) => { if (phone.full) throw new Error('no room'); phone.saved.push(id); } }));
vi.mock('../services/notify', () => ({ tell: async (...a: string[]) => { phone.told.push(a); } }));

const s = () => useBilli.getState(), job = () => useJob.getState().job!;
const para = 'It was a bright cold day in April, and the clocks were being wound. Nobody spoke.', story = `CHAPTER I\n\n${para}\n\nCHAPTER II\n\n${para}\n\nCHAPTER III\n\n${para}`;
const pick = async (name: string, text: string) => { phone.file = { name, text }; return pickBook(); };
beforeEach(() => { s().reset(); s().begin({ age: 30, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 }); s().subscribe_('reader', false); phone.told = []; phone.saved = []; phone.full = false; useJob.setState({ job: null }); });

describe('14.8 Failed conversions and repeat uploads don’t count', () => {
  it('a book that is ready counts once', async () => { expect(booksLeft()).toBe(4); await pick('lamp.txt', story); expect(booksLeft()).toBe(4); await makeBook(); expect(job().state).toBe('ready'); expect(booksLeft()).toBe(3); expect(s().uploads).toMatchObject([{ title: 'lamp', source: 'upload', chapterSizes: [expect.any(Number), expect.any(Number), expect.any(Number)] }]); });
  it('the same file again doesn’t', async () => { for (let i = 0; i < 2; i++) { await pick('lamp.txt', story); await makeBook(); } expect(booksLeft()).toBe(3); expect(s().uploads).toHaveLength(1); expect(job().why).toMatch(/already had this one/); });
  it('a book that failed doesn’t, and can be tried again', async () => { phone.full = true; await pick('lamp.txt', story); await makeBook(); expect(job().state).toBe('failed'); expect(booksLeft()).toBe(4); phone.full = false; await pick('lamp.txt', story); await makeBook(); expect(booksLeft()).toBe(3); });
});

describe('14.4 A file that can’t be opened says why', () => {
  it('in plain words, and nothing is used up', async () => { for (const [name, text, why] of [['a.pdf', '%PDF-1.7', /EPUB, Word or text/], ['a.mp3', 'x', /isn’t a book/], ['a.azw3', 'x', /Only a Kindle/], ['a.txt', '  ', /no words/]] as const) { await pick(name, text); expect(job().state).toBe('failed'); expect(job().why).toMatch(why); } expect(booksLeft()).toBe(4); });
});

describe('14.9 The reader sees the chapter and the time left', () => {
  const at = (p: Partial<Job>) => ({ id: '', title: 'x', author: '', genre: 'fantasy' as const, state: 'working' as const, done: 0, total: 0, ...p });
  it('chapter by chapter', async () => { const seen: string[] = []; const stop = useJob.subscribe(({ job: j }) => { if (j?.state === 'working') seen.push(jobLine(j).split(',')[0]); }); await pick('lamp.txt', story); await makeBook(); stop(); expect([...new Set(seen)]).toEqual(['Opening the file', 'Sorting chapter 1 of 3', 'Sorting chapter 2 of 3', 'Sorting chapter 3 of 3']); });
  it('going by the chapters done so far', () => { const now = 1_000_000, left = (p: Partial<Job>) => timeLeft(at(p), now); expect(left({ total: 10, since: now })).toBe(''); expect(left({ done: 2, total: 10, since: now - 60_000 })).toBe('about 4 minutes left'); expect(left({ done: 9, total: 10, since: now - 180_000 })).toBe('less than a minute left'); });
});

describe('11.7 The reader is told when a book is ready, or when it failed', () => {
  it('each time', async () => { await pick('lamp.txt', story); await makeBook(); phone.full = true; await pick('other.txt', `${story} Again.`); await makeBook(); expect(phone.told).toEqual([['ready', 'lamp is ready.'], ['failed', 'other couldn’t be prepared.']]); });
});
