import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SCENES } from './cat/scenes';

/* Every feature of the design document has a number in docs/FEATURES.md, and every test starts with one. */

type Kind = 'rules' | 'screens' | 'server';
const files = (dir: string, good: RegExp): string[] => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => good.test(f) && !f.includes('node_modules')).map((f) => `${dir}/${f}`);
const TESTS: Record<Kind, string[]> = { rules: files('src', /\.test\.ts$/), screens: files('tests/screens', /\.test\.ts$/), server: files('server/test', /\.test\.ts$/) };
/** The numbers that a file's groups and tests start with. */
const numbers = (file: string) => [...readFileSync(file, 'utf8').matchAll(/\b(?:describe|it|test)(?:\.\w+\(.*?\))?\(\s*['"`](\d+\.\d+) /g)].map((m) => m[1]);
const tested = Object.fromEntries(Object.entries(TESTS).map(([kind, list]) => [kind, new Set(list.flatMap(numbers))])) as Record<Kind, Set<string>>;
const listed = new Map([...readFileSync('docs/FEATURES.md', 'utf8').matchAll(/^\| (\d+\.\d+) \| .+ \| ([a-z, ]+) \|$/gm)].map((m) => [m[1], m[2].split(', ') as Kind[]]));

describe('The list of features', () => {
  it('has all of them, in order', () => {
    const last = [4, 9, 10, 13, 10, 7, 8, 5, 4, 10, 8, 2, 7, 10, 13, 7, 5, 5];
    expect([...listed.keys()]).toEqual(last.flatMap((n, i) => Array.from({ length: n }, (_, k) => `${i + 1}.${k + 1}`)));
  });
  it.each(['rules', 'screens', 'server'] as const)('says exactly which ones have tests of the kind “%s”', (kind) => {
    const says = [...listed].filter(([, kinds]) => kinds.includes(kind)).map(([n]) => n);
    expect([...tested[kind]].sort()).toEqual(says.sort());
  });
});

const code = (good: (f: string) => boolean) => files('src', /\.tsx?$/).filter((f) => !/\.test\./.test(f) && good(f)).map((f) => [f, readFileSync(f, 'utf8')] as const);

describe('13.2 A sound or a vibration comes from her drawing, never from a button', () => {
  const app = code((f) => /^src\/(screens|ui|state)\//.test(f)), name = (f: string) => f.split('/').pop();
  it('because one file passes on what her drawings ask for', () => {
    expect(app.filter(([, text]) => /services\/buzz'/.test(text)).map(([f]) => name(f))).toEqual(['cast.ts']);
    expect(app.find(([f]) => f.endsWith('cast.ts'))![1]).toContain("d.onCue = (kind, name) => { if (kind === 'hush') hush(name);");
  });
  it('and turning a page is the only thing a screen plays by itself', () => {
    const calls = app.filter(([f]) => !f.endsWith('cast.ts')).flatMap(([f, text]) => [...text.matchAll(/(?<![.\w])(?:play|buzz|hush)\([^)]*\)/g)].map((m) => `${name(f)}: ${m[0]}`));
    expect(calls.sort()).toEqual(["FullPage.tsx: play('page')", "Onboarding.tsx: play('page')"]);
  });
});

describe('16.3 Every scene is used somewhere', () => {
  const uses = [...code((f) => !/src\/cat\/scenes\.ts$/.test(f)).map(([, text]) => text), readFileSync('scripts/make-notice-pictures.ts', 'utf8')].map((text) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('\n');
  it.each(Object.keys(SCENES))('%s', (id) => { expect(uses).toMatch(new RegExp(`(?<![\\w#])${id}(?!\\w)`)); });
});
