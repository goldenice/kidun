// The controls. A child builds a sentence from word tiles:
//   [give] the [berries] to the [frog]
//   [geef] de [bessen] aan de [kikker]
// Tiles are coloured by kind of word, after the Montessori grammar symbols:
// red for verbs, dark blue for nouns, light blue for articles, green for "to".

import { picture } from '../art/images';
import type { Named } from '../core/engine';
import { NARRATOR } from '../core/lines';
import type { Challenge, Move, Text, Verb } from '../core/types';
import { VERBS } from '../core/types';
import { ANY_ARTICLE, GEM_NAME, split, TO, UI, VERB_PHRASE, VERB_TILE } from '../core/words';
import { el } from './dom';
import { sound } from './sound';
import { voice } from './voice';

export interface Draft { verb?: Verb; noun?: string; to?: string }

const t = (text: Text) => text[voice.lang];
const say = (text: string) => void voice.say([{ who: NARRATOR, text }]);

/** Which nouns make sense in the sentence so far. */
export function fits(draft: Draft, n: Named): boolean {
  if (draft.verb === 'go') return n.kind === 'exit';
  if (draft.verb === 'give') return draft.noun ? n.kind === 'thing' : n.kind === 'item';
  if (draft.verb === 'look' || !draft.verb) return true;
  return n.kind === 'thing';
}

export class Tray {
  draft: Draft = {};
  typing = false;
  private here: Named[] = [];

  constructor(
    private box: HTMLElement,
    private on: {
      move(move: Move): void;
      typed(text: string): void;
      answer(tile: string): void;
      help(): void;
      leave(): void;
      mark(ids: string[]): void;
    },
  ) {}

  clear() { this.draft = {}; }

  suggest(move: Move) {
    this.typing = false;
    this.words(this.here, move);
  }

  /** A noun was tapped, here or in the picture. */
  pickNoun(id: string) {
    const n = this.here.find((x) => x.id === id);
    if (!n) return;
    sound('tap');
    say(t(n.noun));
    // A noun that does not fit starts a new sentence with it.
    if (!fits(this.draft, n)) this.draft = {};
    if (this.draft.verb === 'give' && this.draft.noun) this.draft.to = id;
    else this.draft.noun = id;
    this.next();
  }

  private pickVerb(verb: Verb) {
    sound('tap');
    say(t(VERB_PHRASE[verb]));
    const noun = this.here.find((n) => n.id === this.draft.noun);
    this.draft = { verb };
    if (noun && fits(this.draft, noun)) this.draft.noun = noun.id;
    this.next();
  }

  private next() {
    const { verb, noun, to } = this.draft;
    this.words(this.here);
    if (!verb || !noun || (verb === 'give' && !to)) return;
    this.box.inert = true;
    // Leave the whole sentence up for a moment before acting on it.
    setTimeout(() => this.on.move({ verb, noun, to }), 450);
  }

  /** The everyday tray: sentence, verbs, nouns. */
  words(here: Named[], hint?: Move) {
    this.here = here;
    const { draft } = this;
    this.on.mark([draft.noun, draft.to, hint?.noun, hint?.to].filter((x) => x !== undefined));
    if (this.typing) return this.keyboard();

    const named = (id?: string) => {
      const n = here.find((x) => x.id === id);
      return n && split(n.noun, voice.lang);
    };
    const slot = (kind: string, text?: string) => el('span', { className: `slot ${kind}${text ? ' full' : ''}` }, text ?? '');
    const small = (kind: string, text: string) => el('span', { className: `small ${kind}` }, text);

    const nounSlot = (id?: string) => [small('article', named(id)?.article ?? t(ANY_ARTICLE)), slot('noun', named(id)?.word)];

    const sentence = el('div', { className: 'sentence' },
      slot('verb', draft.verb && t(VERB_PHRASE[draft.verb])), ...nounSlot(draft.noun),
      ...(draft.verb === 'give' ? [small('prep', t(TO)), ...nounSlot(draft.to)] : []));

    const verbs = el('div', { className: 'rack verbs' }, ...VERBS.map((v) => this.tile({
      key: `verb-${v}`, kind: 'verb', text: t(VERB_TILE[v]), art: v, chosen: draft.verb === v, hint: hint?.verb === v,
      off: v === 'give' && !here.some((n) => n.kind === 'item'),
      tap: () => this.pickVerb(v),
    })));

    const nounTile = (n: Named) => this.tile({
      key: `noun-${n.id}`, kind: 'noun', text: split(n.noun, voice.lang).word, art: n.sprite, fit: 40, chosen: draft.noun === n.id || draft.to === n.id,
      hint: hint?.noun === n.id || hint?.to === n.id, off: !fits(draft, n), tap: () => this.pickNoun(n.id),
    });
    const items = here.filter((n) => n.kind === 'item');
    const nouns = el('div', { className: 'rack nouns' },
      ...here.filter((n) => n.kind !== 'item').map(nounTile),
      items.length > 0 && el('div', { className: 'bag' }, picture('bag', 2), ...items.map(nounTile)));

    this.fill('words', sentence, verbs, nouns);
  }

