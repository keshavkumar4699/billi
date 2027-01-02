# billi

![The billi banner: the wordmark, "Read a little. Feed a cat.", and a black cat with a golden edge beside an open book in a meadow](docs/brand/store/play-banner.png)

A book reading app for phones and tablets. Books arrive in **beats**, one to three sentences at a time, and a cat eats every beat you finish. *billi* (बिल्ली) is Hindi for cat.

![Six pictures of the app: reading one small piece, the cat in her room, a walk through Mushroom Deep, her library, kept lines, and an evening](docs/brand/store.png)

- **How to brand it:** [docs/BRANDING.md](docs/BRANDING.md)
- **Every feature, and how each one is tested:** [docs/FEATURES.md](docs/FEATURES.md)
- **The server that sorts books with AI:** [server/README.md](server/README.md)

## Try it

You need [Node](https://nodejs.org) 22 (22.18 or newer), 24 or 26.

```bash
npm install
```

```bash
npm start
```

Then press `w` to open it in a browser. To see it on your phone, install Expo Go and scan the code in the terminal. The phone and the computer need to be on the same network.

To see it as it looks on a tablet or an open foldable, add `?fill` to the browser address and resize the window.

### Put it on an Android phone as a real app

This builds an APK on Expo's servers and gives you a link to install it. It needs a free Expo account.

```bash
npx eas-cli@latest build --profile preview --platform android
```

## Commands

| Command | What it does |
|---|---|
| `npm test` | Checks the rules: hunger, streaks, the shelter, plans, splitting books, and how the cats are drawn |
| `npm run test:screens` | Uses the whole app in a real browser, as a reader would. Needs a browser once: `npx playwright-core install chromium` |
| `npm run typecheck` | Checks the code for type mistakes |
| `npm run build:web` | Builds the browser version into `dist/` |
| `npm run icons` | Redraws the app icons |
| `npm run notices` | Redraws the pictures that come with Android notifications |
| `npm run brand` | Redraws the logo files, the brand boards, the sample posts and the Google Play banner |
| `npm run store-pictures` | Photographs the app for both stores, with the same browser as `npm run test:screens` |

## Where things are

| Folder | What's in it |
|---|---|
| `src/screens` | The five tabs and everything that opens from them |
| `src/screens/memory` | The Memory tab: trail, words, keepsakes, atlas, diary, her past |
| `src/care` | The cat's rules, notices, weather and diary lines. Change a number in `engine.ts` and the whole app follows |
| `src/cat` | The cats, their scenes, the rooms, the lands and the signs, all drawn in code |
| `src/books` | The shelf, opening files, and splitting them into beats |
| `src/state` | What the phone remembers |
| `src/services` | Sound, notices, backup, weather, payments |
| `src/ui` | Buttons, cards, sheets, the paper grain and the clock that moves her |
| `modules/billi-sound` | A small piece of Android code that keeps billi's sounds from taking over the headphone buttons |
| `assets/fonts` | Fraunces, Rubik and Literata, with their free licences. `scripts/make-fonts.py` made them |
| `tests/screens` | The tests that run in a browser |
| `server` | The book server |

## What isn't real yet

| Part | Today | To make it real |
|---|---|---|
| **Payments** | Pretend. Buttons work and nothing is charged | Connect store purchases in `src/services/billing.ts` and turn `SIMULATED` off |
| **Companions** | One labelled practice friend | Needs accounts and a server |
| **AI book sorting** | Built, and never run against the live model. Without the server, the phone uses a simpler rule | Start the [server](server/README.md) and set `EXPO_PUBLIC_BILLI_SERVER` |
| **PDF books** | Only open when the server is running | The same |
| **Scanned books** | Turned away, with a reason | Needs text recognition |
| **Her voice** | Six recordings are missing, so those moments are silent | See [assets/sounds/README.md](assets/sounds/README.md) |

## Before the first store upload

1. **Choose the app's identifier.** `app.billi.reader` in `app.json` is a placeholder, and it can never change after the first upload.
2. **Decide about the shelter.** The [branding guide](docs/BRANDING.md#one-decision-before-you-launch) says why.
3. **Put terms and a privacy policy online**, then add both addresses to `src/services/links.ts`.
4. **Check who calls the book server**, so strangers can't spend your money. The [server notes](server/README.md#before-you-launch) say how.
5. **Pay for weather, or change the provider.** Open-Meteo is free only for apps that don't make money.
6. **Test on a real foldable.** From April 2027 Google Play asks new apps to fill every screen and keep the reader's place when the phone folds. billi does both in a browser.

The [launch checklist](docs/BRANDING.md#launch-checklist) has the rest.

## Good to know

- **Don't run `npm audit fix --force`.** It would swap Expo and the drawing library for very old versions and break the app. The seven notices it lists are in build tools, and that code isn't in the app.
- **Everything stays on the phone.** Notes, quotes, the diary and the cat are saved there only. Profile has a backup file to save and restore.
- **Android's own cloud backup is off on purpose.** The app tells readers that their age never leaves the phone, and `allowBackup: false` in `app.json` keeps that true. On iPhones the same data stays out of iCloud by itself. Only the text of added books goes into the phone's own backup there.
