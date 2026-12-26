// Plays the recorded lines. A line without a recording stays silent.
//   src/voice/nl/frog/<line>.m4a      recorded by a person
//   src/voice/nl/frog/<line>.ai.m4a   made by `npm run voices`, used until then

import { clipFor } from '../core/lines';
import type { Lang } from '../core/types';
import { audio, loadClip, mute, output, type Clip } from './audio';
import { wordTimes } from './timing';

export interface Part { who: string; text: string }

const files = import.meta.glob<string>('../voice/**/*.{m4a,mp3,wav}', { eager: true, query: '?url', import: 'default' });
const urls = new Map(Object.entries(files).map(([path, url]) => [path.replace('../voice/', '').replace(/\.\w+$/, ''), url]));

const KEY = 'kidun.sound';
let turn = 0;
let playing: AudioBufferSourceNode | undefined;

export const voice = {
  /** Off silences the whole game, not only the voices. */
  on: localStorage.getItem(KEY) !== 'off',
  lang: 'en' as Lang,

  toggle() {
    this.on = !this.on;
    localStorage.setItem(KEY, this.on ? 'on' : 'off');
    this.apply();
    if (!this.on) this.stop();
  },

  apply() {
    mute(!this.on);
  },

  stop() {
    turn++;
    playing?.stop();
    playing = undefined;
  },

  /** Says the parts one after another. `onWord` follows along; part -1 means done. */
  async say(parts: Part[], onWord?: (part: number, at: number) => void) {
    this.stop();
    if (!this.on) return;
    const mine = turn;
    // Fetch everything first, so there is no gap between two parts.
    const clips = await Promise.all(parts.map(({ who, text }) => {
      const clip = clipFor(this.lang, who, text);
      const url = urls.get(clip) ?? urls.get(`${clip}.ai`);
      return url ? loadClip(url) : null;
    }));
    for (const [i, clip] of clips.entries()) {
      if (mine !== turn) return;
      if (clip) await play(clip, () => mine === turn, wordTimes(parts[i].text, clip.speech), (at) => onWord?.(i, at));
    }
    if (mine === turn) onWord?.(-1, -1);
  },
};

function play({ sound, speech }: Clip, current: () => boolean, words: { at: number; time: number }[], onWord: (at: number) => void) {
  const ctx = audio();
  const source = ctx.createBufferSource();
  const volume = ctx.createGain();
  source.buffer = sound;
  volume.gain.value = speech.gain;
  source.connect(volume).connect(output());
  const from = Math.max(0, speech.start - 0.03);
  const began = ctx.currentTime;
  source.start(0, from, speech.end + 0.15 - from);
  playing = source;

  let next = 0;
  const follow = () => {
    if (!current() || next >= words.length) return;
    const now = ctx.currentTime - began + from;
    let at = -1;
    while (next < words.length && words[next].time <= now) at = words[next++].at;
    if (at >= 0) onWord(at);
    requestAnimationFrame(follow);
  };
  follow();
  return new Promise<void>((resolve) => { source.onended = () => resolve(); });
}

voice.apply();