  private keyboard() {
    const input = el('input', {
      type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, placeholder: t(UI.example), ariaLabel: t(UI.whatToDo),
    });
    const form = el('form', {
      className: 'typed',
      onsubmit: (e) => { e.preventDefault(); this.on.typed(input.value); },
    }, input, el('button', { className: 'tile verb', type: 'submit' }, t(UI.doIt)));
    this.fill('typing', form);
    input.focus();
  }

  /** A question. Same place, same tiles, different words. */
  challenge(c: Challenge) {
    this.on.mark([]);
    const groups = c.groups.flatMap((g, i) => {
      const pile = el('div', { className: 'pile' }, ...Array.from({ length: g.n }, () => picture(g.sprite, 3)));
      if (c.word) {
        const { word } = c;
        return [el('button', { type: 'button', className: 'pile hear', ariaLabel: t(UI.hearWord), onclick: () => say(word) }, ...pile.childNodes)];
      }
      return i ? [el('span', { className: 'sign' }, '+'), pile] : [pile];
    });
    const gap = c.row.indexOf(null);
    const row = el('div', { className: 'answer' }, ...c.row.map((x, i) => (x === null
      ? el('span', { className: `slot gap${i === gap ? ' next' : ''}` })
      : el('span', { className: `cell ${c.skill}` }, face(x, 3)))));

    // Letters are used up as they are placed; numbers and gems never repeat.
    const placed = c.answers.slice(0, c.filled);
    const tiles = el('div', { className: 'rack answers' }, ...c.tiles.map((x) => this.tile({
      key: `answer-${x}`, kind: 'answer', content: face(x, 3), label: GEM_NAME[x] ? t(GEM_NAME[x]) : x,
      off: c.out.includes(x) || placed.includes(x),
      tap: () => { sound('tap'); this.on.answer(x); },
    })));
    const back = el('button', { className: 'plain', type: 'button', onclick: () => this.on.leave() }, t(UI.notNow));
    this.fill('question', el('div', { className: 'work' }, groups.length > 0 && el('div', { className: 'pictures' }, ...groups), row), tiles, back);
  }

  private tile(o: {
    key: string; kind: string; text?: string; content?: Node; art?: string; fit?: number; label?: string;
    chosen?: boolean; hint?: boolean; off?: boolean; tap(): void;
  }) {
    const button = el('button', {
      type: 'button', className: `tile ${o.kind}${o.chosen ? ' chosen' : ''}${o.hint ? ' hint' : ''}`, disabled: o.off, onclick: o.tap, data: { key: o.key },
    }, o.art && picture(o.art, 2, o.fit), o.content, o.text && el('span', {}, o.text));
    if (o.label) button.ariaLabel = o.label;
    return button;
  }

  private fill(mode: string, ...children: Node[]) {
    // Rebuilding the tray must not throw keyboard users back to the top.
    const key = (document.activeElement as HTMLElement | null)?.dataset.key;
    this.box.inert = false;
    this.box.dataset.mode = mode;
    this.box.replaceChildren(...children);
    if (key) this.box.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus();
  }
}

function face(token: string, scale: number): Node {
  return token.startsWith('#') ? picture(token.slice(1), scale) : document.createTextNode(token);
}
