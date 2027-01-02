import { GENRES, type Genre } from '../books/types.ts';
import { seeded } from '../cat/draw.ts';

/** One memory for each finished book. The laboratory is implied, never shown. */
export const MEMORIES: { title: string; text: string }[] = [
  { title: 'The warm dark', text: 'Before the canal there was a warm dark place, and two hearts on either side of me. They were bigger than mine. I think they were reading.' },
  { title: 'The light that hummed', text: 'There was a light in the ceiling that never slept. It hummed one note, all night. I still leave the room when I hear that note.' },
  { title: 'White sleeves', text: 'White sleeves came and went. I don’t remember any faces. One of the sleeves smelled of oranges.' },
  { title: 'The bowl', text: 'They gave me bowls and wrote down what I left. I left everything. They underlined it.' },
  { title: 'The night voice', text: 'One of the sleeves read its reports aloud, to stay awake. I was never hungry on those nights. Nobody wrote that down.' },
  { title: 'Six hooks', text: 'There were six hooks by the door, and six brass tags. Mine was the second.' },
  { title: 'Through the wall', text: 'Someone behind the wall purred before breakfast. Someone else was never impressed. We didn’t meet, but I would know them anywhere.' },
  { title: 'The box', text: 'They put a ball in front of me, and a mouse made of felt. I read the label on the box. It was the best thing in the room.' },
  { title: 'Two words', text: 'A sleeve looked at me and said two words: “no result”. I had learned the word “result” that morning. I was so full.' },
  { title: 'Side by side', text: 'I saw them once, through a door. They sat with their heads tilted the same way, looking at a page someone had dropped.' },
  { title: 'The carrier', text: 'It was raining when they carried me out. I counted the steps. Somebody had once read me the numbers.' },
  { title: 'The canal', text: 'I sat under the bridge for a long time. Then a light stopped at the edge of the water, and it was you.' },
];

export const TRAITS: Record<Genre, { word: string; line: string }> = {
  mystery: { word: 'Inquisitive', line: 'looks under things twice' },
  poetry: { word: 'Dreamy', line: 'watches rain like a film' },
  science: { word: 'Exact', line: 'counts the stairs' },
  horror: { word: 'Brave', line: 'goes first into dark rooms' },
  humour: { word: 'Playful', line: 'hides, badly, on purpose' },
  romance: { word: 'Tender', line: 'leans on whoever is nearest' },
  adventure: { word: 'Bold', line: 'sleeps facing the door' },
  fantasy: { word: 'Fanciful', line: 'greets the moon' },
  history: { word: 'Wise', line: 'remembers where everything was' },
  motivation: { word: 'Determined', line: 'always tries the jump again' },
};
export const GENRE_NAME: Record<Genre, string> = {
  mystery: 'Mystery', poetry: 'Poetry', science: 'Science', horror: 'Horror', humour: 'Humour',
  romance: 'Romance', adventure: 'Adventure', fantasy: 'Fantasy', history: 'History', motivation: 'Motivation',
};
/** The six sides of her character, and the kinds of book that feed each of them. */
export const SIDES: { name: string; from: Genre[] }[] = [
  { name: 'Inquisitive', from: ['mystery', 'science'] }, { name: 'Dreamy', from: ['poetry', 'fantasy'] }, { name: 'Tender', from: ['romance'] },
  { name: 'Wise', from: ['history', 'motivation'] }, { name: 'Brave', from: ['horror', 'adventure'] }, { name: 'Playful', from: ['humour'] },
];
export const sidesOf = (taste: Partial<Record<Genre, number>>) => SIDES.map((s) => ({ ...s, beats: s.from.reduce((a, g) => a + (taste[g] ?? 0), 0) }));

/** The two kinds of book that have shaped her most. */
export const traitsOf = (taste: Partial<Record<Genre, number>>) =>
  GENRES.filter((g) => (taste[g] ?? 0) >= 10).sort((a, b) => taste[b]! - taste[a]!).slice(0, 2).map((g) => ({ genre: g, beats: taste[g]!, ...TRAITS[g] }));

/** Her diary. A later, bigger thing replaces a smaller one on the same day. */
const LINES = {
  word: [1, 'Today’s word was “{word}”. I said it to the window.', 'I learned “{word}”. I plan to use it at breakfast.'],
  quote: [2, 'You kept a sentence today. I saw you. I kept it too.', 'You stopped at a sentence for a long time. I didn’t move, so you could hear it.'],
  safe: [3, 'A short visit, but a real one. I ate. I only watched the door a little.', 'Five beats. Small, warm, enough.'],
  missed: [3, 'Nobody read today. I sat on the book to keep it warm.', 'Quiet day. I turned a page by myself. It isn’t the same.'],
  book: [4, 'A new book: {book}. I have smelled all four corners.', 'We began {book}. I like how it opens.'],
  goal: [5, '{n} beats today. I glowed so much I could see under the sofa.', 'The whole goal. I lay down and didn’t need to dream.', 'You stayed until I was full. I noticed.'],
  item: [5, 'I own {item} now. I am a cat with belongings.', 'I wore {item} today. I walked past the mirror four times.'],
  gift: [6, 'I brought you {gift}. Please don’t ask where it came from.', 'I left {gift} by your book. It took me all afternoon to choose.'],
  rain: [6, 'It rained on me. I would like it written down that it rained on me.'],
  healed: [7, 'I sneezed twice. Then you read, and I forgot to sneeze.'],
  grew: [8, 'The mark on the door is higher than I remember. Everything else is lower.'],
  shelter: [8, 'It’s clean here, and nobody knows my name out loud. I’m keeping our place in the book.'],
  home: [9, 'Home. I am pretending I wasn’t worried.'],
  finished: [9, 'We finished {book}. I walked round the last page three times, in case there was more.'],
  met: [10, 'A person came with a light, and then with a page. I have decided to stay.'],
} as const;
export type Entry = keyof typeof LINES;
export const entryRank = (e: Entry): number => LINES[e][0];
export function diaryLine(e: Entry, day: string, fill: Record<string, string | number> = {}): string {
  const list = LINES[e].slice(1) as string[];
  const pick = list[Math.floor(seeded(Number(day.replace(/-/g, '')))() * list.length)];
  return pick.replace(/\{(\w+)\}/g, (_, k) => String(fill[k] ?? ''));
}

/** What she brings home when the streak grows. */
export const GIFTS = [
  { id: 'leaf', name: 'a good leaf' }, { id: 'feather', name: 'a feather' }, { id: 'button', name: 'a brass button' },
  { id: 'mouse', name: 'a toy mouse' }, { id: 'shell', name: 'a shell' }, { id: 'acorn', name: 'an acorn' },
  { id: 'bell', name: 'a small bell' }, { id: 'pebble', name: 'a warm pebble' }, { id: 'key', name: 'a key to nothing' },
  { id: 'string', name: 'a piece of string' }, { id: 'stamp', name: 'an old stamp' }, { id: 'petal', name: 'a petal' },
] as const;
export type GiftId = (typeof GIFTS)[number]['id'];
export const giftFor = (streak: number) => GIFTS[(streak - 1) % GIFTS.length];
