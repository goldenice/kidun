// The words around the story: verbs, buttons, and how each language builds a
// sentence. The story's own texts live with the story, in src/content.

import type { Lang, Noun, Text, Verb } from './types';

export const LANGUAGE_NAME: Text = { en: 'English', nl: 'Nederlands' };

/** On the tile. */
export const VERB_TILE: Record<Verb, Text> = {
  look: { en: 'look', nl: 'kijk' },
  take: { en: 'take', nl: 'pak' },
  open: { en: 'open', nl: 'open' },
  talk: { en: 'talk', nl: 'praat' },
  give: { en: 'give', nl: 'geef' },
  go: { en: 'go', nl: 'ga' },
};

/** In the sentence, and out loud. */
export const VERB_PHRASE: Record<Verb, Text> = {
  look: { en: 'look at', nl: 'kijk naar' },
  take: { en: 'take', nl: 'pak' },
  open: { en: 'open', nl: 'open' },
  talk: { en: 'talk to', nl: 'praat met' },
  give: { en: 'give', nl: 'geef' },
  go: { en: 'go to', nl: 'ga naar' },
};

/** What a child might type. */
export const VERB_TYPED: Record<Lang, Record<Verb, string[]>> = {
  en: {
    look: ['look', 'see', 'read', 'watch', 'examine', 'l'],
    take: ['take', 'get', 'grab', 'pick'],
    open: ['open', 'unlock'],
    talk: ['talk', 'speak', 'ask', 'say', 'hello', 'hi'],
    give: ['give', 'feed', 'share'],
    go: ['go', 'walk', 'run', 'enter'],
  },
  nl: {
    look: ['kijk', 'kijken', 'bekijk', 'zie', 'lees', 'lezen', 'k'],
    take: ['pak', 'pakken', 'neem', 'pluk', 'plukken', 'raap'],
    open: ['open', 'openen', 'maak', 'doe'],
    talk: ['praat', 'praten', 'zeg', 'vraag', 'hallo', 'hoi'],
    give: ['geef', 'geven', 'voer', 'deel'],
    go: ['ga', 'gaan', 'loop', 'lopen', 'ren', 'naar'],
  },
};

export const FILLER: Record<Lang, Set<string>> = {
  en: new Set(['the', 'a', 'an', 'at', 'to', 'my', 'up', 'in', 'into', 'with', 'some', 'please', 'and', 'i', 'it']),
  nl: new Set(['de', 'het', 'een', 'aan', 'met', 'op', 'in', 'mijn', 'wat', 'eens', 'maar', 'en', 'ik', 'er', 'alsjeblieft']),
};

/** "het vuur" is `het` + `vuur`; "fire" is `the` + `fire`. */
export function split(noun: Noun, lang: Lang): { article: string; word: string } {
  if (lang === 'en') return { article: 'the', word: noun.en };
  const space = noun.nl.indexOf(' ');
  return { article: noun.nl.slice(0, space), word: noun.nl.slice(space + 1) };
}

/** Shown while the noun is still open. */
export const ANY_ARTICLE: Text = { en: 'the', nl: 'de / het' };
/** give the berries TO the frog */
export const TO: Text = { en: 'to', nl: 'aan' };

export const UI = {
  play: { en: 'Play', nl: 'Spelen' },
  resume: { en: 'Keep playing', nl: 'Verder spelen' },
  restart: { en: 'Start again', nl: 'Opnieuw beginnen' },
  notNow: { en: 'Not now', nl: 'Nu niet' },
  doIt: { en: 'Go', nl: 'Doe' },
  whatToDo: { en: 'What do you want to do?', nl: 'Wat wil je doen?' },
  example: { en: 'look frog', nl: 'kijk kikker' },
  hint: { en: 'Give me a hint', nl: 'Geef een tip' },
  soundOff: { en: 'Sound off', nl: 'Geluid uit' },
  soundOn: { en: 'Sound on', nl: 'Geluid aan' },
  keyboard: { en: 'Use the keyboard', nl: 'Zelf typen' },
  tiles: { en: 'Use word tiles', nl: 'Woordtegels gebruiken' },
  hearWord: { en: 'Hear the word', nl: 'Hoor het woord' },
} satisfies Record<string, Text>;

/** Said by the storyteller, but not part of the story. */
export const SPOKEN = {
  wrong: { en: 'Not that one. Try again!', nl: 'Die is het niet. Probeer nog eens!' },
  later: { en: 'That is fine. You can come back later.', nl: 'Dat geeft niet. Je kunt later terugkomen.' },
  tryThese: { en: 'Try the glowing words.', nl: 'Probeer de woorden die oplichten.' },
  explore: { en: 'Look around. You can go anywhere you like!', nl: 'Kijk maar rond. Je mag overal heen!' },
} satisfies Record<string, Text>;

export const GEM_NAME: Record<string, Text> = {
  '#gem-red': { en: 'red', nl: 'rood' },
  '#gem-blue': { en: 'blue', nl: 'blauw' },
  '#gem-green': { en: 'green', nl: 'groen' },
};
