"""Subdued retro coin "ka-ching": two notes (B5 -> E6), soft square, quick decay.
python3 tools/coin.py assets/sounds/unlock.wav   (the unlock sound)"""
import sys, wave
import numpy as np

SR = 44100

def note(freq, dur, decay):
    t = np.arange(int(SR * dur)) / SR
    # Square softened by only its first few odd harmonics: retro but not harsh.
    w = sum(np.sin(2 * np.pi * freq * k * t) / k for k in (1, 3, 5))
    env = np.exp(-t / decay) * np.minimum(1, t / 0.003)
    return w * env

a = note(987.77, 0.08, 0.05)      # "ka"
b = note(1318.51, 0.55, 0.16)     # "ching"
x = np.concatenate([a, b])
# Gentle low-pass (one-pole) takes the edge off.
y = np.empty_like(x); acc = 0.0
for i, v in enumerate(x):
    acc += 0.35 * (v - acc); y[i] = acc
y = y / np.abs(y).max() * 0.35   # subdued: peak about -9 dBFS
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype('<i2').tobytes())
