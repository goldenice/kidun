import { describe, expect, it } from 'vitest';
import { FRAMES } from '../src/art/sprites';
import { demo } from '../src/content/demo';
import { adjust, makeChallenge, MAX_LEVEL, WORDS } from '../src/core/challenge';
import { newState, nouns, REPLIES, step } from '../src/core/engine';
import { clipFor } from '../src/core/lines';
import { close, parse } from '../src/core/parser';
import { playPerfectly } from '../src/core/solver';
import { LANGS, SKILLS, type Command, type State } from '../src/core/types';
import { analyse, wordTimes } from '../src/view/timing';

const start = () => newState(demo, 'me', 42, 'en');
const after = (state: State, ...commands: Command[]) => commands.reduce((s, c) => step(demo, s, 'me', c).state, state);
const withBerries = () => playPerfectly(demo, start(), 'me', { verb: 'take', noun: 'bush' });

describe('questions', () => {
  let seed = 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  it.each(LANGS.flatMap((lang) => SKILLS.flatMap((s) => Array.from({ length: MAX_LEVEL }, (_, i) => [lang, s, i + 1] as const))))('%s %s level %i is always answerable', (lang, skill, level) => {
    for (let i = 0; i < 300; i++) {
      const c = makeChallenge(skill, level, lang, rand, []);
      expect(c.row.filter((t) => t === null)).toHaveLength(c.answers.length);
      expect(new Set(c.tiles).size).toBe(c.tiles.length);
      for (const a of c.answers) expect(c.tiles).toContain(a);
      if (skill === 'count') expect(c.answers[0]).toBe(String(c.groups[0].n));
      if (skill === 'add') {
        expect(c.answers[0]).toBe(String(c.groups[0].n + c.groups[1].n));
        for (const g of c.groups) expect(g.n).toBeGreaterThan(0);
      }
      for (const g of c.groups) expect(FRAMES).toHaveProperty(g.sprite);
    }
  });

  it('spells only words without repeated letters', () => {
    for (const { word } of LANGS.flatMap((l) => [...WORDS[l].short, ...WORDS[l].long])) expect(new Set(word).size, word).toBe(word.length);
  });

  it('gets harder after clean answers and easier after misses', () => {
    const skill = { level: 1, streak: 0 };
    adjust(skill, 0); adjust(skill, 0);
    expect(skill.level).toBe(2);
    adjust(skill, 1);
    expect(skill.level).toBe(2);
    adjust(skill, 2);
    expect(skill.level).toBe(1);
  });

  it('a wrong tile costs nothing but the tile', () => {
    const asked = after(start(), { verb: 'take', noun: 'bush' });
    const c = asked.players.me.challenge!;
    const wrong = c.tiles.find((t) => t !== c.answers[0])!;
    const turn = step(demo, asked, 'me', { answer: wrong });
    expect(turn.events).toEqual([{ type: 'wrong' }]);
    expect(turn.state.players.me.challenge!.out).toEqual([wrong]);
    expect(after(turn.state, { answer: c.answers[0] }).players.me.bag).toEqual(['berries']);
  });

  it('can be walked away from', () => {
    const left = after(start(), { verb: 'take', noun: 'bush' }, { leave: true });
    expect(left.players.me.challenge).toBeNull();
    expect(left.players.me.bag).toEqual([]);
  });
});

describe('engine', () => {
  it('never changes the state it was given', () => {
    const s = start(), copy = structuredClone(s);
    step(demo, s, 'me', { verb: 'go', noun: 'pond' });
    expect(s).toEqual(copy);
  });

  it('shares the world but not the bag between players', () => {
    const s = withBerries();
    s.players.you = structuredClone(start().players.me);
    const turn = step(demo, s, 'you', { verb: 'take', noun: 'bush' });
    expect(turn.events).toContainEqual({ type: 'say', text: { en: 'There are no berries left.', nl: 'Er zijn geen bessen meer.' } });
    expect(turn.state.players.you.bag).toEqual([]);
  });

  it('refuses things that are not there', () => {
    const { state, events } = step(demo, start(), 'me', { verb: 'open', noun: 'chest' });
    expect(events).toEqual([{ type: 'say', text: REPLIES.notHere }]);
    expect(state.players.me.room).toBe('camp');
  });
});

describe('language', () => {
  it('can change halfway, and drops a word that was being spelled', () => {
    const cave = start();
    Object.assign(cave.players.me, { room: 'cave', bag: ['lamp'] });
    const spelling = after(cave, { verb: 'open', noun: 'chest' });
    expect(spelling.players.me.challenge).not.toBeNull();
    const dutch = after(spelling, { speak: 'nl' });
    expect(dutch.players.me.challenge).toBeNull();
    const word = after(dutch, { verb: 'open', noun: 'chest' }).players.me.challenge!.word;
    expect(WORDS.nl.short.map((w) => w.word)).toContain(word);
  });
});

