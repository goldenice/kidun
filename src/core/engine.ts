// The rules of the game. Pure: same world + state + command always gives the
// same result, and nothing in here knows about screens. That is what lets the
// solver search it now, and a server run it for several children later.

import { adjust, makeChallenge } from './challenge';
import type {
  Cases, Command, Cond, Effect, GameEvent, Lang, Move, Noun, Player, Rule, Skill, State, Text, Thing, Turn, World,
} from './types';
import { SKILLS } from './types';

/** What the storyteller says when a move has no rule of its own. */
export const REPLIES = {
  notHere: { en: 'You do not see that here.', nl: 'Dat zie je hier niet.' },
  thatWay: { en: 'You can go that way.', nl: 'Die kant kun je op.' },
  inBag: { en: 'You already have that in your bag.', nl: 'Dat zit al in je tas.' },
  forWhom: { en: 'Who is it for?', nl: 'Voor wie is het?' },
  noThanks: { en: 'No, that is not what they need.', nl: 'Nee, dat is niet wat ze zoeken.' },
  stays: { en: 'No, that has to stay here.', nl: 'Nee, dat moet hier blijven.' },
  shut: { en: 'That does not open.', nl: 'Dat kan niet open.' },
  silent: { en: 'You say hello. It stays quiet.', nl: 'Je zegt hallo. Het blijft stil.' },
  arrived: { en: 'You are right next to it.', nl: 'Je staat er vlak naast.' },
  bagOnly: { en: 'You can only give things from your bag.', nl: 'Je kunt alleen iets uit je tas geven.' },
} satisfies Record<string, Text>;

export function newState(world: World, who: string, seed: number, lang: Lang): State {
  const skills = Object.fromEntries(SKILLS.map((s) => [s, { level: 1, streak: 0 }])) as Player['skills'];
  return {
    version: 2,
    seed,
    flags: {},
    players: { [who]: { lang, room: world.start.room, bag: [], skills, challenge: null } },
  };
}

export function holds(cond: Cond | undefined, state: State, who: string): boolean {
  if (!cond) return true;
  if ('flag' in cond) return cond.flag in state.flags;
  if ('has' in cond) return state.players[who].bag.includes(cond.has);
  if ('not' in cond) return !holds(cond.not, state, who);
  return cond.all.every((c) => holds(c, state, who));
}

export function pick<T extends string | Text>(cases: Cases<T>, state: State, who: string): T {
  if (!Array.isArray(cases)) return cases;
  // Without a match, the last entry: the tests make sure that one has no `if`.
  return (cases.find((c) => holds(c.if, state, who)) ?? cases[cases.length - 1]).then;
}

/** Something that can go in a sentence. */
export interface Named {
  id: string;
  kind: 'thing' | 'exit' | 'item';
  noun: Noun;
  also: Thing['also'];
  sprite: string;
}

/** Everything the player can put in a sentence right now. */
export function nouns(world: World, state: State, who: string): Named[] {
  const me = state.players[who];
  const room = world.rooms[me.room];
  const out: Named[] = [];
  for (const [id, t] of Object.entries(room.things)) {
    if (!holds(t.showIf, state, who)) continue;
    out.push({ id, kind: 'thing', noun: pick(t.noun, state, who), also: t.also, sprite: pick(t.sprite, state, who) });
  }
  for (const [id, e] of Object.entries(room.exits)) {
    if (!holds(e.showIf, state, who)) continue;
    out.push({ id, kind: 'exit', noun: e.noun, also: e.also, sprite: `arrow-${e.arrow}` });
  }
  for (const id of me.bag) {
    const item = world.items[id];
    out.push({ id, kind: 'item', noun: item.noun, also: item.also, sprite: item.sprite });
  }
  return out;
}

