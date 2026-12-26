// A page to voice the game yourself: /record.html while `npm run dev` runs.
// Recordings go straight into src/voice and replace the AI voice for that line.

import '@fontsource/andika/latin.css';
import './style.css';
import { demo } from '../content/demo';
import { voiceLines, type VoiceLine } from '../core/lines';
import { LANGS } from '../core/types';
import { LANGUAGE_NAME } from '../core/words';
import { el } from '../view/dom';
import { analyse } from '../view/timing';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const all = voiceLines(demo);
const langPick = $<HTMLSelectElement>('lang');
const whoPick = $<HTMLSelectElement>('who');

let files = new Set<string>();
let shown: VoiceLine[] = [];
let index = 0;
let recorder: MediaRecorder | undefined;
let mic: MediaStream | undefined;
let busy = false;
let ctx: AudioContext | undefined;
const player = new Audio();

const mine = (l: VoiceLine) => files.has(`${l.clip}.m4a`);
const ai = (l: VoiceLine) => files.has(`${l.clip}.ai.m4a`);

langPick.append(...LANGS.map((l) => new Option(LANGUAGE_NAME[l], l)));
langPick.value = localStorage.getItem('kidun.lang') ?? 'nl';
whoPick.append(...[...new Set(all.map((l) => l.who))].map((w) => new Option(w, w)));
langPick.onchange = whoPick.onchange = () => { index = 0; filter(); };

async function refresh() {
  files = new Set(await (await fetch('/__voice')).json() as string[]);
}

function filter() {
  shown = all.filter((l) => l.lang === langPick.value && l.who === whoPick.value);
  draw();
}

function draw() {
  const line = shown[index];
  $('count').textContent = `${shown.filter(mine).length} of ${shown.length} recorded by you`;
  $('speaker').textContent = `${line.who} says${line.mood ? ` (${line.mood})` : ''}`;
  $('line').textContent = line.text;
  $('line').lang = line.lang;
  $('record').textContent = recorder ? 'Stop' : mine(line) ? 'Record again' : 'Record';
  $('record').classList.toggle('on', Boolean(recorder));
  $<HTMLButtonElement>('listen').disabled = !mine(line) && !ai(line);
  $('remove').hidden = !mine(line);
  $('lines').replaceChildren(...shown.map((l, i) => {
    const state = mine(l) ? 'you' : ai(l) ? 'AI' : 'none';
    const item = el('li', {}, el('button', { type: 'button', onclick: () => go(i) }, el('span', { className: `state ${state}` }, state), l.text));
    if (i === index) item.ariaCurrent = 'true';
    return item;
  }));
  $('lines').children[index].scrollIntoView({ block: 'nearest' });
}

function go(to: number) {
  if (recorder || busy) return;
  index = Math.min(shown.length - 1, Math.max(0, to));
  player.pause();
  $('status').textContent = '';
  draw();
}

function listen() {
  const line = shown[index];
  const file = mine(line) ? `${line.clip}.m4a` : ai(line) ? `${line.clip}.ai.m4a` : null;
  if (!file) return;
  player.src = `/src/voice/${file}?${Date.now()}`;
  void player.play();
}

async function record() {
  if (recorder) return recorder.stop();
  if (busy) return;
  busy = true;
  player.pause();
  try {
    // Phone-call processing makes a voice sound thin; leave it off.
    mic ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch {
    $('status').textContent = 'The browser may not use the microphone. Allow it in the address bar, then try again.';
    busy = false;
    return;
  }
  ctx ??= new AudioContext();
  await ctx.resume();
  const line = shown[index];
  const chunks: Blob[] = [];
  const now = new MediaRecorder(mic);
  recorder = now;
  now.ondataavailable = (e) => chunks.push(e.data);
  now.onstop = () => {
    recorder = undefined;
    void save(line, new Blob(chunks)).finally(() => { busy = false; draw(); });
  };
  now.start();
  meter(mic);
  $('status').textContent = 'Recording…';
  draw();
}

async function save(line: VoiceLine, blob: Blob) {
  const sound = await ctx!.decodeAudioData(await blob.arrayBuffer());
  const samples = sound.getChannelData(0);
  const speech = analyse(samples, sound.sampleRate);
  if (speech.end - speech.start < 0.15 || Math.max(...speechPeak(samples)) < 0.01) {
    $('status').textContent = 'Nothing heard, so nothing saved. Is the right microphone on?';
    return;
  }
  const from = Math.max(0, Math.floor((speech.start - 0.1) * sound.sampleRate));
  const to = Math.ceil((speech.end + 0.2) * sound.sampleRate);
  const answer = await fetch(`/__voice/${line.clip}`, { method: 'PUT', body: wav(samples.slice(from, to), sound.sampleRate) });
  if (!answer.ok) {
    $('status').textContent = `Not saved: ${await answer.text()}`;
    return;
  }
  files.add(`${line.clip}.m4a`);
  $('status').textContent = 'Saved.';
  listen();
}

/** Loudest sample per second or so; spreading a whole recording into Math.max overflows. */
function speechPeak(samples: Float32Array): number[] {
  const out = [0];
  for (let i = 0; i < samples.length; i += 40000) out.push(Math.max(...samples.subarray(i, i + 40000)));
  return out;
}

function wav(samples: Float32Array, rate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Blob([view.buffer], { type: 'audio/wav' });
}

function meter(stream: MediaStream) {
  const source = ctx!.createMediaStreamSource(stream);
  const tap = ctx!.createAnalyser();
  source.connect(tap);
  const data = new Float32Array(tap.fftSize);
  const bar = $('meter').firstElementChild as HTMLElement;
  const tick = () => {
    if (!recorder) {
      source.disconnect();
      bar.style.width = '0';
      return;
    }
    tap.getFloatTimeDomainData(data);
    const peak = Math.max(...data.map(Math.abs));
    bar.style.width = `${Math.min(100, peak * 100)}%`;
    bar.classList.toggle('hot', peak > 0.95);
    requestAnimationFrame(tick);
  };
  tick();
}

async function remove() {
  const line = shown[index];
  if (!mine(line) || busy || recorder) return;
  await fetch(`/__voice/${line.clip}`, { method: 'DELETE' });
  files.delete(`${line.clip}.m4a`);
  $('status').textContent = ai(line) ? 'Deleted. The AI voice is back for this line.' : 'Deleted.';
  draw();
}

$('record').onclick = () => void record();
$('listen').onclick = listen;
$('previous').onclick = () => go(index - 1);
$('next').onclick = () => go(index + 1);
$('remove').onclick = () => void remove();
document.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLSelectElement || e.repeat || e.metaKey || e.ctrlKey) return;
  const act = { ' ': () => void record(), p: listen, ArrowLeft: () => go(index - 1), ArrowRight: () => go(index + 1) }[e.key];
  if (!act) return;
  e.preventDefault();
  act();
});

await refresh();
filter();
