// Every sound effect: what it should sound like, and for how long. The game
// plays src/sound/<name>.mp3; `npm run sounds` makes the missing ones.

export interface Sound {
  prompt: string;
  seconds: number;
  /** Background sounds repeat for as long as you are in the room. */
  loop?: true;
}

export const SOUNDS: Record<string, Sound> = {
  // Rooms
  'at-camp': { prompt: 'Small cozy campfire crackling close by, quiet night forest with soft crickets', seconds: 12, loop: true },
  'at-pond': { prompt: 'Calm pond at night, gentle water lapping, soft crickets, very peaceful', seconds: 12, loop: true },
  'in-cave': { prompt: 'Quiet friendly cave ambience, slow water drips with soft echo, not scary', seconds: 12, loop: true },
  'in-nest': { prompt: 'Soft airy cave with a light breeze and faint magical shimmer, peaceful', seconds: 12, loop: true },

  // Things that happen
  steps: { prompt: 'Four quick light footsteps of a small child on grass, close, dry', seconds: 1.2 },
  rustle: { prompt: 'Hand rustling in a leafy bush, picking berries', seconds: 1.5 },
  croak: { prompt: 'One short funny cartoon frog croak, ribbit', seconds: 1 },
  munch: { prompt: 'Cartoon frog happily munching juicy berries and one gulp', seconds: 2 },
  flutter: { prompt: 'Tiny bat wings fluttering briefly, soft and cute', seconds: 1 },
  chest: { prompt: 'Old wooden treasure chest creaks open, then a small magical sparkle, cozy storybook game sound', seconds: 2 },
  door: { prompt: 'Heavy stone door slowly grinds open in a cave, deep soft rumble with echo', seconds: 2.5 },
};
