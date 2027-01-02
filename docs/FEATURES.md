# What billi does, and how each part is tested

Every feature in billi's design document has a number here. Each test that checks a feature starts with the same number, so the tests for one feature can be run on their own. A test of its own (`src/features.test.ts`) fails when a feature in this list has no test, or when a test uses a number that isn't listed.

There are three kinds of tests:

| Tests | What they check | Run them |
| --- | --- | --- |
| rules | How she lives: care, weather, alerts, drawing, sentences, sounds | `npm test` |
| screens | The whole app in a real browser, used with a finger | `npm run test:screens` |
| server | The server that reads PDFs and sorts sentences | `cd server && npm test` |

To run one feature, add its number and a space:

```bash
npm test -- -t "5.4 "
```

```bash
npm run test:screens -- -t "5.4 "
```

## 1. The cat

| No. | What it does | Tests |
| --- | --- | --- |
| 1.1 | Everyone starts with the same black cat, C2, from the canal. | rules |
| 1.2 | Five more cats from the same laboratory wait in the Shop, with the same brass tag. | screens |
| 1.3 | The six cats match the artwork: shape, colours and face. | rules |
| 1.4 | Each finished book unlocks one piece of her past. The experiments are only hinted at. | rules |

## 2. The first visit

| No. | What it does | Tests |
| --- | --- | --- |
| 2.1 | A short story comes before the first screen. It needs no upload. | screens |
| 2.2 | The age comes first. 14 or under turns on child mode. | rules, screens |
| 2.3 | By the canal she wants neither company nor food, until a book falls open. | screens |
| 2.4 | One swipe and her ear twitches. A few more and her belly glows. | screens |
| 2.5 | There is a faded tag on her collar. | screens |
| 2.6 | The reader names her. | screens |
| 2.7 | The reader picks a kind of book, then a book from the app, or adds their own. | screens |
| 2.8 | The reader promises 20, 40 or 80 beats a day, and is then asked about notifications. | screens |
| 2.9 | A guide shows what each tab is for. | screens |

## 3. The tabs

| No. | What it does | Tests |
| --- | --- | --- |
| 3.1 | Five tabs, shown as icons with no names: Reading, Inventory, Cat, Memory, Profile. Reading opens first. | screens |
| 3.2 | Sliding left or right changes the tab, in 0.4 seconds. | screens |
| 3.3 | Inventory holds the books: a card to go on reading, search, sorting, shelves, and what is new, being read or finished. | rules, screens |
| 3.4 | Inventory also holds her things, her gifts, and a clear way to the Shop at the top. | screens |
| 3.5 | The Cat tab is about her: name, growth, character, clothes, companion and streak. | screens |
| 3.6 | Memory is a journey. It keeps finished books with their time and scrolls, words, quotes, likes, notes, pins, shares, her diary, her past and the memorial. | screens |
| 3.7 | Profile has the name, badges, goal, alerts, quiet hours, sound, vibration, child mode, backup, deleting, the AI notice, help and the plan. | screens |
| 3.8 | The Shop is not a tab. It opens from Inventory. | screens |
| 3.9 | While she is at the shelter, the Cat tab is empty and points to the Shop. | screens |
| 3.10 | Badges are in Profile and nowhere else. | screens |

## 4. Reading

| No. | What it does | Tests |
| --- | --- | --- |
| 4.1 | One screen holds 1 to 3 sentences that finish a thought. Only a quote or an unfinished phrase makes it longer. | rules, screens |
| 4.2 | Swiping up brings the next beat, and down the last one. | screens |
| 4.3 | A beat counts only when it stayed long enough to be read, and only once. | rules, screens |
| 4.4 | She lives at the bottom of the screen, behind the words, which stay easy to read. | screens |
| 4.5 | A counter shows how far she is from a full belly. | screens |
| 4.6 | Like, save, note and share. | rules, screens |
| 4.7 | A tap on a word shows its meaning and keeps the word in Memory. | rules, screens |
| 4.8 | A long press on a word is a highlighter. It can run on into the next beats. | screens |
| 4.9 | A long press beside the words opens more options, such as pin. | screens |
| 4.10 | A tap on the cat tickles her. | screens |
| 4.11 | A full page is there at any point. | rules, screens |
| 4.12 | She eats at around 8 in the morning and 7 in the evening. | rules, screens |
| 4.13 | The place is kept in every book. | rules, screens |

## 5. Care

| No. | What it does | Tests |
| --- | --- | --- |
| 5.1 | Five beats a day keep her safe. Fewer is a missed day. | rules, screens |
| 5.2 | From five beats on, her belly fills by the share of the goal. | rules |
| 5.3 | The full goal fills her belly and clears every missed day at once. | rules, screens |
| 5.4 | Day 1 hungry, day 4 weak, day 7 at the shelter. | rules, screens |
| 5.5 | On day 6 the reader is asked. | rules, screens |
| 5.6 | The shelter costs 20 cents a day and never more than $6, paid once in the Shop. | rules, screens |
| 5.7 | After 30 days at the shelter she is gone. A memorial stays, and someone new can move in. | rules, screens |
| 5.8 | Child mode has no fee and no death. Three days with a full goal bring her home. | rules, screens |
| 5.9 | After the shelter she is shy for a few days. | rules |
| 5.10 | Hunger comes before everything else, and shows in every tab. | rules, screens |

