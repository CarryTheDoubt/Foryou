"""Generates original, royalty-free demo music and ambience for the site.

All audio is synthesized locally with numpy -- no third-party recordings.
Run: python scripts/generate_audio.py
"""
import numpy as np
import lameenc
from pathlib import Path

SR = 32000
OUT = Path(__file__).resolve().parent.parent / "assets" / "music"
SND = Path(__file__).resolve().parent.parent / "assets" / "sounds"
OUT.mkdir(parents=True, exist_ok=True)
SND.mkdir(parents=True, exist_ok=True)


def midi_hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def smoothstep(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def env_ad(n, attack, release, total):
    t = np.arange(n) / SR
    a = smoothstep(t / max(attack, 1e-4))
    r = smoothstep((total - t) / max(release, 1e-4))
    return a * r


def pad_note(f, dur, amp, rng):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k, a in enumerate([1.0, 0.32, 0.13, 0.055, 0.025]):
        det = 1 + (k * 0.00025)
        out += a * np.sin(2 * np.pi * f * det * t + rng.uniform(0, 6.28))
        out += a * 0.4 * np.sin(2 * np.pi * f * (2 - det) * t + rng.uniform(0, 6.28))
    out *= 1 + 0.08 * np.sin(2 * np.pi * 0.11 * t + rng.uniform(0, 6.28))
    e = env_ad(n, dur * 0.45, dur * 0.5, dur)
    return out * e * amp


def bell_note(f, dur, amp, rng):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k, a in enumerate([1.0, 0.42, 0.16, 0.06]):
        fk = f * (1 + 0.0018 * k * k) * (k + 1)
        out += a * np.sin(2 * np.pi * fk * t + rng.uniform(0, 6.28)) * np.exp(-t * (1.6 + 0.9 * k))
    out *= 1 - np.exp(-t * 120)
    return out * amp


def soft_clip(x):
    return np.tanh(x * 1.1) / np.tanh(1.1)


def reverb(x, seconds=1.9, wet=0.32, seed=1):
    r = np.random.default_rng(seed)
    n_ir = int(seconds * SR)
    t = np.arange(n_ir) / SR
    ir_l = r.normal(0, 1, n_ir) * np.exp(-t * 2.6)
    ir_r = r.normal(0, 1, n_ir) * np.exp(-t * 2.6)
    k = 40
    ker = np.ones(k) / k
    ir_l = np.convolve(ir_l, ker, "same")
    ir_r = np.convolve(ir_r, ker, "same")
    ir_l /= np.sqrt(np.sum(ir_l ** 2))
    ir_r /= np.sqrt(np.sum(ir_r ** 2))
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    n = x.shape[0]
    size = 1
    while size < n + n_ir:
        size *= 2
    out = np.zeros_like(x)
    for ch, ir in ((0, ir_l), (1, ir_r)):
        X = np.fft.rfft(x[:, ch], size)
        H = np.fft.rfft(ir, size)
        out[:, ch] = np.fft.irfft(X * H, size)[:n]
    return x * (1 - wet) + out * wet * 1.9


CHORDS = {
    "Cmaj7": [48, 55, 59, 64, 67],
    "Am7": [45, 52, 55, 60, 64],
    "Fmaj7": [41, 48, 53, 57, 64],
    "G6": [43, 50, 52, 59, 64],
    "Dm7": [50, 57, 60, 65, 69],
    "Em7": [40, 52, 55, 59, 62],
    "Gmaj": [43, 50, 55, 59, 62],
    "Fmaj9": [41, 48, 52, 57, 60, 67],
    "Dmaj7": [50, 57, 61, 66, 69],
    "Bm7": [47, 54, 57, 62, 66],
    "Gmaj7": [43, 50, 54, 59, 66],
    "A6": [45, 52, 54, 61, 64],
}


def build_track(bpm, progression, dur, melody_center, seed, arp=True, melody=True, pad_amp=0.5):
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    L = np.zeros(n)
    R = np.zeros(n)
    wet = np.zeros(n)

    beat = 60 / bpm
    bar = beat * 4
    ci = 0
    tt = 0.0
    while tt < dur:
        chord = progression[ci % len(progression)]
        notes = CHORDS[chord]
        cdur = min(bar + 2.2, dur - tt + 2.5)
        seg_n = int(cdur * SR)
        for i, m in enumerate(notes):
            sig = pad_note(midi_hz(m), cdur, pad_amp * (0.95 if i == 0 else 0.62), r)
            pan = -0.25 + 0.5 * (i / max(1, len(notes) - 1)) + r.uniform(-0.08, 0.08)
            pan = float(np.clip(pan, -0.8, 0.8))
            start = int(tt * SR)
            ln = min(seg_n, n - start)
            if ln > 0:
                L[start:start + ln] += sig[:ln] * np.sqrt((1 - pan) / 2)
                R[start:start + ln] += sig[:ln] * np.sqrt((1 + pan) / 2)
                wet[start:start + ln] += sig[:ln] * 0.5
        bass = midi_hz(CHORDS[chord][0] - 12)
        bd = min(cdur * 0.95, dur - tt)
        bn = int(bd * SR)
        if bn > 0:
            bt = np.arange(bn) / SR
            b = np.sin(2 * np.pi * bass * bt + r.uniform(0, 6.28)) * env_ad(bn, 1.2, 1.5, bd) * 0.20
            st = int(tt * SR)
            ln = min(bn, n - st)
            if ln > 0:
                L[st:st + ln] += b[:ln]
                R[st:st + ln] += b[:ln]
        if arp:
            step = beat / 2
            k = 0
            at = tt + 0.15
            while at < tt + bar and at < dur - 1:
                tone = notes[k % len(notes)] + 12 * (1 if k % 4 in (1, 3) else 0)
                sig = bell_note(midi_hz(tone), 2.2, 0.055 + r.uniform(0, 0.02), r)
                st = int(at * SR)
                ln = min(len(sig), n - st)
                if ln > 0:
                    p = r.uniform(-0.35, 0.35)
                    L[st:st + ln] += sig[:ln] * np.sqrt((1 - p) / 2)
                    R[st:st + ln] += sig[:ln] * np.sqrt((1 + p) / 2)
                    wet[st:st + ln] += sig[:ln] * 0.7
                k += 1
                at += step
        tt += bar
        ci += 1

    if melody:
        scale = [0, 2, 4, 7, 9, 12, 14, 16]
        mt = 4.0 + r.uniform(0, 3)
        while mt < dur - 4:
            count = r.integers(2, 5)
            for j in range(int(count)):
                deg = scale[r.integers(0, len(scale))]
                sig = bell_note(midi_hz(melody_center + deg), 3.6, 0.13 + r.uniform(0, 0.05), r)
                st = int(mt * SR)
                ln = min(len(sig), n - st)
                if ln > 0:
                    p = -0.2 if j % 2 else 0.2
                    L[st:st + ln] += sig[:ln] * np.sqrt((1 - p) / 2)
                    R[st:st + ln] += sig[:ln] * np.sqrt((1 + p) / 2)
                    wet[st:st + ln] += sig[:ln] * 0.9
                mt += beat * (1 if r.random() < 0.6 else 2)
            mt += 4.0 + r.uniform(0, 4)

    air = r.normal(0, 0.006, n)
    for _ in range(2):
        air = np.convolve(air, [0.05, 0.95], "same")
    L += air
    R += air

    sig = np.stack([L, R], 1)
    sig = reverb(sig + wet[:, None] * 0.35, wet=0.34, seed=seed)
    fi = int(3.0 * SR)
    fo = int(5.0 * SR)
    sig[:fi] *= np.linspace(0, 1, fi)[:, None]
    sig[-fo:] *= np.linspace(1, 0, fo)[:, None]
    sig = soft_clip(sig)
    sig /= np.max(np.abs(sig)) + 1e-9
    sig *= 0.82
    return sig


def encode_mp3(sig, path, kbps=64, mono=False):
    if mono:
        if sig.ndim == 2:
            sig = sig.mean(1)
        sig = sig[:, None]
    data = (np.clip(sig, -1, 1) * 32767).astype(np.int16)
    enc = lameenc.Encoder()
    enc.set_bit_rate(kbps)
    enc.set_in_sample_rate(SR)
    enc.set_channels(1 if mono else 2)
    enc.set_quality(5)
    mp3 = enc.encode(data.tobytes()) + enc.flush()
    Path(path).write_bytes(mp3)
    print(path, f"{len(mp3) // 1024} KB", f"{len(sig) / SR:.0f}s")


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), 1 / SR)
    mask = ((freqs >= lo) & (freqs <= hi)).astype(float)
    mask = np.convolve(mask, np.ones(9) / 9, "same")
    return np.fft.irfft(X * mask, len(x))


