// Lets the recording page (record.html) save its recordings into src/voice.
// Only exists in `npm run dev`; the finished game has no server.

import { execFile } from 'node:child_process';
import { mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import type { Plugin } from 'vite';

const run = promisify(execFile);
const ROOT = join(import.meta.dirname, '../src/voice');

/** Small files that every browser can play. Uses macOS's own converter, or ffmpeg. */
async function toM4a(wav: string, m4a: string) {
  try {
    await run('afconvert', [wav, m4a, '-f', 'm4af', '-d', 'aac', '-b', '96000']);
  } catch {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '96k', m4a]);
  }
}

export function voicePlugin(): Plugin {
  return {
    name: 'kidun-voice',
    apply: 'serve',
    // Saving a recording must not reload the page you are recording on. The game
    // picks up new files when its page is loaded.
    config: () => ({ server: { watch: { ignored: ['**/src/voice/**'] } } }),
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.headers.accept?.includes('text/html')) server.environments.client.moduleGraph.invalidateAll();
        next();
      });
      server.middlewares.use('/__voice', (req, res) => {
        void (async () => {
          const clip = decodeURIComponent((req.url ?? '').split('?')[0].slice(1));
          if (req.method === 'GET') {
            const files = await readdir(ROOT, { recursive: true });
            res.setHeader('content-type', 'application/json');
            return res.end(JSON.stringify(files.filter((f) => /\.(m4a|mp3|wav)$/.test(f))));
          }
          if (!/^[a-z]{2}\/[a-z0-9-]+\/[a-z0-9-]+$/.test(clip)) {
            res.statusCode = 400;
            return res.end();
          }
          const target = join(ROOT, `${clip}.m4a`);
          if (req.method === 'DELETE') await rm(target, { force: true });
          else if (req.method === 'PUT') {
            const parts: Buffer[] = [];
            for await (const part of req) parts.push(part as Buffer);
            const work = join(tmpdir(), `kidun-${process.pid}-${Date.now()}`);
            await writeFile(`${work}.wav`, Buffer.concat(parts));
            await mkdir(dirname(target), { recursive: true });
            await toM4a(`${work}.wav`, `${work}.m4a`);
            await rename(`${work}.m4a`, target);
            await rm(`${work}.wav`);
          }
          res.end();
        })().catch((e: unknown) => {
          server.config.logger.error(String(e));
          res.statusCode = 500;
          res.end(String(e));
        });
      });
    },
  };
}
