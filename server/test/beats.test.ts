import Anthropic from '@anthropic-ai/sdk';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { problemWith, type Group } from '../../src/books/group.ts';
import { chapterToGroups, windows, type Claude } from '../src/beats.ts';

const beat = (...sentences: number[]): Group => ({ sentences, mood: 'calm', quote: false });
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const good = (a: number, b: number) => range(a, b).map((n) => beat(n));
type Ask = Parameters<Claude['messages']['parse']>[0];
type Reply = { stop_reason: string; beats: Group[] | null } | Error;
/** Stands in for Claude. Each call gets the sentence numbers it was asked about. */
function fake(reply: (from: number, to: number, text: string, call: number) => Reply) {
  const asked: { text: string; body: Ask }[] = [];
  const parse = async (body: Ask) => {
    const text = body.messages[0].content as string, [, a, b] = /Group sentences (\d+) to (\d+):/.exec(text)!;
    asked.push({ text, body });
    const r = reply(Number(a), Number(b), text, asked.length);
    if (r instanceof Error) throw r;
    return { stop_reason: r.stop_reason, parsed_output: r.beats && { beats: r.beats }, usage: { input_tokens: 100, output_tokens: 50 } };
  };
  return { asked, claude: { messages: { parse } } as unknown as Claude };
}
const done = (beats: Group[]): Reply => ({ stop_reason: 'end_turn', beats });
const chapter = (n: number, per = 4) => ({ title: 'One', sentences: range(1, n).map((i) => `Sentence number ${i} is here.`), paragraphs: range(0, n - 1).map((i) => Math.floor(i / per)) });

describe('14.6 The model gets the document’s instruction, and answers in the document’s form', () => {
  const words = 'Group these numbered sentences into beats of 1 to 3 sentences, each a complete thought. Keep a memorable quote in one beat, even if it runs longer. For each beat, give the cat\'s mood: calm, curious, happy, sad, tense, scared, inspired or sleepy. Judge only from the text so far, to avoid spoilers. Return sentence numbers, never rewritten text.';
  it('word for word', async () => {
    const { claude, asked } = fake((a, b) => done(good(a, b)));
    await chapterToGroups(claude, chapter(4));
    assert.ok((asked[0].body.system as string).includes(words));
  });
  it('a list of beats, each with its sentence numbers, a mood and whether it is a quote', async () => {
    const answer = { beats: [{ sentences: [1], mood: 'curious', quote: false }, { sentences: [2, 3, 4, 5], mood: 'inspired', quote: true }] };
    const { claude, asked } = fake(() => done(answer.beats as Group[]));
    const { beats } = await chapterToGroups(claude, chapter(5));
    assert.deepEqual(beats, answer.beats);
    const format = asked[0].body.output_config!.format as { type: string; schema: { properties: { beats: { items: { required: string[]; properties: { mood: { enum: string[] } } } } } } };
    assert.equal(format.type, 'json_schema');
    const beat = format.schema.properties.beats.items;
    assert.deepEqual([...beat.required].sort(), ['mood', 'quote', 'sentences']);
    assert.deepEqual([...beat.properties.mood.enum].sort(), ['calm', 'curious', 'happy', 'inspired', 'sad', 'scared', 'sleepy', 'tense']);
  });
});

describe('14.7 Code checks that every sentence comes back once, in order', () => {
  it('14.5 sends numbered sentences, and asks the right model for the right shape', async () => {
    const { claude, asked } = fake((a, b) => done(good(a, b)));
    const { beats, use } = await chapterToGroups(claude, chapter(6, 3));
    assert.equal(problemWith(beats, 6), null);
    assert.equal(asked.length, 1);
    assert.match(asked[0].text, /^Chapter: One\n\nGroup sentences 1 to 6:\n1\. Sentence number 1 is here\.\n2\. .*\n3\. .*\n\n4\. /);
    assert.equal(asked[0].body.model, 'claude-haiku-5-5');
    assert.ok(!('temperature' in asked[0].body) && !('thinking' in asked[0].body));
    assert.deepEqual(use, { calls: 1, input: 100, output: 50, here: 0 });
  });
  it('cuts a long chapter at paragraphs and shows what came before', async () => {
    const { claude, asked } = fake((a, b) => done(good(a, b)));
    const { beats } = await chapterToGroups(claude, chapter(400));
    assert.equal(problemWith(beats, 400), null);
    assert.equal(asked.length, 3);
    const second = asked.find((x) => !x.text.includes('Group sentences 1 to'))!;
    assert.match(second.text, /Already grouped:\n\d+\. /);
    for (const [from] of windows(chapter(400).sentences.map((text, i) => ({ n: i + 1, text, para: Math.floor(i / 4) })))) assert.equal(from % 4, 0);
  });
  it('doesn’t leave a few sentences in a window of their own', () => { assert.deepEqual(windows(range(1, 160).map((n) => ({ n, text: 'x', para: n }))), [[0, 160]]); });
  it('asks once more when a sentence is missing, and says which', async () => {
    const { claude, asked } = fake((a, b, _t, call) => done(call === 1 ? [beat(1), beat(3, 4)] : good(a, b)));
    const { beats, use } = await chapterToGroups(claude, chapter(4));
    assert.equal(problemWith(beats, 4), null);
    assert.equal(use.here, 0);
    assert.match(asked[1].text, /expected sentence 2, got 3/);
  });
  it('splits a passage itself after two bad answers, and keeps the good windows', async () => {
    const { claude } = fake((a, b) => (a === 1 ? done([beat(2), beat(1)]) : done(good(a, b))));
    const { beats, use } = await chapterToGroups(claude, chapter(300));
    assert.equal(problemWith(beats, 300), null);
    assert.equal(use.here, 1);
  });
  it('doesn’t ask again when a passage is declined', async () => {
    const { claude, asked } = fake(() => ({ stop_reason: 'refusal', beats: null }));
    const { beats } = await chapterToGroups(claude, chapter(5));
    assert.equal(problemWith(beats, 5), null);
    assert.equal(asked.length, 1);
  });
  it('treats a cut-off or unreadable answer as a bad one', async () => {
    for (const r of [{ stop_reason: 'max_tokens', beats: null }, new Anthropic.AnthropicError('bad json')] as Reply[]) {
      const { claude, asked } = fake(() => r);
      assert.equal(problemWith((await chapterToGroups(claude, chapter(5))).beats, 5), null);
      assert.equal(asked.length, 2);
    }
  });
  it('passes on a failure of the service, so the phone can do the work', async () => {
    const { claude } = fake(() => new Anthropic.APIConnectionError({ message: 'down' }));
    await assert.rejects(chapterToGroups(claude, chapter(5)), Anthropic.APIError);
  });
});
