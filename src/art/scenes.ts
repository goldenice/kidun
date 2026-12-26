// Placeholder room backgrounds, 192 x 96, painted in code. A PNG called
// `scene-<name>.png` in ./png replaces one. The hero walks at about y = 84.

import { Pix, seeded } from './pix';

export const W = 192;
export const H = 96;

function evening(p: Pix) {
  p.blend('nddhps', 0, 62);
  const r = seeded(7);
  for (let i = 0; i < 26; i++) p.set(r() * W, r() * 24, r() > 0.6 ? 'w' : 'h');
}

function pines(p: Pix, color: string, base: number, height: number, gap: number, seed: number) {
  const r = seeded(seed);
  for (let x = -4; x < W + 6; x += gap * (0.6 + r() * 0.8)) {
    const h = height * (0.65 + r() * 0.6);
    for (let y = 0; y < h; y++) {
      const half = ((y % 7) * 0.45 + (y / h) * 4.5) * (height / 26);
      p.rect(Math.round(x - half), Math.round(base - h + y), Math.round(half * 2) + 1, 1, color);
    }
  }
  p.rect(0, base, W, 4, color);
}

function grass(p: Pix, top: number, seed: number) {
  const r = seeded(seed);
  p.rect(0, top, W, H - top, 'm');
  p.dither('l', (_, y) => 0.55 - Math.abs(y - top - 6) / 14, 0, top, W, H);
  p.dither('M', (_, y) => (y - 84) / 13, 0, 80, W, H);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(r() * W), y = top + 2 + Math.floor(r() * (H - top - 4));
    p.stamp(['l.l', '.l.'], x, y);
  }
  for (let i = 0; i < 9; i++) p.stamp(['.w.', 'wuw', '.w.'], Math.floor(r() * W), top + 4 + Math.floor(r() * (H - top - 8)));
  for (let x = 0; x < W; x += 2) if (r() > 0.4) p.set(x, top - 1, 'm');
}

function path(p: Pix, from: number, to: number) {
  // A path that stops short of the edge fades into the grass.
  const fade = (x: number) => (to < W ? Math.max(0, 1 - (to - x) / 24) : 0);
  p.dither('c', (x, y) => 1.25 - fade(x) * 1.25 - Math.abs(y - 86 - Math.sin(x / 17) * 1.5) / 5, from, 78, to, 94);
  p.dither('a', (x, y) => 0.75 - fade(x) - Math.abs(y - 85 - Math.sin(x / 17) * 1.5) / 5, from, 78, to, 94);
}

function rock(p: Pix, seed: number) {
  const r = seeded(seed);
  p.rect(0, 0, W, H, '1');
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = r() * 66, s = 5 + r() * 10;
    p.dither('2', (i2, j) => 0.75 - Math.hypot((i2 - x) / 1.7, j - y) / s, Math.max(0, Math.floor(x - s * 2)), Math.max(0, Math.floor(y - s)), Math.min(W, Math.floor(x + s * 2)), Math.min(70, Math.floor(y + s)));
  }
  p.rect(0, 70, W, H - 70, '2');
  p.dither('3', (_, y) => 0.65 - Math.abs(y - 80) / 16, 0, 70, W, H);
  p.dither('1', (_, y) => (73 - y) / 4, 0, 70, W, 74).dither('1', (_, y) => (y - 88) / 9, 0, 88, W, H);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(r() * W), y = 74 + Math.floor(r() * 20);
    p.rect(x, y, 3, 1, '4').rect(x, y + 1, 4, 1, '1');
  }
  for (let x = 2; x < W; x += 6 + r() * 12) {
    const len = 5 + r() * 16;
    for (let y = 0; y < len; y++) {
      const half = (1 - y / len) * 4;
      p.rect(Math.round(x - half), y, Math.round(half * 2), 1, 'k').set(x - half, y, '2');
    }
  }
}

function mushroom(p: Pix, x: number, y: number, size: number) {
  p.dither('t', (i, j) => 0.6 - Math.hypot(i - x, j - y) / (size * 4), x - size * 3, y - size * 3, x + size * 3, y + size * 2);
  p.rect(x - 1, y, 2, size + 1, 's').oval(x, y - 1, size, size * 0.7, 'o').rect(x - size, y, size * 2 + 1, 1, 't').set(x - 1, y - 2, 'w');
}