describe('voice', () => {
  /** Talking (a tone) and silence, as [seconds, loud]. */
  const sound = (...parts: [number, boolean][]) => Float32Array.from(parts.flatMap(([s, on]) => Array.from({ length: s * 8000 }, (_, i) => (on ? Math.sin(i / 3) * 0.3 : 0.0003))));

  it('puts the words of each sentence between the right pauses', () => {
    const speech = analyse(sound([0.5, false], [1, true], [0.4, false], [2, true], [0.5, false]), 8000);
    expect(speech.start).toBeCloseTo(0.5, 1);
    expect(speech.end).toBeCloseTo(3.9, 1);
    const times = wordTimes('Shh now. I am sleeping.', speech);
    expect(times.map((t) => t.at)).toEqual([0, 4, 9, 11, 14]);
    expect(times[2].time).toBeCloseTo(1.9, 1);
    expect(times[4].time).toBeGreaterThan(2.4);
  });

  it('manages without pauses, and with silence', () => {
    const times = wordTimes('One. Two.', analyse(sound([1, true]), 8000));
    expect(times[0].time).toBeLessThan(times[1].time);
    expect(analyse(new Float32Array(8000), 8000).gain).toBe(1);
  });

  it('gives a changed text a new file', () => {
    expect(clipFor('nl', 'frog', 'Mmm, lekker!')).toMatch(/^nl\/frog\/mmm-lekker-\w+$/);
    expect(clipFor('nl', 'frog', 'Mmm, lekker!')).not.toBe(clipFor('nl', 'frog', 'Mmm, lekker.'));
  });
});

describe('typing', () => {
  const at = (s: State) => nouns(demo, s, 'me');
  const pond = () => after(withBerries(), { verb: 'go', noun: 'pond' });

  it.each([
    ['look at the fire', { verb: 'look', noun: 'fire' }],
    ['LOOK FIRE!', { verb: 'look', noun: 'fire' }],
    ['lok fier', { verb: 'look', noun: 'fire' }],
    ['look', { verb: 'look' }],
    ['pick up berries', { verb: 'take', noun: 'bush' }],
    ['go to the pond', { verb: 'go', noun: 'pond' }],
    ['pond', { verb: 'go', noun: 'pond' }],
    ['sign', { verb: 'look', noun: 'sign' }],
  ])('understands "%s"', (text, move) => expect(parse(text, at(start()), 'en')).toEqual(move));

  it.each([
    ['kijk naar het vuur', { verb: 'look', noun: 'fire' }],
    ['Lees het bord!', { verb: 'look', noun: 'sign' }],
    ['kijk', { verb: 'look' }],
    ['pluk de bessen', { verb: 'take', noun: 'bush' }],
    ['ga naar de vijver', { verb: 'go', noun: 'pond' }],
    ['naar de grot', { verb: 'go', noun: 'cave' }],
    ['vijvr', { verb: 'go', noun: 'pond' }],
  ])('understands Dutch: "%s"', (text, move) => expect(parse(text, at(start()), 'nl')).toEqual(move));

  it.each(['geef de bessen aan de kikker', 'geef kikker bessen', 'voer de kikker de bessen'])('understands Dutch: "%s"', (text) => {
    expect(parse(text, at(pond()), 'nl')).toEqual({ verb: 'give', noun: 'berries', to: 'frog' });
  });

  it.each(['open de deur', 'doe de deur open', 'maak de deur open'])('understands Dutch: "%s"', (text) => {
    const cave = start();
    Object.assign(cave.players.me, { room: 'cave', bag: ['lamp'] });
    expect(parse(text, at(cave), 'nl')).toEqual({ verb: 'open', noun: 'door' });
  });

  it.each(['give the berries to the frog', 'give frog berries', 'feed frog the berries'])('understands "%s"', (text) => {
    expect(parse(text, at(pond()), 'en')).toEqual({ verb: 'give', noun: 'berries', to: 'frog' });
  });

  it('means the berries in the bag once you have them', () => {
    expect(parse('look berries', at(withBerries()), 'en')).toEqual({ verb: 'look', noun: 'berries' });
  });

  it.each([['', /Type/], ['take', /Which thing/], ['look unicorn', /unicorn/], ['give berries', /Who do you/]])('asks back about "%s"', (text, reply) => {
    const move = parse(text, at(pond()), 'en');
    expect('problem' in move && move.problem.en).toMatch(reply);
  });

  it('forgives one slip in longer words only', () => {
    expect(close('forg', 'frog')).toBe(true);
    expect(close('frg', 'frog')).toBe(true);
    expect(close('dog', 'frog')).toBe(false);
    expect(close('bat', 'cat')).toBe(false);
  });
});
