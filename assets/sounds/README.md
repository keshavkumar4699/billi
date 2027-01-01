# Sounds

The files here are made by `scripts/make-sounds.py`, so they are free to ship.

**Her voice is missing on purpose.** The product spec asks for natural
recordings of her own voice, and a computer-made meow would break the spell.
Until recordings are added, those moments are silent and only vibrate.

To add one, drop an MP3 in this folder and add its name to `FILES` in
`src/services/sound.ts`. Record or buy them with a licence that covers apps.

| Name | When it plays | Length | How it should feel |
| --- | --- | --- | --- |
| `meow` | A tap on her | 0.5 s | Short and soft, rising at the end |
| `mew` | Hungry, or a new cat | 0.6 s | Quiet and pleading, never sharp |
| `chirp` | Tickles, meeting a friend | 0.3 s | Closed mouth, curious |
| `trill` | More tickles, coming home | 0.7 s | A rolled "prrp", happy |
| `whimper` | Sad or frightening beats | 0.8 s | Low, far from the microphone |
| `sneeze` | Sick from the rain | 0.3 s | Tiny |
