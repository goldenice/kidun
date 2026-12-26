# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["mlx-audio", "mlx-whisper", "soundfile", "numpy"]
# ///
"""Speaks lines with VoxCPM2 (Apache-2.0), on this Mac. Called by voices.mjs.

Each character has a reference recording in tools/cast, one per language. It is
made once from the description below, and every line copies that voice. To
change a voice, delete its file and edit the description, or replace the file
with ten seconds of someone talking (who agrees to it).
"""

import json
import re
import subprocess
import sys
import tempfile
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import mlx.core as mx
import mlx_whisper
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load

CAST = Path(__file__).parent / "cast"
LANGUAGE = {"nl": "native Dutch speaker from the Netherlands", "en": "native British English speaker"}
VOICE = {
    "narrator": "A kind grandfather with a warm, deep, gentle voice, telling a bedtime story to his grandchildren",
    "frog": "A goofy, excited cartoon character with a raspy, silly, high energy male voice",
    "bat": "A sleepy young man with a soft, gentle, quiet, whispering voice",
}
SAMPLE = {
    "nl": "Hallo! Ik ben zo blij dat je er bent. Kom maar mee, dan gaan we samen op avontuur door het bos.",
    "en": "Hello! I am so happy that you are here. Come with me, and we will go on an adventure in the woods.",
}
TRIES = 12


def plain(text):
    text = unicodedata.normalize("NFD", text.lower())
    return re.sub(r"[^a-z0-9 ]", "", text).strip()


def heard(audio, rate, lang):
    """What a speech recogniser makes of it. Silence around short words helps it."""
    quiet = np.zeros(rate // 2, dtype=np.float32)
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, np.concatenate([quiet, audio, quiet]), rate)
        out = mlx_whisper.transcribe(f.name, path_or_hf_repo="mlx-community/whisper-large-v3-turbo", language=lang, condition_on_previous_text=False)
    return out["text"].strip()


def pitch(audio, rate):
    """Middle pitch of the voice in Hz, by autocorrelation."""
    size, found = int(rate * 0.04), []
    lo, hi = int(rate / 500), int(rate / 65)
    loud = np.abs(audio).max() * 0.1
    for i in range(0, len(audio) - size, size // 2):
        frame = audio[i : i + size]
        if np.sqrt((frame**2).mean()) < loud:
            continue
        frame = frame - frame.mean()
        same = np.fft.irfft(np.abs(np.fft.rfft(frame, size * 2)) ** 2)[:size]
        at = lo + int(np.argmax(same[lo:hi]))
        if same[at] > 0.5 * same[0]:
            found.append(rate / at)
    return float(np.median(found)) if found else 0.0


def speak(model, text, **how):
    result = next(model.generate(text=text, **how))
    return np.array(result.audio, dtype=np.float32).squeeze(), result.sample_rate


def best(model, text, lang, tone=None, **how):
    """Try until it says the right words in the right voice; keep the best try."""
    top = None
    for seed in range(TRIES):
        mx.random.seed(seed)
        # Single words often work better when called out, so every other try does that.
        say = text[:-1] + "!" if seed % 2 and " " not in text.strip() else text
        audio, rate = speak(model, say, **how)
        words = heard(audio, rate, lang)
        right = SequenceMatcher(None, plain(words), plain(text)).ratio()
        hz = pitch(audio, rate)
        off = abs(12 * np.log2(hz / tone)) if tone and hz else 0
        # Rushed or dragging speech is a sign of a bad take.
        pace = len(text) / (len(audio) / rate)
        score = right - max(0, off - 4) * 0.05 - (0.2 if not 3 < pace < 24 else 0)
        if top is None or score > top["score"]:
            top = {"score": score, "right": right, "off": off, "audio": audio, "rate": rate, "words": words}
        if score > 0.97:
            break
    return top


def main():
    lines, out = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
    model = load("mlx-community/VoxCPM2-8bit")
    CAST.mkdir(exist_ok=True)
    tones, unsure = {}, []
    for n, line in enumerate(lines, 1):
        lang, who, text = line["lang"], line["who"], line["text"]
        cast = CAST / f"{lang}-{who}.wav"
        if not cast.exists():
            print(f"New voice: {cast.name}", flush=True)
            take = best(model, SAMPLE[lang], lang, instruct=f"{VOICE.get(who, VOICE['narrator'])}, {LANGUAGE[lang]}")
            sf.write(cast, take["audio"], take["rate"])
        if cast not in tones:
            audio, rate = sf.read(cast, dtype="float32")
            tones[cast] = pitch(audio, rate)
        full = text if text[-1] in ".!?" else text[0].upper() + text[1:] + "."
        take = best(model, full, lang, tone=tones[cast], ref_audio=str(cast))
        target = out / f"{line['clip']}.ai.m4a"
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            sf.write(f.name, take["audio"], take["rate"])
            subprocess.run(["afconvert", f.name, str(target), "-f", "m4af", "-d", "aac", "-b", "96000"], check=True)
        print(f"{n}/{len(lines)} [{lang}] {who}: {text}", flush=True)
        if take["score"] < 0.9:
            unsure.append(f"  [{lang}] {who}: {text}   (sounded like: {take['words']}; {take['off']:.0f} semitones off)")
    if unsure:
        print(f"\nListen to these {len(unsure)}, they may be wrong:\n" + "\n".join(unsure))


main()
