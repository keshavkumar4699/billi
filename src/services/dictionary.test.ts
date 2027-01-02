import { describe, expect, it } from 'vitest';
import { lookUp, roots } from './dictionary';

describe('4.7 A tap on a word shows what it means', () => {
  it('finds the form in the dictionary', () => {
    expect(roots('daisies')).toContain('daisy');
    expect(roots('running')).toContain('run');
    expect(roots('Alice’s')).toContain('alice');
    expect(roots('hoped')).toContain('hope');
    expect(roots('happily')).toContain('happy');
  });
  it('explains words from the library', async () => {
    for (const w of ['considering', 'daisies', 'waistcoat-pocket'.split('-')[0], 'hurried', 'Curiouser'.slice(0, 7), 'thought']) expect(await lookUp(w), w).not.toBeNull();
  });
  it('is not fooled by words that mean something to JavaScript', async () => {
    const m = await lookUp('constructor');
    expect(m === null || typeof m.senses[0].text === 'string').toBe(true);
    expect((await lookUp('__proto__'))?.word).toBe('proto');
  });
  it('has nothing for nonsense', async () => { expect(await lookUp('zzgrbl')).toBeNull(); expect(await lookUp('—')).toBeNull(); });
});
