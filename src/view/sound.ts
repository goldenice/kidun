// Short synth notes for tiles and answers, and recorded effects for the world.

import { audio, loadClip, output } from './audio';

type Note = [frequency: number, at: number, length: number];
const SOUNDS = {
  tap: [[520, 0, 0.05]],
  gain: [[523, 0, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.18]],
  right: [[659, 0, 0.09], [880, 0.09, 0.2]],
  // Low and soft: a wrong tile is not a disaster.
  wrong: [[260, 0, 0.1], [220, 0.1, 0.14]],
  win: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]],
} satisfies Record<string, Note[]>;

export function sound(name: keyof typeof SOUNDS) {
  const ctx = audio();
  for (const [frequency, at, length] of SOUNDS[name]) {
    const start = ctx.currentTime + at;
    const wave = ctx.createOscillator();
    const volume = ctx.createGain();
    wave.type = 'triangle';
    wave.frequency.value = frequency;
    volume.gain.setValueAtTime(0.12, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + length);
    wave.connect(volume).connect(output());
    wave.start(start);
    wave.stop(start + length);
  }
}

const files = import.meta.glob<string>('../sound/*.mp3', { eager: true, query: '?url', import: 'default' });
const urlOf = (name: string) => files[`../sound/${name}.mp3`];

/** Plays an effect from src/sound. Resolves when it is done, or right away if there is no file. */
export async function effect(name: string) {
  const url = urlOf(name);
  const clip = url && await loadClip(url);
  if (!clip) return;
  const ctx = audio();
  const source = ctx.createBufferSource();
  const volume = ctx.createGain();
  source.buffer = clip.sound;
  volume.gain.value = clip.speech.gain * 0.7;
  source.connect(volume).connect(output());
  source.start();
  await new Promise<void>((done) => { source.onended = () => done(); });
}

let room: { name?: string; stop?: () => void } = {};

/** The background of a room. Fades over from the last one, and sits well below the voices. */
export async function ambience(name?: string) {
  if (room.name === name) return;
  room.stop?.();
  const mine: typeof room = { name };
  room = mine;
  const url = name && urlOf(name);
  const clip = url && await loadClip(url);
  if (!clip || room !== mine) return;
  const ctx = audio();
  const source = ctx.createBufferSource();
  const volume = ctx.createGain();
  source.buffer = clip.sound;
  source.loop = true;
  volume.gain.setValueAtTime(0, ctx.currentTime);
  volume.gain.linearRampToValueAtTime(clip.speech.gain * 0.16, ctx.currentTime + 1.5);
  source.connect(volume).connect(output());
  source.start();
  mine.stop = () => {
    volume.gain.cancelScheduledValues(ctx.currentTime);
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    source.stop(ctx.currentTime + 1.5);
  };
}
