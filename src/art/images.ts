// Turns art into canvases. PNGs win over the painted placeholders:
//   png/frog.png         one frame
//   png/frog@4.png       four frames side by side
//   png/scene-camp.png   a room background, 192 x 96

import { FRAMES } from './sprites';
import { SCENES } from './scenes';

export interface Image {
  frames: HTMLCanvasElement[];
  /** The same frames with a bright line around them, for the chosen thing. */
  lit: HTMLCanvasElement[];
}

const files = import.meta.glob<string>('./png/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map<string, Image>();
const scenes = new Map<string, HTMLCanvasElement>();
const urls = new Map<string, string>();

function outline(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = source.width + 2;
  out.height = source.height + 2;
  const ctx = out.getContext('2d')!;
  for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) ctx.drawImage(source, x, y);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(source, 1, 1);
  return out;
}

const finish = (plain: HTMLCanvasElement[]): Image => ({
  frames: plain.map((f) => outline(f, '#1b1530')),
  lit: plain.map((f) => outline(f, '#ffffff')),
});

function slice(img: HTMLImageElement, count: number): HTMLCanvasElement[] {
  const w = Math.floor(img.width / count);
  return Array.from({ length: count }, (_, i) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = img.height;
    c.getContext('2d')!.drawImage(img, -i * w, 0);
    return c;
  });
}

export async function loadArt() {
  for (const [name, frames] of Object.entries(FRAMES)) images.set(name, finish(frames.map((f) => f.toCanvas())));
  for (const [name, paint] of Object.entries(SCENES)) scenes.set(name, paint().toCanvas());
  await Promise.all(Object.entries(files).map(async ([file, url]) => {
    const [, name, count] = file.match(/([^/]+?)(?:@(\d+))?\.png$/)!;
    const img = new Image();
    img.src = url;
    await img.decode();
    const frames = slice(img, Number(count ?? 1));
    if (name.startsWith('scene-')) scenes.set(name.slice(6), frames[0]);
    else images.set(name, finish(frames));
  }));
}

export function sprite(name: string): Image {
  const found = images.get(name);
  if (!found) throw new Error(`No art called "${name}"`);
  return found;
}

export function scene(name: string): HTMLCanvasElement {
  const found = scenes.get(name);
  if (!found) throw new Error(`No scene called "${name}"`);
  return found;
}

/**
 * A sprite as an <img>, drawn at a whole multiple of its size so pixels stay
 * square. With `fit`, the multiple shrinks until it is at most that many pixels.
 */
export function picture(name: string, scale: number, fit = Infinity): HTMLImageElement {
  const canvas = sprite(name).frames[0];
  scale = Math.max(1, Math.min(scale, Math.floor(fit / Math.max(canvas.width, canvas.height))));
  if (!urls.has(name)) urls.set(name, canvas.toDataURL());
  const img = document.createElement('img');
  img.src = urls.get(name)!;
  img.width = canvas.width * scale;
  img.height = canvas.height * scale;
  img.alt = '';
  img.draggable = false;
  return img;
}
