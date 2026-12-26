// Works out from a recording when each word is said. Nobody has to mark words
// by hand: sentences are matched to the pauses in the sound, and the words in
// between share the time by length. Close enough to follow along with a finger.

export interface Speech {
  /** Seconds where the talking starts and ends, without the silence around it. */
  start: number;
  end: number;
  /** Quiet stretches in between. */
  pauses: { from: number; to: number }[];
  /** Makes recordings from different people and devices equally loud. */
  gain: number;
}

const FRAME = 0.01;

export function analyse(samples: Float32Array, rate: number): Speech {
  const size = Math.round(rate * FRAME);
  const loud: number[] = [];
  let peak = 0;
  for (let i = 0; i < samples.length; i += size) {
    let sum = 0;
    const end = Math.min(samples.length, i + size);
    for (let j = i; j < end; j++) {
      sum += samples[j] ** 2;
      peak = Math.max(peak, Math.abs(samples[j]));
    }
    loud.push(Math.sqrt(sum / (end - i)));
  }
  const limit = Math.max(0.002, [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)] * 0.08);
  const talking = loud.map((l) => l > limit);
  const first = talking.indexOf(true);
  if (first < 0) return { start: 0, end: samples.length / rate, pauses: [], gain: 1 };
  const last = talking.lastIndexOf(true);

  const pauses: Speech['pauses'] = [];
  for (let i = first; i <= last; i++) {
    if (talking[i]) continue;
    const from = i;
    while (!talking[i]) i++;
    if (i - from >= 10) pauses.push({ from: from * FRAME, to: i * FRAME });
  }
  const voiced = loud.filter((_, i) => talking[i]);
  const average = Math.sqrt(voiced.reduce((s, l) => s + l * l, 0) / voiced.length);
  return {
    start: first * FRAME, end: Math.min(samples.length / rate, (last + 1) * FRAME), pauses,
    gain: Math.min(0.1 / average, 0.95 / peak, 8),
  };
}

/** For each word: its place in the text, and the second it starts. */
export function wordTimes(text: string, speech: Speech): { at: number; time: number }[] {
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ at: m.index, word: m[0] }));
  const groups: (typeof words)[] = [[]];
  for (const w of words) {
    groups[groups.length - 1].push(w);
    if (/[.!?,:]$/.test(w.word)) groups.push([]);
  }
  if (!groups[groups.length - 1].length) groups.pop();

  // The longest pauses belong between the groups. Too few pauses: one long stretch.
  const breaks = [...speech.pauses].sort((a, b) => (b.to - b.from) - (a.to - a.from)).slice(0, groups.length - 1).sort((a, b) => a.from - b.from);
  const parts = breaks.length === groups.length - 1 ? groups : [words];
  const cuts = parts === groups ? breaks : [];

  return parts.flatMap((part, i) => {
    const from = i ? cuts[i - 1].to : speech.start;
    const to = i < cuts.length ? cuts[i].from : speech.end;
    const size = (w: string) => w.length + 1.5;
    const total = part.reduce((s, w) => s + size(w.word), 0);
    let done = 0;
    return part.map((w) => {
      const time = from + (done / total) * (to - from);
      done += size(w.word);
      return { at: w.at, time };
    });
  });
}
