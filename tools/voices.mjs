// npm run voices                      make AI voices for every line without a recording
// npm run voices -- --list            only show what is missing or no longer used
// npm run voices -- --lang nl --who frog   only these
// npm run voices -- --redo            make existing AI voices again

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { eleven, key } from './elevenlabs.mjs';

// Characters voiced by ElevenLabs. All others are made on this Mac by voices.py.
const ELEVEN = {
  dragon: { voice: 'cgSgspJ2msm6clMCkdW9', style: 'tiny, high-pitched baby dragon voice' }, // Jessica
};

const { values: want } = parseArgs({
  options: { lang: { type: 'string' }, who: { type: 'string' }, redo: { type: 'boolean' }, list: { type: 'boolean' } },
});
const root = join(import.meta.dirname, '..');
const dir = join(root, 'src/voice');

const vite = await createServer({ root, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { voiceLines } = await vite.ssrLoadModule('/src/core/lines.ts');
const { demo } = await vite.ssrLoadModule('/src/content/demo.ts');
await vite.close();
const lines = voiceLines(demo);

const has = (clip, end) => existsSync(join(dir, clip + end));
const known = new Set(lines.map((l) => l.clip));
const unused = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.m4a') && !known.has(f.replace(/(\.ai)?\.m4a$/, '')));

const todo = lines.filter((l) => (!want.lang || l.lang === want.lang) && (!want.who || l.who === want.who)
  && !has(l.clip, '.m4a') && (want.redo || !has(l.clip, '.ai.m4a')));

console.log(`${lines.length} lines: ${lines.filter((l) => has(l.clip, '.m4a')).length} recorded, ${lines.filter((l) => !has(l.clip, '.m4a') && has(l.clip, '.ai.m4a')).length} AI. To make now: ${todo.length}.`);
if (unused.length) console.log(`No longer used, safe to delete:\n${unused.map((f) => `  src/voice/${f}`).join('\n')}`);
if (want.list) for (const l of todo) console.log(`  [${l.lang}] ${l.who}: ${l.text}`);
else {
  const work = mkdtempSync(join(tmpdir(), 'kidun-'));
  const online = todo.filter((l) => l.who in ELEVEN);
  if (online.length && !key) console.log(`Skipping ${online.length} lines: they need ELEVENLABS_API_KEY.`);
  else for (const l of online) {
    const { voice, style } = ELEVEN[l.who];
    const mp3 = await eleven(`text-to-speech/${voice}`, { text: `[${style}] [${l.mood ?? 'cheerful'}] ${l.text}`, model_id: 'eleven_v3', language_code: l.lang });
    const target = join(dir, `${l.clip}.ai.m4a`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(join(work, 'line.mp3'), mp3);
    execFileSync('afconvert', [join(work, 'line.mp3'), target, '-f', 'm4af', '-d', 'aac', '-b', '96000']);
    console.log(`[${l.lang}] ${l.who}: ${l.text}`);
  }

  const local = todo.filter((l) => !(l.who in ELEVEN));
  if (!local.length) process.exit();
  const list = join(work, 'lines.json');
  writeFileSync(list, JSON.stringify(local));
  const { status, error } = spawnSync('uv', ['run', '--script', join(import.meta.dirname, 'voices.py'), list, dir], { stdio: 'inherit' });
  if (error) console.error('This needs uv: https://docs.astral.sh/uv');
  process.exit(status ?? 1);
}
