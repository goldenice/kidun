# Direction

## The idea

In a MUD you read a place and type what you do there. That is already reading
and writing practice, so in Kidun **the sentence is the controller**. The learning
is not a quiz bolted onto a game; you cannot play without it.

Children grow through three ways of playing, with the same world underneath:

1. **Not reading yet.** Every word has a picture and is read aloud when tapped.
2. **Starting to read.** Words light up as the story is read. Tap a line to hear
   it again.
3. **Reading.** Switch to the keyboard and type, like a real MUD. Spelling slips
   are forgiven.

Tiles are coloured by kind of word, after the Montessori grammar symbols: red
verbs, dark blue nouns, light blue articles, green "to". In Dutch the article
follows the noun, so children see "de / het" turn into the right one.

## Rules for the design

- **Nobody gets stuck.** The tests prove the story can be finished from every
  situation. The hint button finds the next useful move by itself.
- **Nothing is lost.** No timers, lives or scores. A wrong tile just fades, and
  any question can be left for later.
- **Questions belong to the story.** You count berries because you are picking
  them. Each skill gets harder or easier on its own.
- **Short sentences.** Ten words at most, checked by the tests.

## Technical choices

- **TypeScript, Vite and canvas; no game framework.** There is no physics or
  camera to need one, and words have to be real page text to be read aloud,
  tapped and resized.
- **Rules separate from the screen.** Commands go in, events come out, and state
  is keyed by player. A server can run the same rules for several players by
  adding another `Session` (`src/core/session.ts`).
- **The story is data**, so it can be tested, and later edited by a tool.
- **Voices are audio files, never the browser's own speech.** Spoken lines have no
  blanks to fill in ("the {thing} does not open"). That keeps every line one
  natural recording, and keeps Dutch grammar right.

## Still open

- **Age.** The demo assumes about 4 to 8. Words, sentence length and questions
  all follow from this.
- **Which Dutch.** Texts and AI voices aim at the Netherlands, not Flanders.
- **Playing together.** Needs a server, and rules for sharing: if one child
  picks the berries they are gone for everyone. Between children, talk should
  probably be built from tiles rather than free chat.
- **Letter sounds.** Letter and number tiles are silent. For spelling, hearing the
  sound of a letter ("buh", not "bee") would help. Best recorded by a person.
- **Story and art.** All placeholder.
