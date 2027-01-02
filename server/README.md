# The book server

Sorts a reader's own book into beats with Claude, and takes PDFs apart. The app works without it: EPUB, MOBI, FB2, Word, text and web pages are then split on the phone by a simpler rule, and PDFs are turned away.

## Run it

```bash
npm install
```

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

```bash
npm start
```

Then tell the app where it is, and start the app again. On a real phone, use your computer's address on the network instead of `localhost`.

```bash
EXPO_PUBLIC_BILLI_SERVER=http://localhost:8787 npx expo start
```

The settings are in [.env.example](.env.example). Use `node --env-file=.env src/index.ts` to read them from a file. The server also uses code from `../src/books`, so deploy the whole repository, not this folder alone.

## See what it does to a book

This prints one chapter twice, once as the phone splits it and once as Claude does, with the price. Use it to judge and adjust the instruction in [src/beats.ts](src/beats.ts).

```bash
npm run try -- path/to/book.epub 3
```

## How it works

| Request | Body | Answer |
| --- | --- | --- |
| `POST /beats` | `{ title, sentences, paragraphs }`, one chapter | `{ beats: [{ sentences: [14], mood: "curious", quote: false }] }` |
| `POST /pdf` | the PDF | `{ title, author, chapters: [{ title, paragraphs }] }` |
| `GET /health` | | `{ ok: true }` |

- **The author's words can't change.** Sentences go to Claude with numbers, and only numbers, moods and quote marks come back.
- **Nothing is lost.** Code checks that every sentence appears once and in order. After two bad answers, or if Claude declines a passage, that passage is split by rule.
- **Nothing is kept.** Books are held in memory while they are worked on. The log says how much was read, never what.
- **Costs are capped.** One address can send 60,000 sentences a day, and everyone together 2,000,000. Both limits start again at midnight UTC and when the server restarts.

It uses Claude Haiku 5.5 at low effort. `BILLI_MODEL` and `BILLI_EFFORT` change that.

## Before you launch

- **Check who is calling.** The address of this server is inside the app, so anyone can find it. Add App Attest on iOS and Play Integrity on Android, or accounts, before you open it to the public. The monthly book limit is only kept on the phone today.
- **Use HTTPS**, and set `BILLI_PROXIED=1` if a proxy adds the caller's address.
- **Scans aren't read yet.** A PDF made of photographs is refused, with a message that says why.
