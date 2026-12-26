// Every line that needs a voice, and the file name its recording gets.

import { PROMPTS, WORDS } from './challenge';
import { REPLIES } from './engine';
import { LANGS, type Lang, type Text, type World } from './types';
import { SPOKEN, VERB_PHRASE } from './words';

export const NARRATOR = 'narrator';

export interface VoiceLine {
  lang: Lang;
  who: string;
  text: string;
  mood?: string;
  /** Path under src/voice, without extension. */
  clip: string;
}

/**
 * The name comes from the words themselves, so when a text changes its old
 * recording is no longer used and the new line shows up as missing.
 */
export function clipFor(lang: Lang, who: string, text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  const slug = text.toLowerCase().normalize('NFD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-').slice(0, 40).replace(/-$/, '');
  return `${lang}/${who}/${slug}-${(hash >>> 0).toString(36)}`;
}

const isText = (x: object): x is Text => LANGS.every((l) => typeof (x as Record<string, unknown>)[l] === 'string');

function storyTexts(node: unknown, who = NARRATOR, mood?: string): { who: string; text: Text; mood?: string }[] {
  if (typeof node !== 'object' || node === null) return [];
  if (isText(node)) return [{ who, text: node, mood }];
  const { by = NARRATOR, mood: how } = node as { by?: string; mood?: string };
  // Room names are only for screen readers, `also` only for typing.
  return Object.entries(node).filter(([k]) => k !== 'name' && k !== 'also').flatMap(([, v]) => storyTexts(v, by, how));
}

export function voiceLines(world: World): VoiceLine[] {
  const shared = [VERB_PHRASE, REPLIES, SPOKEN, PROMPTS].flatMap((set) => Object.values<Text>(set)).map((text) => ({ who: NARRATOR, text, mood: undefined }));
  const lines = LANGS.flatMap((lang) => [
    ...[...storyTexts(world), ...shared].map(({ who, text, mood }) => ({ lang, who, text: text[lang], mood })),
    ...[...WORDS[lang].short, ...WORDS[lang].long].map(({ word }) => ({ lang, who: NARRATOR, text: word, mood: undefined })),
  ]).map((l) => ({ ...l, clip: clipFor(l.lang, l.who, l.text) }));
  return [...new Map(lines.map((l) => [l.clip, l])).values()];
}
