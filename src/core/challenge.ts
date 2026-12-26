import type { Challenge, Effect, Lang, Skill } from './types';

type Rand = () => number;
export const MAX_LEVEL = 3;

interface Spelling { word: string; sprite: string }
const same = (...words: string[]): Spelling[] => words.map((word) => ({ word, sprite: word }));

/**
 * Words to spell: three letters for levels 1 and 2, four for level 3. Every
 * letter sounds the way it is written, and no letter comes twice in a word.
 */
export const WORDS: Record<Lang, { short: Spelling[]; long: Spelling[] }> = {
  en: { short: same('cat', 'sun', 'hat', 'cup'), long: same('frog', 'lamp', 'fish', 'star') },
  nl: {
    short: [
      { word: 'kat', sprite: 'cat' }, { word: 'zon', sprite: 'sun' }, { word: 'vis', sprite: 'fish' },
      { word: 'mok', sprite: 'cup' }, { word: 'bal', sprite: 'ball' },
    ],
    long: [{ word: 'lamp', sprite: 'lamp' }, { word: 'ster', sprite: 'star' }, { word: 'kist', sprite: 'chest' }],
  },
};
export const GEMS = ['gem-red', 'gem-blue', 'gem-green'];

const int = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

export function shuffle<T>(rand: Rand, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(rand, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The answer plus its nearest neighbours, smallest first. */
function numbersAround(rand: Rand, n: number, howMany: number): string[] {
  const lowest = Math.max(1, n - int(rand, 0, howMany - 1));
  return Array.from({ length: howMany }, (_, i) => String(lowest + i));
}

function otherLetters(rand: Rand, word: string, howMany: number): string[] {
  const spare = [...'abdefghiklmnoprstu'].filter((c) => !word.includes(c));
  return shuffle(rand, spare).slice(0, howMany);
}

type Question = Pick<Challenge, 'prompt' | 'word' | 'groups' | 'row' | 'answers' | 'tiles'>;

// The numbers and words themselves are left out of the text: the numbers are on
// screen, and showing the word would give the spelling away. It also means one
// recording per question is enough.
export const PROMPTS = {
  count: { en: 'How many do you see?', nl: 'Hoeveel zie je er?' },
  add: { en: 'How many are there together?', nl: 'Hoeveel zijn het er samen?' },
  firstLetter: { en: 'Which letter does this start with?', nl: 'Met welke letter begint dit?' },
  spell: { en: 'Can you spell this word?', nl: 'Kun jij dit woord maken?' },
  pattern: { en: 'What comes next?', nl: 'Wat komt hierna?' },
};

// One maker per skill. Add a skill by adding it to SKILLS and writing a maker.
const makers: Record<Skill, (rand: Rand, level: number, sprite: string, lang: Lang) => Question> = {
  count(rand, level, sprite) {
    const [lo, hi] = [[2, 5], [4, 9], [8, 14]][level - 1];
    const n = int(rand, lo, hi);
    return {
      prompt: PROMPTS.count,
      groups: [{ sprite, n }],
      row: [null],
      answers: [String(n)],
      tiles: numbersAround(rand, n, level + 2),
    };
  },

  add(rand, level, sprite) {
    const [lo, hi] = [[2, 5], [5, 10], [9, 16]][level - 1];
    const total = int(rand, lo, hi);
    const a = int(rand, Math.max(1, total - 9), Math.min(9, total - 1));
    const b = total - a;
    return {
      prompt: PROMPTS.add,
      groups: [{ sprite, n: a }, { sprite, n: b }],
      row: [String(a), '+', String(b), '=', null],
      answers: [String(total)],
      tiles: numbersAround(rand, total, level + 2),
    };
  },

  spell(rand, level, _sprite, lang) {
    const words = WORDS[lang][level < 3 ? 'short' : 'long'];
    const { word, sprite } = words[int(rand, 0, words.length - 1)];
    const letters = [...word];
    const answers = level === 1 ? letters.slice(0, 1) : letters;
    return {
      prompt: level === 1 ? PROMPTS.firstLetter : PROMPTS.spell,
      word,
      groups: [{ sprite, n: 1 }],
      row: letters.map((c, i) => (i < answers.length ? null : c)),
      answers,
      tiles: shuffle(rand, [...answers, ...otherLetters(rand, word, level === 1 ? 2 : level - 1)]),
    };
  },

  pattern(rand, level) {
    const shapes = [['AB'], ['AAB', 'ABB'], ['ABC', 'ABAC']][level - 1];
    const shape = shapes[int(rand, 0, shapes.length - 1)];
    const gems = shuffle(rand, GEMS);
    const at = (i: number) => '#' + gems['ABC'.indexOf(shape[i % shape.length])];
    // Two whole repeats are always visible, so there is only one sensible answer.
    const shown = shape.length * 2 + int(rand, 0, shape.length - 1);
    return {
      prompt: PROMPTS.pattern,
      groups: [],
      row: [...Array.from({ length: shown }, (_, i) => at(i)), null],
      answers: [at(shown)],
      tiles: GEMS.map((g) => '#' + g),
    };
  },
};

export function makeChallenge(
  skill: Skill, level: number, lang: Lang, rand: Rand, then: Effect[], sprite = 'berry',
): Challenge {
  return { skill, level, ...makers[skill](rand, level, sprite, lang), filled: 0, out: [], misses: 0, then };
}

/** Two clean answers in a row: a bit harder. Two misses on one question: a bit easier. */
export function adjust(skill: { level: number; streak: number }, misses: number) {
  if (misses === 0) {
    skill.streak++;
    if (skill.streak >= 2 && skill.level < MAX_LEVEL) Object.assign(skill, { level: skill.level + 1, streak: 0 });
  } else {
    skill.streak = 0;
    if (misses >= 2 && skill.level > 1) skill.level--;
  }
}
