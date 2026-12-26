// The shape of a world (written by hand, never changes while playing) and of
// the game state (changes every turn). Both are plain data: they can be saved
// as JSON, sent over a network, or searched by the solver.

export const VERBS = ['look', 'take', 'open', 'talk', 'give', 'go'] as const;
export type Verb = (typeof VERBS)[number];

export const SKILLS = ['count', 'add', 'spell', 'pattern'] as const;
export type Skill = (typeof SKILLS)[number];

export const LANGS = ['en', 'nl'] as const;
export type Lang = (typeof LANGS)[number];

/** Anything a child reads or hears, in every language. */
export type Text = Record<Lang, string>;

/**
 * The name of something. Dutch names include their article ("het vuur"),
 * because children have to learn the two together. English is always "the".
 */
export type Noun = Text;

// ---------------------------------------------------------------- world ----

export type Cond = { flag: string } | { has: string } | { not: Cond } | { all: Cond[] };

/** Either one value, or a list where the first entry whose `if` holds wins. */
export type Cases<T extends string | Text> = T | { if?: Cond; then: T }[];

export type Effect =
  /** `by` is the id of the thing that says it. Without it, the storyteller does.
   *  `mood` is a direction for whoever voices the line, like "sad, sniffling". */
  | { say: Text; by?: string; mood?: string }
  | { set: string }
  | { gain: string }
  | { lose: string }
  /** A sound effect from src/content/sounds.ts. */
  | { sound: string }
  /** Ask a question; `then` runs once it is solved. `sprite` is what gets counted. */
  | { challenge: Skill; sprite?: string; then: Effect[] };

export interface Rule {
  if?: Cond;
  do: Effect[];
}

export interface Thing {
  noun: Cases<Noun>;
  /** Other words a child might type for it. */
  also?: Partial<Record<Lang, string[]>>;
  sprite: Cases<string>;
  /** Where its feet are, in stage pixels (the stage is 192 x 96). */
  at: [x: number, y: number];
  showIf?: Cond;
  look: Cases<Text>;
  on?: Partial<Record<'take' | 'open' | 'talk', Rule[]>>;
  /** What happens when an item from the bag is given to it, by item id. */
  given?: Record<string, Rule[]>;
}

export interface Exit {
  noun: Noun;
  also?: Thing['also'];
  to: string;
  at: [x: number, y: number];
  arrow: 'left' | 'right' | 'up';
  showIf?: Cond;
}

export interface Room {
  name: Text;
  look: Cases<Text>;
  scene: string;
  /** Background sound, from src/content/sounds.ts. */
  ambience?: string;
  /** While this holds, only a small circle around the hero is visible. */
  dark?: Cond;
  /** Draw soft lamp light instead of full brightness. */
  dim?: boolean;
  things: Record<string, Thing>;
  exits: Record<string, Exit>;
}

export interface Item {
  noun: Noun;
  also?: Thing['also'];
  sprite: string;
  look: Text;
}

export interface World {
  start: { room: string; x: number };
  goal: Cond;
  rooms: Record<string, Room>;
  items: Record<string, Item>;
}

// ---------------------------------------------------------------- state ----

/**
 * Every kind of question is the same thing underneath: a row with gaps, and
 * tiles to fill the gaps in order. A tile is a number, a letter, or `#sprite`.
 */
export interface Challenge {
  skill: Skill;
  level: number;
  prompt: Text;
  /** A word to say but not to show, since spelling it is the question. */
  word?: string;
  /** Pictures to look at or count. */
  groups: { sprite: string; n: number }[];
  /** `null` marks a gap. */
  row: (string | null)[];
  /** The right tile for each gap, left to right. */
  answers: string[];
  filled: number;
  tiles: string[];
  /** Tiles ruled out for the current gap. */
  out: string[];
  misses: number;
  then: Effect[];
}

export interface Player {
  lang: Lang;
  room: string;
  bag: string[];
  skills: Record<Skill, { level: number; streak: number }>;
  challenge: Challenge | null;
}

export interface State {
  version: 2;
  seed: number;
  /** Facts about the world, shared by everyone in it. */
  flags: Record<string, true>;
  players: Record<string, Player>;
}

// ------------------------------------------------------ commands, events ----

export type Move = { verb: Verb; noun?: string; to?: string };
export type Command = Move | { answer: string } | { help: true } | { leave: true } | { speak: Lang };

export type GameEvent =
  | { type: 'walk'; to: string }
  | { type: 'enter'; room: string; from: string }
  | { type: 'say'; text: Text; by?: string }
  | { type: 'gain'; item: string }
  | { type: 'lose'; item: string }
  | { type: 'sound'; name: string }
  | { type: 'ask' }
  | { type: 'right'; done: boolean }
  | { type: 'wrong' }
  | { type: 'win' };

export interface Turn {
  state: State;
  events: GameEvent[];
}
