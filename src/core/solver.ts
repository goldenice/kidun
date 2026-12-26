// Walks through every situation a player can reach. The tests use it to prove
// nobody can get stuck; the hint button uses it to find the next useful move.

import { holds, nouns, step } from './engine';
import type { Move, State, World } from './types';

/** Moves the author wrote a rule for, plus walking. */
export function usefulMoves(world: World, state: State, who: string): Move[] {
  const room = world.rooms[state.players[who].room];
  const moves: Move[] = [];
  const here = nouns(world, state, who);
  for (const n of here) {
    if (n.kind === 'exit') moves.push({ verb: 'go', noun: n.id });
    if (n.kind !== 'thing') continue;
    const thing = room.things[n.id];
    for (const verb of ['take', 'open', 'talk'] as const) {
      if (thing.on?.[verb]) moves.push({ verb, noun: n.id });
    }
    for (const item of here) {
      if (item.kind === 'item' && thing.given?.[item.id]) moves.push({ verb: 'give', noun: item.id, to: n.id });
    }
  }
  return moves;
}

export function key(state: State, who: string): string {
  const me = state.players[who];
  return [me.room, [...me.bag].sort(), Object.keys(state.flags).sort()].join('|');
}

/** Make a move and answer any question it leads to correctly. */
export function playPerfectly(world: World, state: State, who: string, move: Move): State {
  let next = step(world, state, who, move).state;
  for (let c = next.players[who].challenge; c; c = next.players[who].challenge) {
    next = step(world, next, who, { answer: c.answers[c.filled] }).state;
  }
  return next;
}

/** Shortest list of moves to the goal, or null if there is none within `limit` situations. */
export function solve(world: World, start: State, who: string, limit = 5000): Move[] | null {
  const root = structuredClone(start);
  root.players[who].challenge = null;
  const seen = new Set([key(root, who)]);
  const queue: { state: State; path: Move[] }[] = [{ state: root, path: [] }];
  for (let i = 0; i < queue.length && seen.size < limit; i++) {
    const { state, path } = queue[i];
    if (holds(world.goal, state, who)) return path;
    for (const move of usefulMoves(world, state, who)) {
      const next = playPerfectly(world, state, who, move);
      const k = key(next, who);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ state: next, path: [...path, move] });
    }
  }
  return null;
}
