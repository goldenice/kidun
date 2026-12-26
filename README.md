# Kidun

A text adventure for young children, in pixel art. You play by building
sentences: `give` the `berries` to the `frog`, or `geef` de `bessen` aan de `kikker`.
In Dutch and English.

**Play it: <https://goldenice.github.io/kidun/>** (published on every push to `master`)

```sh
npm install
npm run dev      # play at http://localhost:5173
npm run check    # types and tests
npm run voices   # AI voices for lines nobody has recorded
npm run sounds   # sound effects that have no file yet
npm run build    # static site in dist/
```

Where this is heading, and what is still open: [docs/direction.md](docs/direction.md).

## How it fits together

| Folder | What it does |
| --- | --- |
| `src/content` | The story, as plain data. `demo.ts` is a stand-in. |
| `src/core` | The rules. No screen code. `step(world, state, player, command)` returns the new state and a list of events. |
| `src/art` | Palette, sprites and room backgrounds. |
| `src/view` | Canvas stage, word tiles, story text, voice, sound. |
| `src/voice`, `src/sound` | The recordings, by language and character, and the sound effects. |
| `src/record`, `tools` | The recording page and the AI voice script. Not part of the finished game. |
| `test` | `core.test.ts` tests the rules, `world.test.ts` tests the story. |

## Add a room

Add an entry to `rooms` in `src/content/demo.ts`, and an exit that leads to it.
Each thing says what it looks like, what you see when you look at it, and what
happens when you `take`, `open`, `talk` to it, or give it something:

```ts
owl: {
  noun: { en: 'owl', nl: 'de uil' }, sprite: 'owl', at: [60, 80],
  look: { en: 'A wise old owl.', nl: 'Een wijze oude uil.' },
  on: {
    talk: [
      { if: { has: 'lamp' }, do: [{ by: 'owl', say: { en: 'What a bright lamp!', nl: 'Wat een felle lamp!' } }] },
      { do: [{ challenge: 'spell', then: [{ gain: 'feather' }, { say: { en: 'The owl gives you a feather.', nl: 'De uil geeft je een veer.' } }] }] },
    ],
  },
},
```

The first rule whose `if` holds is used. Then run `npm test`. It explores every
situation a player can reach and fails if any of them is a dead end, if art or
an item is missing, or if a sentence is longer than ten words.

Every text needs both languages, or `npm run check` fails. Dutch nouns include
their article, because the sentence tiles show it.

## Voices

Every line has its own audio file. Your recording is used if there is one,
otherwise the AI voice, otherwise the line is silent.

**Record it yourself.** Run `npm run dev` and open
<http://localhost:5173/record.html>. Pick a language and a character, press
space to start and stop. It saves by itself, cuts off the silence, and evens out
the volume. Reload the game to hear it.

**Let AI do the rest.** `npm run voices` speaks every line that has no audio yet.
It runs on this computer (a Mac with Apple silicon) with
[VoxCPM2](https://github.com/OpenBMB/VoxCPM), which is free to use commercially,
and needs [uv](https://docs.astral.sh/uv). The first run downloads about 5 GB.
It listens back to each line, retries bad ones, and lists the ones to check.

- `npm run voices -- --list` shows what is missing or no longer used.
- `npm run voices -- --lang nl --who frog --redo` makes those again.
- Each character copies a voice in `tools/cast`. To change one, delete the file
  and edit its description in `tools/voices.py`, or put ten seconds of your own
  voice there and the AI will sound like you. Then use `--redo`.

Change a text and its old audio is no longer used: the line shows up as missing.

The dragon is voiced by ElevenLabs instead, with an existing voice ("Jessica").
Which characters are is set at the top of `tools/voices.mjs`. That needs a key:
`ELEVENLABS_API_KEY=... npm run voices`. A line can carry a direction, like
`mood: 'sad, sniffling'`, which ElevenLabs acts out and the recording page shows.

## Sound effects

`src/content/sounds.ts` describes every sound in words, and
`ELEVENLABS_API_KEY=... npm run sounds` makes the ones without a file. Not happy
with one? Change its description and run `npm run sounds -- croak`, or put your
own mp3 in `src/sound`. Use one in the story with `{ sound: 'croak' }`, or as a
room's `ambience`.

**Before releasing the game:** the dragon and the sounds were made on a free
ElevenLabs plan, which has no commercial license. Make them again on a paid one
(`npm run voices -- --who dragon --redo`, and `npm run sounds --` with all names).

## Add art

Drop PNGs in `src/art/png`. They replace the placeholder of the same name, with
no code to change:

- `frog.png` is a single frame, `frog@4.png` is four frames side by side.
- `scene-camp.png` is a room background, 192 x 96.
- Draw at real size, one pixel per pixel, without a dark outline (it is added).
  The hero is 14 x 16 and faces right.

## Add a kind of question

Add its name to `SKILLS` in `src/core/types.ts` and a maker in
`src/core/challenge.ts`. A question is always a row with gaps plus tiles to fill
them, so the screen, hints and difficulty work without changes.