/** mulberry32, with its position kept in the state so turns can be replayed. */
function random(state: State): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function step(world: World, before: State, who: string, command: Command): Turn {
  const state = structuredClone(before);
  const me = state.players[who];
  const events: GameEvent[] = [];
  const say = (text: Text, by?: string) => events.push(by ? { type: 'say', text, by } : { type: 'say', text });
  const hadWon = holds(world.goal, state, who);

  const run = (effects: Effect[]) => {
    for (const e of effects) {
      if ('say' in e) say(e.say, e.by);
      else if ('set' in e) state.flags[e.set] = true;
      else if ('sound' in e) events.push({ type: 'sound', name: e.sound });
      else if ('gain' in e) {
        me.bag.push(e.gain);
        events.push({ type: 'gain', item: e.gain });
      } else if ('lose' in e) {
        me.bag = me.bag.filter((i) => i !== e.lose);
        events.push({ type: 'lose', item: e.lose });
      } else {
        const skill: Skill = e.challenge;
        me.challenge = makeChallenge(skill, me.skills[skill].level, me.lang, () => random(state), e.then, e.sprite);
        events.push({ type: 'ask' });
      }
    }
  };

  const runRules = (rules: Rule[] | undefined, otherwise: Text) => {
    const rule = rules?.find((r) => holds(r.if, state, who));
    if (rule) run(rule.do);
    else say(otherwise);
  };

  if ('answer' in command) answer(command.answer);
  else if ('help' in command) ruleOneOut();
  else if ('leave' in command) me.challenge = null;
  else if ('speak' in command) {
    me.lang = command.speak;
    // A half-spelled word makes no sense in another language.
    if (me.challenge?.word) me.challenge = null;
  }
  else if (!me.challenge) move(command);

  if (!hadWon && holds(world.goal, state, who)) events.push({ type: 'win' });
  return { state, events };

  function answer(tile: string) {
    const c = me.challenge;
    if (!c || !c.tiles.includes(tile)) return;
    if (tile !== c.answers[c.filled]) {
      c.misses++;
      if (!c.out.includes(tile)) c.out.push(tile);
      events.push({ type: 'wrong' });
      return;
    }
    c.row[c.row.indexOf(null)] = tile;
    c.filled++;
    c.out = [];
    const done = c.filled === c.answers.length;
    events.push({ type: 'right', done });
    if (!done) return;
    adjust(me.skills[c.skill], c.misses);
    me.challenge = null;
    run(c.then);
  }

  function ruleOneOut() {
    const c = me.challenge;
    if (!c) return;
    const placed = c.answers.slice(0, c.filled);
    const wrong = c.tiles.find((t) => t !== c.answers[c.filled] && !c.out.includes(t) && !placed.includes(t));
    // Asking for help counts as a miss for difficulty, never as a mistake on screen.
    if (wrong) { c.out.push(wrong); c.misses++; }
  }

  function move({ verb, noun, to }: Move) {
    const room = world.rooms[me.room];
    if (!noun) {
      if (verb === 'look') say(pick(room.look, state, who));
      return;
    }
    const here = nouns(world, state, who);
    const target = here.find((n) => n.id === noun);
    if (!target) return say(REPLIES.notHere);

    if (target.kind === 'exit') {
      events.push({ type: 'walk', to: noun });
      if (verb !== 'go') return say(REPLIES.thatWay);
      const from = me.room;
      me.room = room.exits[noun].to;
      events.push({ type: 'enter', room: me.room, from });
      return say(pick(world.rooms[me.room].look, state, who));
    }

    if (target.kind === 'item') {
      if (verb === 'look') return say(world.items[noun].look);
      if (verb !== 'give') return say(REPLIES.inBag);
      const taker = here.find((n) => n.id === to && n.kind === 'thing');
      if (!taker) return say(REPLIES.forWhom);
      events.push({ type: 'walk', to: taker.id });
      return runRules(room.things[taker.id].given?.[noun], REPLIES.noThanks);
    }

    const thing = room.things[noun];
    events.push({ type: 'walk', to: noun });
    switch (verb) {
      case 'look': return say(pick(thing.look, state, who));
      case 'take': return runRules(thing.on?.take, REPLIES.stays);
      case 'open': return runRules(thing.on?.open, REPLIES.shut);
      case 'talk': return runRules(thing.on?.talk, REPLIES.silent);
      case 'go': return say(REPLIES.arrived);
      case 'give': return say(REPLIES.bagOnly);
    }
  }
}
