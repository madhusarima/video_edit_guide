#!/usr/bin/env python3
"""Synthesises a soft, cheerful instrumental loop (marimba-style plucks + warm pad + light shaker).
Usage: python3 make_music.py out.wav seconds"""
import sys, numpy as np, wave
SR = 44100
out, secs = sys.argv[1], float(sys.argv[2])
n = int(SR * secs)
mix = np.zeros((n, 2))
rng = np.random.default_rng(7)

def note_freq(m): return 440.0 * 2 ** ((m - 69) / 12)

def pluck(freq, dur, vel=1.0):
    t = np.arange(int(SR * dur)) / SR
    # marimba-ish: sine + 4x partial with fast decay
    env = np.exp(-t * 5.5)
    y = np.sin(2 * np.pi * freq * t) * env + .25 * np.sin(2 * np.pi * freq * 4 * t) * np.exp(-t * 18) + .1 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t * 9)
    y[:60] *= np.linspace(0, 1, 60)
    return y * vel

def pad(freqs, dur):
    t = np.arange(int(SR * dur)) / SR
    y = sum(np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 2 * t) for f in freqs) / len(freqs)
    a = np.minimum(1, t / .6) * np.minimum(1, (dur - t) / .8)
    return y * a

def add(sig, at, pan=0.0, gain=1.0):
    i = int(at * SR); j = min(n, i + len(sig))
    if i >= n: return
    seg = sig[:j - i] * gain
    mix[i:j, 0] += seg * (1 - max(0, pan)); mix[i:j, 1] += seg * (1 + min(0, pan))

bpm = 100; beat = 60 / bpm; bar = 4 * beat
chords = [([60, 64, 67], 48), ([55, 59, 62], 43), ([57, 60, 64], 45), ([53, 57, 60], 41)]  # C G Am F
patterns = [[0, 1, 2, 1, 2, 1, 0, 1], [0, 2, 1, 2, 0, 1, 2, 1]]
melody = [72, 74, 76, 79, 76, 74, 72, 67]  # pentatonic motif
bars = int(secs / bar) + 1
for b in range(bars):
    t0 = b * bar
    notes, bass = chords[b % 4]
    add(pad([note_freq(m - 12) for m in notes], bar + .3), t0, gain=.10)
    add(pluck(note_freq(bass), bar * .5, 1), t0, gain=.30)
    add(pluck(note_freq(bass + 7), beat * 1.5, 1), t0 + 2 * beat, gain=.20)
    pat = patterns[(b // 4) % 2]
    for k, idx in enumerate(pat):
        add(pluck(note_freq(notes[idx] + 12), beat, 1), t0 + k * beat / 2, pan=(-.3 if k % 2 else .3), gain=.20)
    if b % 2 == 1:  # little melodic phrase every other bar
        for k in range(4):
            m = melody[(b * 2 + k) % len(melody)]
            add(pluck(note_freq(m + 12), beat * 1.2, 1), t0 + (k * 1.0 + 0.0) * beat, pan=.15, gain=.14)
    # shaker on off-beats
    for k in range(8):
        t = np.arange(int(SR * .06)) / SR
        sh = rng.standard_normal(len(t)) * np.exp(-t * 60) * (0.5 if k % 2 == 0 else 1.0)
        add(sh, t0 + k * beat / 2, gain=.025)

mix *= 0.8 / max(1e-6, np.abs(mix).max())
fade = int(SR * 2.5); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix[:int(SR * 1.0)] *= np.linspace(0, 1, int(SR * 1.0))[:, None]
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote', out)
