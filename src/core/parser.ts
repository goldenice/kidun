// Turns typed words into the same moves the word tiles make. Forgiving on
// purpose: filler words are ignored and one wrong letter is fine.

import type { Named } from './engine';
import type { Lang, Move, Text, Verb } from './types';
import { FILLER, split, VERB_TYPED } from './words';

/** True if the words are equal, or differ by one added, dropped, changed or swapped letter. */
export function close(typed: string, word: string): boolean {
  if (typed === word) return true;
  if (word.length < 4 || Math.abs(typed.length - word.length) > 1) return false;
  let i = 0;
  while (i < typed.length && typed[i] === word[i]) i++;
  const a = typed.slice(i), b = word.slice(i);
  return a.slice(1) === b.slice(1) || a === b.slice(1) || a.slice(1) === b
    || (a.length > 1 && a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2));
}

type Same = (typed: string, word: string) => boolean;
const exact: Same = (a, b) => a === b;

const problem = (en: string, nl: string): { problem: Text } => ({ problem: { en, nl } });

export function parse(text: string, here: Named[], lang: Lang): Move | { problem: Text } {
  const words = text.toLowerCase().normalize('NFD').replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const verbs = Object.entries(VERB_TYPED[lang]) as [Verb, string[]][];
  const verbOf = (w: string, same: Same) => verbs.find(([, list]) => list.some((x) => same(w, x)))?.[0];
  const nounOf = (w: string, same: Same) =>
    here.find((n) => same(w, split(n.noun, lang).word)) ?? here.find((n) => n.also?.[lang]?.some((x) => same(w, x)));

  const useful = words.filter((w) => !FILLER[lang].has(w));
  if (!useful.length) return problem('Type what you want to do. Like: look frog.', 'Typ wat je wilt doen. Zoals: kijk kikker.');

  // A word that is exactly a noun is never a misspelled verb.
  const verb = verbOf(useful[0], exact) ?? (nounOf(useful[0], exact) ? undefined : verbOf(useful[0], close));
  const rest = verb ? useful.slice(1) : useful;
  const found = rest.map((w) => nounOf(w, exact) ?? nounOf(w, close)).filter((n) => n !== undefined);

  if (!found.length) {
    if (verb === 'look' && !rest.length) return { verb };
    if (!rest.length) return problem('Which thing? Look at the picture.', 'Wat precies? Kijk maar naar het plaatje.');
    return problem(`I do not see "${rest[0]}" here.`, `Ik zie hier geen "${rest[0]}".`);
  }
  if (verb === 'give') {
    const item = found.find((n) => n.kind === 'item');
    const taker = found.find((n) => n.kind === 'thing');
    if (!item) return problem('You can only give things from your bag.', 'Je kunt alleen iets uit je tas geven.');
    if (!taker) return problem('Who do you want to give it to?', 'Aan wie wil je dat geven?');
    return { verb, noun: item.id, to: taker.id };
  }
  return { verb: verb ?? (found[0].kind === 'exit' ? 'go' : 'look'), noun: found[0].id };
}
