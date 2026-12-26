// The one door between the screen and the game. Today the game runs in the
// same tab. For playing together, write another Session that sends commands to
// a server running the same `step`, and nothing in the view has to change.

import { newState, step } from './engine';
import { solve } from './solver';
import type { Command, Lang, Move, State, Turn, World } from './types';

export interface Session {
  readonly who: string;
  readonly state: State;
  send(command: Command): Promise<Turn>;
  hint(): Promise<Move | undefined>;
}

const SAVE = 'kidun.save';

export class LocalSession implements Session {
  readonly who = 'me';
  state: State;

  constructor(private world: World, lang: Lang, saved?: State) {
    this.state = saved ? step(world, saved, this.who, { speak: lang }).state : newState(world, this.who, Date.now() | 0, lang);
  }

  async send(command: Command): Promise<Turn> {
    const turn = step(this.world, this.state, this.who, command);
    this.state = turn.state;
    try {
      localStorage.setItem(SAVE, JSON.stringify(this.state));
    } catch { /* Private browsing: the game still works, it just forgets. */ }
    return turn;
  }

  async hint(): Promise<Move | undefined> {
    return solve(this.world, this.state, this.who)?.[0];
  }
}

/** The saved game, unless there is none or the world has changed too much to load it. */
export function loadSave(world: World): State | undefined {
  try {
    const state = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as State | null;
    const me = state?.players.me;
    if (state?.version !== 2 || !me || !(me.room in world.rooms)) return;
    if (me.bag.some((i) => !(i in world.items))) return;
    // Skills added since the game was saved start at the beginning.
    me.skills = { ...newState(world, 'me', 0, me.lang).players.me.skills, ...me.skills };
    return state;
  } catch {
    return;
  }
}
