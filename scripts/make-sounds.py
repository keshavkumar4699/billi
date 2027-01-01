"""Makes every sound that the product spec says is synthesised.

Her own voice (meow, mew, chirp, trill, whimper, sneeze) is not made here. The
spec asks for natural recordings; see assets/sounds/README.md.

    python3 scripts/make-sounds.py        needs numpy and ffmpeg
"""
import subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

SR = 32000
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'sounds'
rng = np.random.default_rng(7)
T = lambda s: np.arange(int(SR * s)) / SR
env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)

def band(x, lo, hi):
    """Keeps the frequencies between lo and hi, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    s = np.fft.rfft(x)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(s * g, len(x))
noise = lambda s, lo, hi: band(rng.standard_normal(int(SR * s)), lo, hi)
norm = lambda x, peak: x / (np.abs(x).max() or 1) * peak

def bells(s, notes, decay):
    """Soft struck metal: a few partials, each dying faster than the last."""
    t = T(s); out = np.zeros_like(t)
    for start, freq, vol in notes:
        u = np.maximum(0, t - start); on = t >= start
        for k, (ratio, amp) in enumerate([(1, 1), (2.01, .32), (2.99, .12), (4.2, .05)]):
            out += on * vol * amp * np.sin(2 * np.pi * freq * ratio * u) * env(u, .006, decay / (1 + k * .8))
    return out

def loop(x, s):
    """Folds the end over the start so it repeats without a click."""
    n = int(SR * s); a = x[:-n].copy(); f = np.linspace(0, 1, n)
    a[:n] = a[:n] * np.sqrt(f) + x[-n:] * np.sqrt(1 - f)
    return a

def hits(s, times, make):
    out = np.zeros(int(SR * s))
    for at, vol in times:
        h = make() * vol; i = int(at * SR); h = h[:len(out) - i]; out[i:i + len(h)] += h
    return out

def rain():
    x = norm(noise(7, 500, 7000), .5) + norm(noise(7, 120, 700), .22)
    drops = hits(7, [(rng.uniform(0, 6.9), rng.uniform(.1, .5)) for _ in range(170)], lambda: np.sin(2 * np.pi * rng.uniform(900, 3200) * T(.03)) * env(T(.03), .001, .006))
    return loop(x + drops * .5, 1)

def purr():
    t = T(5); rate = 25.5 + .8 * np.sin(2 * np.pi * .31 * t)
    beat = np.maximum(0, np.sin(2 * np.pi * np.cumsum(rate) / SR)) ** 3
    # In and out breaths sound a little different.
    breath = .5 + .5 * np.tanh(5 * np.sin(2 * np.pi * t / 2))
    body = noise(5, 60, 420) * (.55 + .45 * breath) + noise(5, 200, 900) * .35 * (1 - breath)
    swell = .72 + .28 * np.sin(2 * np.pi * t / 2) ** 2
    return loop(body * beat * swell, 1)

def rustle(s, grains, lo, hi):
    out = noise(s, lo, hi) * env(T(s), .03, s * .3) * .35
    return out + hits(s, [(rng.beta(1.6, 3) * s * .85, rng.uniform(.2, 1)) for _ in range(grains)], lambda: noise(.03, lo, hi) * env(T(.03), .002, .008))

def insects():
    t = T(6); out = np.zeros_like(t)
    for f, rate, vol in [(4300, 17, .5), (5100, 23, .32)]:
        out += vol * np.sin(2 * np.pi * f * t) * np.maximum(0, np.sin(2 * np.pi * rate * t)) ** 2 * (.5 + .5 * np.sin(2 * np.pi * t / 3 + rate)) ** 2
    return loop(out, 1)

SOUNDS = {
    # name: (samples, peak volume). Quiet on purpose: none of them may cover a book.
    'rain': (rain, .34), 'purr': (purr, .5), 'insects': (insects, .1),
    'hum': (lambda: (np.sin(2 * np.pi * 98 * T(5)) + .5 * np.sin(2 * np.pi * 147.4 * T(5)) + .22 * np.sin(2 * np.pi * 294.8 * T(5) + np.sin(2 * np.pi * .5 * T(5)))) * np.sin(np.pi * T(5) / 5) ** 1.3, .3),
    'chime': (lambda: bells(2.6, [(0, 523.25, .8), (.13, 659.25, .75), (.27, 783.99, .8), (.45, 1046.5, .5)], .75), .42),
    'note': (lambda: bells(1.4, [(0, 783.99, 1)], .45), .34),
    'tinkle': (lambda: bells(1.3, [(0, 2093, .6), (.07, 2637, .5), (.15, 3136, .55), (.25, 2793.8, .35)], .22), .24),
    'clink': (lambda: bells(.5, [(0, 2480, 1), (.02, 3320, .5)], .07), .26),
    'bell': (lambda: bells(4, [(0, 440, 1), (1.3, 440, .5)], 1.25), .36),
    'page': (lambda: rustle(.55, 46, 1500, 9000), .32), 'rustle': (lambda: rustle(.9, 80, 1100, 8000), .32), 'cloth': (lambda: rustle(.5, 20, 300, 2600), .3),
    'wind': (lambda: band(rng.standard_normal(int(SR * 3.2)), 180, 900) * np.sin(np.pi * T(3.2) / 3.2) ** 1.6 * (1 + .4 * np.sin(2 * np.pi * .9 * T(3.2))), .3),
    'steps': (lambda: hits(.9, [(.02, .8), (.2, .6), (.4, .75), (.6, .5)], lambda: noise(.07, 70, 520) * env(T(.07), .004, .016)), .32),
    'snow': (lambda: hits(1.1, [(.03, .8), (.3, .7), (.57, .8), (.83, .6)], lambda: noise(.14, 900, 5200) * env(T(.14), .02, .035)), .24),
    'splash': (lambda: noise(.6, 400, 5000) * env(T(.6), .01, .12) + .6 * hits(.6, [(.12, .8), (.2, .5), (.3, .4)], lambda: np.sin(2 * np.pi * np.linspace(900, 1700, int(SR * .05)) * T(.05)) * env(T(.05), .003, .014)), .3),
    'crunch': (lambda: hits(1.2, [(.02, 1), (.1, .5), (.34, .9), (.43, .5), (.68, .8), (.78, .4)], lambda: noise(.06, 700, 6500) * env(T(.06), .002, .014)), .28),
}

OUT.mkdir(parents=True, exist_ok=True)
for name, (make, peak) in SOUNDS.items():
    x = make(); x = norm(x - x.mean(), peak)
    if name not in ('rain', 'purr', 'insects'):  # the loops must meet end to end
        n = int(SR * .008); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        with wave.open(f.name, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-b:a', '64k', str(OUT / f'{name}.mp3')], check=True)
    print(f'{name:9} {len(x) / SR:4.1f} s  {(OUT / (name + ".mp3")).stat().st_size / 1024:5.1f} KB')