def build_ambience():
    r = np.random.default_rng(5)
    total = 27.0
    n = int(total * SR)
    t = np.arange(n) / SR
    w = r.normal(0, 1, n)
    w = np.cumsum(w)
    w -= np.linspace(w[0], w[-1], n)
    w /= np.max(np.abs(w)) + 1e-9
    wind_l = bandpass(w, 60, 900)
    wind_r = bandpass(np.roll(w, 997), 60, 900)
    mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.055 * t) * 0.6 + 0.2 * np.sin(2 * np.pi * 0.017 * t + 1.3)
    wind_l *= mod * 0.10
    wind_r *= mod * 0.10
    rust_l = np.zeros(n)
    rust_r = np.zeros(n)
    for _ in range(90):
        at = r.uniform(0, total - 1.5)
        bl = r.uniform(0.25, 1.2)
        bn = int(bl * SR)
        start = int(at * SR)
        if start + bn > n:
            continue
        noise = r.normal(0, 1, bn)
        rust = bandpass(noise, 1800, 7500)
        e = np.exp(-np.linspace(0, 4, bn)) * (1 - np.exp(-np.linspace(0, 30, bn)))
        amp = r.uniform(0.01, 0.05)
        p = r.uniform(-0.7, 0.7)
        rust_l[start:start + bn] += rust * e * amp * np.sqrt((1 - p) / 2)
        rust_r[start:start + bn] += rust * e * amp * np.sqrt((1 + p) / 2)
    amb = np.stack([wind_l, wind_r], 1) + np.stack([rust_l, rust_r], 1)
    xf = int(3 * SR)
    out = amb[: int(24 * SR)].copy()
    tail = amb[int(24 * SR): int(24 * SR) + xf]
    wts = np.linspace(0, 1, xf)[:, None]
    out[:xf] = out[:xf] * (1 - wts) + tail * wts
    out = out / (np.max(np.abs(out)) + 1e-9) * 0.5
    encode_mp3(out, SND / "leaf-ambience.mp3", kbps=48)


if __name__ == "__main__":
    sig = build_track(84, ["Cmaj7", "Am7", "Fmaj7", "G6", "Dm7", "G6"], 96, 72, 11)
    encode_mp3(sig, OUT / "01-golden-hour.mp3")

    sig = build_track(76, ["Fmaj7", "Em7", "Dm7", "Cmaj7", "Am7", "Gmaj"], 90, 76, 22)
    encode_mp3(sig, OUT / "02-falling-leaves.mp3")

    sig = build_track(66, ["Dmaj7", "Bm7", "Gmaj7", "A6", "Dmaj7", "Gmaj7"], 100, 74, 33, arp=False)
    encode_mp3(sig, OUT / "03-last-warm-light.mp3")

    build_ambience()
