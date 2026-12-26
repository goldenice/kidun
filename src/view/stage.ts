// Draws the room and moves the hero about. It shows whatever state it is given
// and reports taps; it never decides anything.

import { scene, sprite, type Image } from '../art/images';
import { bayer } from '../art/pix';
import { H, W } from '../art/scenes';
import { holds, nouns } from '../core/engine';
import type { State, World } from '../core/types';

const SPEED = 62; // stage pixels per second
const FLOOR = 88;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

interface Actor { id: string; x: number; y: number; image: Image; arrow: boolean }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }

export class Stage {
  private ctx: CanvasRenderingContext2D;
  private shade = document.createElement('canvas');
  private shadeKey = '';
  private state!: State;
  private actors: Actor[] = [];
  private hero = { x: 0, target: 0, left: false };
  private arrived?: () => void;
  private curtain = { amount: 0, target: 0, done: undefined as (() => void) | undefined };
  private sparks: Spark[] = [];
  private marked: string[] = [];
  private last = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private world: World,
    private who: string,
    onTap: (id: string) => void,
  ) {
    canvas.width = this.shade.width = W;
    canvas.height = this.shade.height = H;
    this.ctx = canvas.getContext('2d')!;
    canvas.addEventListener('pointerdown', (e) => {
      const hit = this.at(e);
      if (hit) onTap(hit.id);
    });
    canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = this.at(e) ? 'pointer' : 'default'; });
    new ResizeObserver(() => this.fit()).observe(canvas.parentElement!);
    requestAnimationFrame((t) => this.frame(t));
  }

  /** Grow by whole device pixels only, so every art pixel is the same size. */
  private fit() {
    const box = this.canvas.parentElement!;
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(1, Math.floor(Math.min(box.clientWidth / W, box.clientHeight / H) * dpr)) / dpr;
    this.canvas.style.width = `${W * scale}px`;
    this.canvas.style.height = `${H * scale}px`;
  }

  /** Pass `hero` to place the hero: at a spot, or at the way in from another room. */
  show(state: State, hero?: number | { from: string }) {
    this.state = state;
    const room = this.room;
    this.actors = nouns(this.world, state, this.who).flatMap((n) => {
      if (n.kind === 'item') return [];
      const [x, y] = (n.kind === 'exit' ? room.exits : room.things)[n.id].at;
      const open = n.kind === 'exit' && room.exits[n.id].arrow === 'up';
      return [{ id: n.id, x, y, image: sprite(open ? 'door-open' : n.sprite), arrow: n.kind === 'exit' && !open }];
    }).sort((a, b) => a.y - b.y);
    if (hero !== undefined) {
      const x = typeof hero === 'number' ? hero : this.wayIn(hero.from);
      Object.assign(this.hero, { x, target: x, left: x > W / 2 });
    }
    this.canvas.setAttribute('aria-label', room.name[state.players[this.who].lang]);
  }

  mark(ids: string[]) { this.marked = ids; }

  walkTo(id: string): Promise<void> {
    const actor = this.actors.find((a) => a.id === id);
    if (!actor) return Promise.resolve();
    const { x } = this.hero;
    const gap = actor.arrow || actor.image.frames[0].height > 36 ? 0 : actor.image.frames[0].width / 2 + 9;
    const target = this.inside(actor.x + (x <= actor.x ? -gap : gap));
    if (calm.matches) this.hero.x = target;
    this.hero.target = target;
    return new Promise((resolve) => {
      this.arrived = () => {
        if (gap) this.hero.left = actor.x < this.hero.x;
        resolve();
      };
    });
  }

  /** Close the curtain, run `change`, open it again. */
  async wipe(change: () => void) {
    await this.draw(1);
    change();
    await this.draw(0);
  }

  burst(id: string | null, colors: string[], count = 14) {
    const actor = this.actors.find((a) => a.id === id);
    const x = actor?.x ?? this.hero.x;
    const y = actor ? actor.y - 14 : FLOOR - 16;
    for (let i = 0; i < count; i++) {
      this.sparks.push({
        x, y, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 50,
        life: 0.6 + Math.random() * 0.7, color: colors[i % colors.length],
      });
    }
  }

  private get room() { return this.world.rooms[this.state.players[this.who].room]; }

  /** Far enough in that the hero does not stand on the arrow back. */
  private wayIn(from: string): number {
    const x = Object.values(this.room.exits).find((e) => e.to === from)?.at[0] ?? W / 2;
    return Math.min(W - 34, Math.max(34, x));
  }

  private inside(x: number) { return Math.min(W - 16, Math.max(16, x)); }

  private draw(target: number): Promise<void> {
    if (calm.matches) this.curtain.amount = target;
    return new Promise((done) => Object.assign(this.curtain, { target, done }));
  }

  private at(e: PointerEvent): Actor | undefined {
    if (!this.state) return;
    const box = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const y = ((e.clientY - box.top) / box.height) * H;
    // Small fingers miss: every target is at least 24 stage pixels wide and tall.
    const far = (a: Actor) => {
      const { width, height } = a.image.frames[0];
      return Math.max(Math.abs(x - a.x) / Math.max(12, width / 2), Math.abs(y - (a.y - height / 2)) / Math.max(12, height / 2));
    };
    return this.actors.filter((a) => far(a) <= 1).sort((a, b) => far(a) - far(b))[0];
  }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.state) {
      this.update(dt);
      this.paint(now / 1000);
    }
    requestAnimationFrame((t) => this.frame(t));
  }

  private update(dt: number) {
    const { hero, curtain } = this;
    const gap = hero.target - hero.x;
    if (gap) {
      hero.left = gap < 0;
      hero.x = Math.abs(gap) <= SPEED * dt ? hero.target : hero.x + Math.sign(gap) * SPEED * dt;
    } else if (this.arrived) {
      const done = this.arrived;
      this.arrived = undefined;
      done();
    }
    const left = curtain.target - curtain.amount;
    if (left) curtain.amount = Math.abs(left) <= dt * 3.5 ? curtain.target : curtain.amount + Math.sign(left) * dt * 3.5;
    else if (curtain.done) {
      const { done } = curtain;
      curtain.done = undefined;
      done();
    }
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 110 * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  private paint(time: number) {
    const { ctx, hero } = this;
    ctx.drawImage(scene(this.room.scene), 0, 0);
    const beat = calm.matches ? 0 : time;
    const heroAt = FLOOR;
    let heroDrawn = false;
    const drawHero = () => {
      heroDrawn = true;
      const walking = hero.target !== hero.x;
      const image = sprite(walking ? 'hero-walk' : 'hero');
      const frame = image.frames[Math.floor(beat * 8) % image.frames.length];
      const bob = !walking && beat % 1.6 > 0.8 ? 1 : 0;
      this.shadow(hero.x, heroAt, 6);
      const x = Math.round(hero.x - frame.width / 2), y = heroAt - frame.height + bob;
      ctx.save();
      if (hero.left) { ctx.translate(x * 2 + frame.width, 0); ctx.scale(-1, 1); }
      // When breathing in, lose a row at the feet rather than sink into the floor.
      ctx.drawImage(frame, 0, 0, frame.width, frame.height - bob, x, y, frame.width, frame.height - bob);
      ctx.restore();
    };

    for (const a of this.actors) {
      if (!heroDrawn && a.y > heroAt) drawHero();
      this.paintActor(a, beat);
    }
    if (!heroDrawn) drawHero();

    this.paintDark();
    // Things that glow stay visible above the darkness.
    for (const a of this.actors) if (a.arrow || a.image === sprite('eyes')) this.paintActor(a, beat);

    for (const s of this.sparks) {
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }
    this.paintCurtain();
  }

  private paintActor(a: Actor, beat: number) {
    const lit = this.marked.includes(a.id);
    const frames = lit ? a.image.lit : a.image.frames;
    const speed = a.image === sprite('fire') ? 7 : 1.6;
    // Blinks (frogs, eyes) hold the first frame most of the time.
    const blink = a.image === sprite('frog') || a.image === sprite('eyes');
    const frame = blink ? frames[beat % 3 > 2.8 ? 1 : 0] : frames[Math.floor(beat * speed) % frames.length];
    const nudge = a.arrow ? Math.round(Math.sin(beat * 4)) : 0;
    this.ctx.drawImage(frame, Math.round(a.x - frame.width / 2) + nudge, Math.round(a.y - frame.height));
  }

  private shadow(x: number, y: number, r: number) {
    this.ctx.fillStyle = 'rgba(27, 21, 48, 0.35)';
    this.ctx.fillRect(Math.round(x - r), y - 2, r * 2, 2);
    this.ctx.fillRect(Math.round(x - r + 2), y, r * 2 - 4, 1);
  }

  /** A dithered circle of light around the hero. */
  private paintDark() {
    const { room, hero } = this;
    const dark = room.dark !== undefined && holds(room.dark, this.state, this.who);
    if (!dark && !room.dim) return;
    const x0 = Math.round(hero.x), y0 = FLOOR - 10;
    const [full, none] = dark ? [10, 26] : [58, 175];
    const key = `${x0}|${full}`;
    if (key !== this.shadeKey) {
      this.shadeKey = key;
      const ctx = this.shade.getContext('2d')!;
      const image = ctx.createImageData(W, H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const away = (Math.hypot(x - x0, (y - y0) * 1.15) - full) / (none - full);
          if (away > bayer(x, y)) image.data.set([27, 21, 48, 255], (y * W + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
    }
    this.ctx.drawImage(this.shade, 0, 0);
  }

  private paintCurtain() {
    const { amount } = this.curtain;
    if (!amount) return;
    this.ctx.fillStyle = '#1b1530';
    const size = 8;
    for (let y = 0; y < H / size; y++) {
      for (let x = 0; x < W / size; x++) {
        const grow = Math.min(1, Math.max(0, amount * 2 - x / (W / size)));
        const s = Math.ceil(size * grow);
        const inset = Math.floor((size - s) / 2);
        if (s) this.ctx.fillRect(x * size + inset, y * size + inset, s, s);
      }
    }
  }
}
