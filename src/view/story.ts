// The lines of the story. Words light up while they are read aloud, and
// tapping a line reads it again.

import { picture } from '../art/images';
import { NARRATOR } from '../core/lines';
import type { Text } from '../core/types';
import { el } from './dom';
import { voice, type Part } from './voice';

export interface Line {
  text: Text;
  /** Who says it, and their picture. */
  who?: string;
  face?: string;
}

export class Story {
  private parts: Part[] = [];
  private words: { part: number; at: number; node: HTMLElement }[] = [];

  constructor(private box: HTMLElement) {}

  /** `secret` is said at the end, but not shown. */
  tell(lines: Line[], secret?: string) {
    this.words = [];
    this.parts = lines.map((l) => ({ who: l.who ?? NARRATOR, text: l.text[voice.lang] }));
    this.box.replaceChildren(...lines.map((line, part) => {
      const text = el('span');
      let at = 0;
      for (const bit of this.parts[part].text.split(/(\s+)/)) {
        if (bit.trim()) {
          const node = el('span', { className: 'word' }, bit);
          this.words.push({ part, at, node });
          text.append(node);
        } else text.append(bit);
        at += bit.length;
      }
      return el('p', { className: line.face ? 'line spoken' : 'line', onclick: () => this.read(part) }, line.face && picture(line.face, 2), text);
    }));
    if (secret) this.parts.push({ who: NARRATOR, text: secret });
    this.read();
  }

  /** All of it, or just one line. */
  read(only?: number) {
    this.light(-1, -1);
    const parts = only === undefined ? this.parts : [this.parts[only]];
    void voice.say(parts, (part, at) => this.light(part < 0 ? -1 : only ?? part, at));
  }

  private light(part: number, at: number) {
    for (const w of this.words) w.node.classList.toggle('now', w.part === part && w.at === at);
  }
}