## 6. Growing up together

| No. | What it does | Tests |
| --- | --- | --- |
| 6.1 | She grows with the time spent reading, in three stages. | rules, screens |
| 6.2 | What she hears shapes her character. | rules, screens |
| 6.3 | A streak counts days with a full goal, and brings small gifts. | rules, screens |
| 6.4 | Long streaks earn badges. | rules, screens |
| 6.5 | Reading, new clothes, toys and spring fill her hearts. They can’t be bought. | rules, screens |
| 6.6 | She answers to her name, learns the usual hour, greets the reader then, and keeps a diary. | rules, screens |
| 6.7 | Trust grows over weeks. She starts at a distance and comes closer. | rules |

## 7. Weather

| No. | What it does | Tests |
| --- | --- | --- |
| 7.1 | Her weather follows the reader’s area once they allow it. The question comes when weather is first shown. | rules, screens |
| 7.2 | Without a place, she has mild seasons of her own. | rules, screens |
| 7.3 | In child mode a parent picks the region. The phone’s place is never used. | rules, screens |
| 7.4 | Rain makes her wet, then ill. A raincoat or coming indoors keeps her dry. | rules, screens |
| 7.5 | Each day left out in the rain adds one missed day. | rules, screens |
| 7.6 | Five beats heal her and take those days back. | rules, screens |
| 7.7 | Reading to her in the rain counts double for her hearts. | rules, screens |
| 7.8 | She is sleepy in summer, lively in winter and happiest in spring. | rules, screens |

## 8. Companions

| No. | What it does | Tests |
| --- | --- | --- |
| 8.1 | While either reader reads five beats a day, both cats are safe. | rules, screens |
| 8.2 | The seven days start only when both have stopped. | rules |
| 8.3 | Two cats are paired without a chat. | screens |
| 8.4 | When a pair ends, the usual rules apply from that day. | rules |
| 8.5 | The two cats visit each other. | rules, screens |

## 9. The sitter

| No. | What it does | Tests |
| --- | --- | --- |
| 9.1 | Nuru reads only to a cat without a companion. | rules, screens |
| 9.2 | Nuru comes only when the reader has switched that on. | rules, screens |
| 9.3 | 180 beats beyond the goal save one sitter day, up to five. | rules |
| 9.4 | New readers start with two sitter days. | rules |

## 10. Shop and plans

| No. | What it does | Tests |
| --- | --- | --- |
| 10.1 | There are no coins. Everything for her is free and kept. | rules, screens |
| 10.2 | The trial is three days with one book of the reader’s own, for adults and children. | rules, screens |
| 10.3 | Two plans, by the month or the year. | rules, screens |
| 10.4 | The shelter fee goes up in the store’s steps. | screens |
| 10.5 | A new cat costs $10. | rules, screens |
| 10.6 | The Shop shows how many books are left this month. | screens |
| 10.7 | The price and the terms are shown before the free days begin. | screens |
| 10.8 | When a plan lapses she is paused, asleep and safe. | rules, screens |
| 10.9 | Purchases can be restored. | screens |
| 10.10 | A plan can be stopped. | screens |

## 11. Alerts

| No. | What it does | Tests |
| --- | --- | --- |
| 11.1 | What needs the reader shows in the app first. | rules, screens |
| 11.2 | One notification a day at most, except for failed books and the warning before a loss. | rules |
| 11.3 | Quiet hours are respected, and are the reader’s own. | rules, screens |
| 11.4 | Hunger is told on day 1 and day 6, the shelter on day 7, and a loss one week before. | rules |
| 11.5 | The trial is told on day 1 and at its end, a plan three days before it renews and when it lapses. | rules |
| 11.6 | The sitter, a broken streak, and weather only when it makes her ill. | rules |
| 11.7 | A book is announced when it is ready or when it failed. | rules |
| 11.8 | She is in the picture, with a paw on the book. | rules |

## 12. Her messages

| No. | What it does | Tests |
| --- | --- | --- |
| 12.1 | What she says to an adult, word for word. | rules |
| 12.2 | What she says in child mode, word for word. | rules |

## 13. Touch and sound

| No. | What it does | Tests |
| --- | --- | --- |
| 13.1 | Vibration and sound each have a section and a switch of their own. | rules, screens |
| 13.2 | A sound or a vibration comes from her drawing, never from a button, and ends with what made it. Turning a page is the one exception. | rules |
| 13.3 | Each row of the vibration table. | rules |
| 13.4 | Each row of the sound table. | rules |
| 13.5 | Child mode is quieter and softer. | rules |
| 13.6 | The silent switch wins, and she never stops the reader’s own music. | rules |
| 13.7 | With reduced motion she holds a still pose. | screens |

## 14. Books of one’s own

