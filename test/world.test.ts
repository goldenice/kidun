// Checks on the story itself. These run against whatever world is listed here,
// so a typo or a dead end in new content fails before a child finds it.

import { describe, expect, it } from 'vitest';
import { FRAMES } from '../src/art/sprites';
import { SCENES } from '../src/art/scenes';
import { demo } from '../src/content/demo';
import { SOUNDS } from '../src/content/sounds';
import { newState, step } from '../src/core/engine';
import { voiceLines } from '../src/core/lines';
import { key, playPerfectly, solve, usefulMoves } from '../src/core/solver';
import { LANGS, type Cases, type Cond, type Effect, type State, type Text, type World } from '../src/core/types';

const png = Object.keys(import.meta.glob('../src/art/png/*.png')).map((f) => f.match(/([^/]+?)(@\d+)?\.png$/)![1]);
const options = <T extends string | Text>(c: Cases<T>): T[] => (Array.isArray(c) ? c.map((x) => x.then) : [c]);
const conditions = <T extends string | Text>(c: Cases<T>) => (Array.isArray(c) ? c.map((x) => x.if) : []);

function everyState(world: World): State[] {
  const start = newState(world, 'me', 1, 'en');
  const seen = new Map([[key(start, 'me'), start]]);
  for (const state of seen.values()) {
    for (const move of usefulMoves(world, state, 'me')) {
      const next = playPerfectly(world, state, 'me', move);
      if (!seen.has(key(next, 'me'))) seen.set(key(next, 'me'), next);
    }
  }
  return [...seen.values()];
}

describe.each([['demo', demo]])('%s', (_, world) => {
  const things = Object.values(world.rooms).flatMap((r) => Object.values(r.things));
  const rules = things.flatMap((t) => [...Object.values(t.on ?? {}), ...Object.values(t.given ?? {})].flat());
  const flat = (list: Effect[]): Effect[] => list.flatMap((e) => ('challenge' in e ? [e, ...flat(e.then)] : [e]));
  const effects = flat(rules.flatMap((r) => r.do));

  it('only uses art, rooms and items that exist', () => {
    const sprites = [
      ...things.flatMap((t) => options(t.sprite)),
      ...Object.values(world.items).map((i) => i.sprite),
      ...effects.flatMap((e) => ('challenge' in e && e.sprite ? [e.sprite] : [])),
    ];
    for (const s of sprites) expect([...Object.keys(FRAMES), ...png]).toContain(s);
    for (const r of Object.values(world.rooms)) {
      expect([...Object.keys(SCENES), ...png.map((p) => p.replace('scene-', ''))]).toContain(r.scene);
      for (const e of Object.values(r.exits)) expect(Object.keys(world.rooms)).toContain(e.to);
    }
    for (const e of effects) if ('sound' in e) expect(SOUNDS).toHaveProperty([e.sound]);
    for (const r of Object.values(world.rooms)) if (r.ambience) expect(SOUNDS[r.ambience].loop).toBe(true);
    const items = [...effects.flatMap((e) => ('gain' in e ? [e.gain] : 'lose' in e ? [e.lose] : [])), ...things.flatMap((t) => Object.keys(t.given ?? {}))];
    for (const i of items) expect(Object.keys(world.items)).toContain(i);
  });

  it('only checks flags that something sets', () => {
    const set = effects.flatMap((e) => ('set' in e ? [e.set] : []));
    const flags = (c?: Cond): string[] => (!c ? [] : 'flag' in c ? [c.flag] : 'not' in c ? flags(c.not) : 'all' in c ? c.all.flatMap(flags) : []);
    const conds = [
      world.goal, ...rules.map((r) => r.if),
      ...things.flatMap((t) => [t.showIf, ...conditions(t.noun), ...conditions(t.sprite), ...conditions(t.look)]),
      ...Object.values(world.rooms).flatMap((r) => [r.dark, ...Object.values(r.exits).map((e) => e.showIf), ...conditions(r.look)]),
    ];
    for (const f of conds.flatMap(flags)) expect(set).toContain(f);
  });

  it('gives every noun in a room its own id', () => {
    for (const r of Object.values(world.rooms)) {
      const ids = [...Object.keys(r.things), ...Object.keys(r.exits), ...Object.keys(world.items)];
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('can be finished from every situation a player can get into', () => {
    const states = everyState(world);
    expect(states.length).toBeGreaterThan(5);
    for (const s of states) expect(solve(world, s, 'me'), key(s, 'me')).not.toBeNull();
  });

  it('always has something to say, and says it in short sentences', () => {
    for (const s of everyState(world)) {
      for (const move of [{ verb: 'look' as const }, ...usefulMoves(world, s, 'me')]) {
        const said = step(world, s, 'me', move).events;
        expect(said.some((e) => e.type === 'say' || e.type === 'ask')).toBe(true);
        for (const e of said) {
          if (e.type !== 'say') continue;
          for (const lang of LANGS) {
            expect(e.text[lang]).not.toBe('');
            for (const sentence of e.text[lang].split(/[.!?]/)) expect(sentence.trim().split(/\s+/).length, sentence).toBeLessThanOrEqual(10);
          }
        }
      }
    }
  });

  it('ends every list of cases with one that always holds', () => {
    const lists = [...things.flatMap((t) => [conditions(t.noun), conditions(t.sprite), conditions(t.look)]), ...Object.values(world.rooms).map((r) => conditions(r.look))];
    for (const l of lists.filter((x) => x.length)) expect(l[l.length - 1]).toBeUndefined();
  });

  it('gives Dutch nouns their article', () => {
    const names = [...things.flatMap((t) => options(t.noun)), ...Object.values(world.items).map((i) => i.noun), ...Object.values(world.rooms).flatMap((r) => Object.values(r.exits).map((e) => e.noun))];
    for (const n of names) {
      expect(n.nl).toMatch(/^(de|het) \S+$/);
      expect(n.en).toMatch(/^\S+$/);
    }
  });

  it('can voice everything that is said', () => {
    const texts = new Set(voiceLines(world).map((l) => `${l.lang}|${l.who}|${l.text}`));
    for (const s of everyState(world)) {
      for (const move of usefulMoves(world, s, 'me')) {
        for (const e of step(world, s, 'me', move).events) {
          if (e.type === 'say') for (const lang of LANGS) expect(texts).toContain(`${lang}|${e.by ?? 'narrator'}|${e.text[lang]}`);
        }
      }
    }
  });
});
