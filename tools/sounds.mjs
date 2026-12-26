// npm run sounds                 make the sound effects that have no file yet
// npm run sounds -- croak door   make these again
// Needs ELEVENLABS_API_KEY.

import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SOUNDS } from '../src/content/sounds.ts';
import { eleven, key } from './elevenlabs.mjs';

const file = (name) => join(import.meta.dirname, `../src/sound/${name}.mp3`);
const asked = process.argv.slice(2);
const todo = asked.length ? asked : Object.keys(SOUNDS).filter((n) => !existsSync(file(n)));

if (todo.length && !key) throw new Error('Set ELEVENLABS_API_KEY first.');
await Promise.all([0, 1, 2].map(async () => {
  for (let name = todo.shift(); name; name = todo.shift()) {
    const { prompt, seconds, loop = false } = SOUNDS[name];
    writeFileSync(file(name), await eleven('sound-generation', {
      text: prompt, duration_seconds: seconds, loop, prompt_influence: 0.5, model_id: 'eleven_text_to_sound_v2',
    }));
    console.log(name);
  }
}));
