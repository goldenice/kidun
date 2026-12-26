// A tiny paint program. Everything is drawn with the letters of one palette,
// so the whole game shares its colours and stays easy to recolour.

export const PALETTE: Record<string, string> = {
  k: '#1b1530', n: '#2c2a55', d: '#4a4a8c', h: '#7f86c6', s: '#a9cbe8', w: '#f7f4ec',
  M: '#1e4a43', m: '#2f7a52', l: '#62b04d', y: '#b9dc63',
  B: '#4a2b33', b: '#7e4a3a', c: '#bd7746', a: '#e8b878',
  f: '#f2762e', u: '#ffd046', r: '#d63a4f', p: '#f59aa6',
  '1': '#363850', '2': '#5d6080', '3': '#8a8ea6', '4': '#c3c8d4',
  t: '#2b7fa8', o: '#7fd6d8', v: '#7a3a78',
};

/** 4x4 ordered dither thresholds, 0..1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export class Pix {
  readonly px: string[];
  constructor(readonly w: number, readonly h: number, fill = '.') {
    this.px = new Array(w * h).fill(fill);
  }

  get(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? '.' : this.px[y * this.w + x];
  }

  set(x: number, y: number, c: string) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  oval(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, c);
      }
    }
    return this;
  }

  /** Paint where `amount(x, y)` (0..1) beats the dither pattern. */
  dither(c: string, amount: (x: number, y: number) => number, x0 = 0, y0 = 0, x1 = this.w, y1 = this.h) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (amount(x, y) > bayer(x, y)) this.set(x, y, c);
    return this;
  }

  /** Dithered top-to-bottom blend through several colours. */
  blend(colors: string, y0: number, y1: number) {
    for (let y = y0; y < y1; y++) {
      const t = ((y - y0) / (y1 - y0)) * (colors.length - 1);
      const i = Math.min(colors.length - 2, Math.floor(t));
      for (let x = 0; x < this.w; x++) this.set(x, y, t - i > bayer(x, y) ? colors[i + 1] : colors[i]);
    }
    return this;
  }

  stamp(rows: string[], x: number, y: number) {
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.' && c !== ' ') this.set(x + i, y + j, c); }));
    return this;
  }

  /** A copy one pixel bigger on every side, with a line around the shape. */
  outlined(c: string) {
    const out = new Pix(this.w + 2, this.h + 2);
    for (let y = -1; y <= this.h; y++) {
      for (let x = -1; x <= this.w; x++) {
        const here = this.get(x, y);
        const edge = here === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => this.get(x + i, y + j) !== '.');
        out.set(x + 1, y + 1, edge ? c : here);
      }
    }
    return out;
  }

  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext('2d')!;
    const image = ctx.createImageData(this.w, this.h);
    this.px.forEach((c, i) => {
      if (c === '.') return;
      const rgb = parseInt(PALETTE[c].slice(1), 16);
      image.data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], i * 4);
    });
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
}

export function grid(art: string): Pix {
  const rows = art.split('\n').map((r) => r.trim()).filter(Boolean);
  return new Pix(Math.max(...rows.map((r) => r.length)), rows.length).stamp(rows, 0, 0);
}

/** Repeatable random numbers, so painted scenes look the same every time. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