| No. | What it does | Tests |
| --- | --- | --- |
| 14.1 | EPUB, Word and text files are read on the phone. | rules, screens |
| 14.2 | MOBI, AZW3, FB2, RTF, ODT and HTML become text first. | rules |
| 14.3 | PDFs are read by the server. | screens, server |
| 14.4 | A book that can’t be opened says why: locked, damaged, empty or only pictures. | rules, screens, server |
| 14.5 | Sentences go out with numbers, and only numbers come back. | rules, screens, server |
| 14.6 | The AI model gets the document’s instruction and answers in the document’s form. | server |
| 14.7 | Every sentence is there once and in order, whatever the model answers. Otherwise billi’s own rules split the text. | rules, screens, server |
| 14.8 | Failed books and repeat uploads don’t count. | rules, screens |
| 14.9 | The reader sees the chapter and the time left, and can go on reading something else. | rules, screens |
| 14.10 | The first upload says that the text goes to an AI model. | screens |

## 15. How she moves

| No. | What it does | Tests |
| --- | --- | --- |
| 15.1 | She answers a tap on the very next drawing. | rules |
| 15.2 | One tap is a look. More taps tip her over. | rules |
| 15.3 | Twelve drawings a second, and she is never frozen. | rules |
| 15.4 | What hangs from her follows two drawings late. | rules |
| 15.5 | When two things happen at once, the more important one wins. | rules |
| 15.6 | After a touch she goes back to how she was. | rules |
| 15.7 | Moods wait for the reader to settle. | rules |
| 15.8 | Scenes blend in over 0.2 seconds and out over 0.3. | rules |
| 15.9 | A mood holds its last two drawings as a slow loop. | rules |
| 15.10 | Cut paper: flat shapes in the eight colours, no outlines, no shading. | rules |
| 15.11 | With reduced motion she holds the fifth drawing. | rules |
| 15.12 | Sound and vibration play only with their drawing. | rules |
| 15.13 | What the app tells her, by the document’s names. | rules |

## 16. Her scenes

| No. | What it does | Tests |
| --- | --- | --- |
| 16.1 | 89 scenes of six drawings each. | rules |
| 16.2 | Every scene has the document’s length, place, timing, sound and touch. | rules |
| 16.3 | Every scene is used somewhere. | rules |
| 16.4 | Mealtime shows what was really read. | rules |
| 16.5 | Leaving the app shows her going to bed. | rules |
| 16.6 | The cats in the Shop each move at their own pace. | rules |
| 16.7 | While the app waits, she waits too. | screens |

## 17. The reader’s own things

| No. | What it does | Tests |
| --- | --- | --- |
| 17.1 | A backup brings everything back. | rules, screens |
| 17.2 | Notes, quotes and words can be taken out as text. | screens |
| 17.3 | Everything can be deleted. | screens |
| 17.4 | Nothing leaves the phone without the reader, and the server never writes down what was read. | rules, server |
| 17.5 | In child mode, a parent buys and decides. | screens |

## 18. The look

| No. | What it does | Tests |
| --- | --- | --- |
| 18.1 | Every tab is a place with its own colours. | rules |
| 18.2 | The icons are cut-paper signs with a white rim. | rules |
| 18.3 | Words can be read on every colour. | rules |
| 18.4 | Everything that can be tapped is at least 44 points wide and high. | screens |
| 18.5 | Every screen fits a small phone, a usual one and a tablet. Nothing is cut off and nothing overlaps. | rules, screens |

## Not built yet

These parts of the document need something that isn’t there yet. The app says so where a reader would look for them.

- **Scanned books.** Nothing reads pictures of pages yet, so there is no warning about poor scans and no monthly number of scans. A PDF of pictures is refused with the reason.
- **Real payments.** Buying is only pretend until the plans, the fee and the new cat exist in the App Store and Google Play.
- **Companions who are real readers.** That needs accounts and a server. Until then there is a practice friend, and it says that it is one. There are no invite codes and no notifications from a companion.
- **Reading on two phones.** There is no syncing. A backup file moves everything to another phone.
- **Her voice.** The meow, chirp, trill, mew, whimper and sneeze should be recordings of a real cat. They are silent until the files are added. See `assets/sounds/README.md`.

## Decided while building

The document leaves these open, or they work better this way.

- One cat lives with the reader at a time. Another can move in when nobody does.
- A rainy day is one with three hours of rain or more. She is indoors on her first day home from the shelter.
- In a rainy week she reaches the shelter in four days, as the document says. The question of day 6 is never skipped.
- She grows after 15 minutes of reading and again after 2 hours. Trust takes 21 days with reading.
- A book counts as finished when at least half of it was really read.
- When two notifications fall on one day, the more important one is sent.
- The page is turned on the page itself (scene T1). Scenes O1 and O10 hold their last drawing, M0 ends at home, and N6 has a plain background.
- Away from her room, a paused cat sleeps in a loaf (M8) and not in her bed (N10).
- The hungry mew comes once a day and not in every tab.
- Four small scenes were added for toys, a nap and her name: X1 to X4.