export const SCENES: Record<string, () => Pix> = {
  camp() {
    const p = new Pix(W, H);
    evening(p);
    p.oval(156, 15, 7, 7, 'w').oval(158, 17, 1.5, 1.5, 's').oval(153, 13, 1.2, 1.2, 's');
    pines(p, 'd', 58, 22, 9, 3);
    pines(p, 'n', 64, 34, 15, 11);
    grass(p, 64, 5);
    // The mouth of the cave, on the left.
    p.oval(4, 66, 24, 28, '1').oval(3, 65, 21, 25, '2').dither('3', (x, y) => 0.8 - Math.hypot(x - 10, y - 46) / 18, 0, 38, 26, 66);
    p.oval(3, 72, 12, 17, 'k').rect(0, 76, 28, 20, 'm').dither('l', () => 0.3, 0, 76, 28, 96);
    path(p, 0, W);
    // Tent.
    for (let y = 0; y < 26; y++) {
      const half = y * 0.75;
      p.rect(Math.round(162 - half), 46 + y, Math.round(half), 1, 'r').rect(162, 46 + y, Math.round(half), 1, 'v');
      if (y > 9) p.rect(Math.round(162 - (y - 9) * 0.35), 46 + y, Math.round((y - 9) * 0.7), 1, 'k');
      if (y % 6 < 2) p.rect(Math.round(162 - half), 46 + y, Math.max(1, Math.round(half * 0.55)), 1, 'p');
    }
    // Firelight on the grass.
    return p.dither('u', (x, y) => 0.55 - Math.hypot((x - 98) / 2.2, y - 86) / 14, 60, 74, 136, H)
      .dither('f', (x, y) => 0.35 - Math.hypot((x - 98) / 2.6, y - 86) / 18, 55, 74, 141, H);
  },

  pond() {
    const p = new Pix(W, H);
    evening(p);
    pines(p, 'd', 50, 22, 10, 23);
    pines(p, 'n', 54, 26, 21, 31);
    grass(p, 54, 9);
    p.oval(124, 69, 62, 13, 'M').oval(124, 68, 60, 12, 't');
    p.dither('d', (x, y) => ((x - 124) / 60) ** 2 + ((y - 68) / 12) ** 2 > 1 ? 0 : (62 - y) / 9, 60, 54, W, 82);
    const r = seeded(4);
    for (let i = 0; i < 40; i++) {
      const x = 72 + r() * 104, y = 60 + r() * 18, w = 2 + Math.floor(r() * 6);
      if (((x + w - 124) / 56) ** 2 + ((y - 68) / 10) ** 2 < 0.9) p.rect(Math.round(x), Math.round(y), w, 1, r() > 0.7 ? 's' : 'o');
    }
    for (const [x, y] of [[86, 64], [158, 72], [150, 62]]) p.oval(x, y, 6, 2, 'm').oval(x, y - 0.5, 5, 1.4, 'l').rect(x, y - 2, 2, 2, 'p');
    for (const x of [64, 67, 71, 176, 180, 183, 187]) {
      const top = 40 + Math.floor(r() * 9);
      p.rect(x, top + 5, 1, 72 - top, 'l').rect(x - 1, top, 3, 7, 'b').set(x, top - 1, 'c').rect(x + 1, 62, 1, 12, 'M');
    }
    path(p, 0, 74);
    return p;
  },

  cave() {
    const p = new Pix(W, H);
    rock(p, 17);
    mushroom(p, 24, 74, 5); mushroom(p, 33, 78, 3); mushroom(p, 160, 72, 4);
    p.oval(192, 70, 16, 26, 'd').dither('h', (x, y) => 0.9 - Math.hypot(x - 192, y - 64) / 20, 176, 44, W, 80);
    return p.dither('s', (x, y) => 0.5 - Math.hypot(x - 192, y - 60) / 20, 178, 44, W, 76);
  },

  nest() {
    const p = new Pix(W, H);
    rock(p, 41);
    // A hole in the roof lets the evening in.
    p.oval(118, 0, 30, 12, 'd').dither('p', (x, y) => 0.7 - Math.hypot((x - 118) / 2, y) / 14, 88, 0, 148, 12);
    p.dither('h', (x, y) => (Math.abs(x - 118) < 20 + y * 0.35 ? 0.34 - y / 420 : 0), 60, 8, 180, 84);
    p.oval(118, 82, 38, 9, 'B').oval(118, 81, 36, 7, 'b').oval(118, 80, 32, 5, 'c');
    const r = seeded(12);
    for (let i = 0; i < 80; i++) {
      const a = r() * 6.28, x = 118 + Math.cos(a) * 34, y = 81 + Math.sin(a) * 6;
      p.rect(Math.round(x - 3), Math.round(y), 6, 1, r() > 0.5 ? 'a' : 'c');
    }
    for (const [x, y, c, l] of [[30, 72, 'v', 'p'], [38, 74, 'v', 'p'], [170, 72, 't', 'o'], [178, 76, 't', 'o']] as const) {
      for (let j = 0; j < 14; j++) p.rect(x - Math.min(3, Math.floor(j / 2)), y - 14 + j, Math.min(6, j + 1), 1, c).set(x - Math.min(2, Math.floor(j / 2)), y - 14 + j, l);
    }
    return p.oval(4, 70, 10, 20, 'k').rect(0, 78, 14, 14, '2');
  },
};
