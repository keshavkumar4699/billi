import { describe, expect, it } from 'vitest';
import { chapterToBeats, sameWords, sentences, typography } from './split';

describe('4.1 It knows where a sentence ends', () => {
  it('keeps abbreviations and initials together', () => {
    expect(sentences('Mr. Hood met Dr. Brown at 9 a.m. sharp. G. K. Chesterton wrote it.')).toEqual([
      'Mr. Hood met Dr. Brown at 9 a.m. sharp.', 'G. K. Chesterton wrote it.',
    ]);
  });
  it('keeps the speaker with the speech', () => {
    expect(sentences(typography(`"Oh dear!" Alice said. "I am late!"`))).toEqual(['“Oh dear!” Alice said.', '“I am late!”']);
  });
  it('does not split on a question inside a sentence', () => {
    expect(sentences('“Who are you?” said the Caterpillar.')).toHaveLength(1);
  });
  it('splits Hindi at the danda', () => {
    expect(sentences('बिल्ली किताब पढ़ती है। वह खुश है। क्या तुम भी?')).toEqual(['बिल्ली किताब पढ़ती है।', 'वह खुश है।', 'क्या तुम भी?']);
  });
});

describe('14.7 The author’s words stay as they are', () => {
  const paragraphs = [
    'It was late. The rain had stopped. She sat by the door. Nobody came. The lamp was still lit.',
    '"Are you there?" she said.',
    '"I am here," said the book.',
    `"${'I have been waiting for you all evening, and the evening before that one too. '.repeat(3).trim()}"`,
  ];
  const { beats } = chapterToBeats({ title: 'x', paragraphs });

  it('never changes, drops or repeats a word', () => {
    expect(sameWords(paragraphs, beats)).toBe(true);
  });
  it('holds at most 3 sentences unless it is a quote', () => {
    for (const b of beats.filter((x) => !x.text.includes('“'))) expect(sentences(b.text).length).toBeLessThanOrEqual(3);
  });
  it('keeps a long quotation in one beat', () => {
    expect(beats.at(-1)!.text.startsWith('“')).toBe(true);
    expect(beats.at(-1)!.quote).toBe(true);
  });
  it('keeps the lines of a poem', () => {
    const v = chapterToBeats({ title: 'v', verse: true, paragraphs: ['Tiger, tiger,\nburning bright'] });
    expect(v.beats[0].text).toBe('Tiger, tiger,\nburning bright');
  });
});
