import { analyse, type Speech } from './timing';

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let muted = false;

/** The one audio output. Browsers only let it start after a tap or key press. */
export function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    // No crackling campfire from a tablet that was put away.
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx!.suspend() : ctx!.resume()));
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
  return ctx;
}

/** Everything plays through this, so one button can silence it all. */
export function output(): AudioNode {
  audio();
  return master!;
}

export function mute(on: boolean) {
  muted = on;
  if (master) master.gain.value = on ? 0 : 1;
}

export interface Clip { sound: AudioBuffer; speech: Speech }
const loaded = new Map<string, Promise<Clip | null>>();

export function loadClip(url: string): Promise<Clip | null> {
  if (!loaded.has(url)) {
    loaded.set(url, fetch(url).then((r) => r.arrayBuffer()).then((b) => audio().decodeAudioData(b))
      .then((sound) => ({ sound, speech: analyse(sound.getChannelData(0), sound.sampleRate) }))
      .catch(() => {
        // Offline for a moment: stay silent now, try again next time.
        loaded.delete(url);
        return null;
      }));
  }
  return loaded.get(url)!;
}
