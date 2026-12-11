# REVOICE (2026-12-12, the sound critique of 2026-12-11, F1 / F3 / F5: "make the samples sound like the player's recording,
# then let the existing rules work"; the owner on the critic's prototype, joins without holes + re-voiced plucks: "B is
# better but still not like the player"). Builds the site's pluck bank (media/plucks/plucks-s1..s4.m4a + plucks.json) from
# the private strict bank, OFFLINE, so the phone pays nothing for it. Per take, in this order:
#  1. EQ: one minimum-phase filter (no pre-echo before the pick) that moves partials 1-6 toward the real players' balance,
#     measured on the three approved real charts (Player 1, Player 4, the Ahib solo; tools/lab/oud/sound_exam.py, 30-130 ms
#     after each attack): partials 2..6 against 1 = -5.4, -11.9, -12.9, -15.9, -22.4 dB (all notes), blended half and half
#     with the position's own median where the players played it 8+ times. The fundamental is raised by half of what partials
#     2 and 3 lack (at most +9 dB; this is the low end of the s4 takes, F2), each other partial moved at most -12 / +6 dB, the
#     band above partial 6 by half the mean of partials 4-6 (within -3 / +1.5 dB), nothing under half the fundamental.
#  2. Start: every take starts 1.5 ms before its attack (22% of its peak within 45 ms, the rule js/plucks.js used for V3 PAT),
#     with a 0.5 ms fade-in, so no note carries 7-11 ms of lead-in (F3). How much was cut is kept as "cut" (seconds of take):
#     js/plucks.js adds it back where it skips into a take (TREM_SOFT re-strokes), so those sound exactly as before.
#  3. Fade: each take's level 200-260 ms after its attack, against its peak, moved toward the bank's median (at most -4 /
#     +3 dB, reached by 250 ms, then held: the tail keeps its own shape, so the ringing rule holds) (F5).
#  4. Level: the take's loudness (150-5000 Hz RMS over its first 0.5 s) as before the EQ: the levelling and the softer up
#     strokes of the strict bank stay.
# The made takes (string 5 فا, MADE_PLUCKS) are taken from the current site bank (they have no WAV) and get the same steps.
# usage: python revoice_bank.py <strict bank dir> <site plucks dir (read)> <out dir> [--plain]   (--plain: steps 2 and 4
# only, for A/B)  After a rebuild: python3 tools/sw_media_revs.py
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pluck_start import trim
FF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'Support', 'Tools', 'ffmpeg')
if not os.path.exists(FF): FF = os.environ.get('FFMPEG', 'ffmpeg')   # a copy outside the team folder: ffmpeg on PATH
ALL = [-5.4, -11.9, -12.9, -15.9, -22.4]
POS = {50: [1.3, -1.7, -17.5, -17.8, -17.5], 51: [-4.6, -7.1, -16.1, -24.4, -24.1], 53: [-13.2, -17.5, -15.5, -27.6, -26.8],
       55: [-7.5, -21.7, -15.1, -14.8, -19.1], 57: [-6.5, -15.3, -12.9, -15.3, -24.2], 58: [0.2, -4.6, -12.7, -10.5, -21.1],
       60: [0.1, -14.3, -11.0, -22.9, -22.5], 62: [-8.8, -5.5, -11.1, -10.3, -13.1]}
NFFT, TAPS = 16384, 2048
G1_PART = float(os.environ.get('G1_PART', 0.5))
# BODY: the real recordings carry a low bed the phone-recorded takes lack (long-term 110-150 Hz against 150-800 Hz: players
# +1.6 to +4.9 dB on Player 1 and Player 4; the app -0.3 to -8.3 after the EQ). Under each take's fundamental (80-170 Hz, never
# above 0.8 x f0) the take's own low band is raised BODY_DB at the pick and falls back with BODY_TAU: the bowl answering the
# stroke, not a lift of the tail's noise.
BODY_DB, BODY_LO, BODY_HI, BODY_TAU = float(os.environ.get('BODY_DB', 10)), 80, 170, float(os.environ.get('BODY_TAU', 0.3))


def partials(x, rate, a, midi, w=(0.03, 0.33)):
    seg = x[a + int(w[0] * rate):a + int(w[1] * rate)]
    S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 65536)); f = np.fft.rfftfreq(65536, 1 / rate); f0 = 440 * 2 ** ((midi - 69) / 12)
    L = [20 * np.log10(S[(f > k * f0 * 2 ** (-40 / 1200)) & (f < k * f0 * 2 ** (40 / 1200))].max() + 1e-9) for k in range(1, 7)]
    return np.array(L) - L[0]


def attack(x, rate):
    n = min(len(x), int(0.045 * rate)); pk = np.abs(x[:n]).max(); return int(np.argmax(np.abs(x[:n]) >= 0.22 * pk))


def minphase(gdb, rate):
    """a minimum-phase FIR whose magnitude is gdb (dB on the rfft grid of NFFT)"""
    logm = np.log(10 ** (np.concatenate([gdb, gdb[-2:0:-1]]) / 20)); c = np.fft.ifft(logm).real
    w = np.zeros(NFFT); w[0] = 1; w[1:NFFT // 2] = 2; w[NFFT // 2] = 1
    h = np.fft.ifft(np.exp(np.fft.fft(c * w))).real[:TAPS]
    h[-256:] *= np.hanning(512)[256:]; return h


def eq_curve(meas, midi, rate):
    pos = POS.get(int(midi)); tgt = np.array(ALL) if pos is None else 0.5 * np.array(ALL) + 0.5 * np.array(pos)
    d = tgt - meas[1:]; g1 = float(np.clip(-(d[0] + d[1]) / 2 * G1_PART, 0, 9))   # G1_PART of what partials 2 and 3 lack (their mean)
    g = [g1] + [float(np.clip(dk + g1, -12, 6)) for dk in d]
    ghi = float(np.clip(np.mean(g[3:6]) / 2, -3, 1.5)); f0 = 440 * 2 ** ((midi - 69) / 12)
    pts_f = [f0 * 0.5, f0] + [k * f0 for k in range(2, 7)] + [7.5 * f0]; pts_g = [0.0] + g + [ghi]
    f = np.fft.rfftfreq(NFFT, 1 / rate); lf = np.log(np.maximum(f, 1))
    gdb = np.interp(lf, np.log(pts_f), pts_g, left=0.0, right=ghi); return gdb, g, ghi


def bandrms(x, rate, a, secs=0.5):
    y = signal.sosfilt(signal.butter(4, [150, 5000], btype='band', fs=rate, output='sos'), x)
    return np.sqrt(np.mean(y[a:a + int(secs * rate)] ** 2))


def envdb(x, rate):
    y = signal.sosfilt(signal.butter(4, [150, 5000], btype='band', fs=rate, output='sos'), x); h = int(0.005 * rate)
    p = np.convolve(y ** 2, np.ones(2 * h) / (2 * h), 'same'); return 10 * np.log10(p + 1e-14), h


def main():
    strict, site, out = sys.argv[1:4]; plain = '--plain' in sys.argv
    x, rate = sf.read(strict + '/plucks.wav', dtype='float64'); meta = json.load(open(strict + '/plucks.json'))['samples']
    smeta = json.load(open(site + '/plucks.json')); assert smeta['rate'] == rate
    takes = []
    for s in meta: takes.append((dict(s), trim(x[s['offset']:s['offset'] + s['frames']], rate)))
    dec = {}
    for s in smeta['samples']:
        if not s.get('made'): continue
        f = s['file']
        if f not in dec: dec[f] = np.frombuffer(subprocess.run([FF, '-v', 'quiet', '-i', site + '/' + f, '-ac', '1', '-ar', str(rate), '-f', 'f64le', '-'], capture_output=True).stdout, np.float64)
        takes.append((dict(s), dec[f][s['offset']:s['offset'] + s['frames']].copy()))
    # 1 EQ, 2 start
    done = []
    for s, c in takes:
        a0 = attack(c, rate); level0 = bandrms(c, rate, a0); meas = partials(c, rate, a0, s['pitch'])
        if not plain:
            gdb, g, ghi = eq_curve(meas, s['pitch'], rate); c = signal.fftconvolve(c, minphase(gdb, rate))[:len(c)]
            s['eq'] = [round(v, 1) for v in g] + [round(ghi, 1)]
        if not plain and BODY_DB > 0:   # 1b the bowl: a time-gated resonance under the fundamental (see BODY_DB)
            f0 = 440 * 2 ** ((s['pitch'] - 69) / 12); hi = min(BODY_HI, 0.8 * f0)
            if hi > BODY_LO * 1.3:
                lowp = signal.sosfiltfilt(signal.butter(4, [BODY_LO, hi], btype='band', fs=rate, output='sos'), c); a1 = attack(c, rate)   # zero phase: in phase with the take, never cancelling its fundamental
                t = (np.arange(len(c)) - a1) / rate; env = np.where(t < 0, 0, np.exp(-np.maximum(t, 0) / BODY_TAU))
                c = c + (10 ** (BODY_DB / 20) - 1) * lowp * env
        a = attack(c, rate); cut = max(0, a - int(round(0.0015 * rate)))
        c = c[cut:].copy(); k = int(round(0.0005 * rate)); c[:k] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k)
        s['cut'] = round(cut / rate, 5); s['_level0'] = level0; s['_meas'] = meas; done.append((s, c))
    # 3 fade
    D = []
    for s, c in done:
        E, h = envdb(c, rate); a = attack(c, rate); pk = E[a:a + int(0.06 * rate)].max(); D.append(np.mean(E[a + int(0.2 * rate):a + int(0.26 * rate)]) - pk)
    Dm = float(np.median(D)); print(f'fade at 200-260 ms: median {Dm:.1f} dB, spread {min(D):.1f}..{max(D):.1f}')
    files, samples = {}, []
    for (s, c), dd in zip(done, D):
        a = attack(c, rate)
        if not plain:
            delta = float(np.clip(Dm - dd, -4, 3)); t = (np.arange(len(c)) - a) / rate; u = np.clip((t - 0.03) / 0.22, 0, 1)
            c = c * 10 ** (delta * (3 * u ** 2 - 2 * u ** 3) / 20); s['fade'] = round(delta, 1)
        c = c * s['_level0'] / bandrms(c, rate, a)                      # 4 level
        if np.abs(c).max() > 0.98: print('  peak', s['source'], np.abs(c).max()); c *= 0.98 / np.abs(c).max()
        f = 'plucks-s%d.wav' % (1 if s.get('made') else s['course']); parts = files.setdefault(f, []); off = sum(len(p) for p in parts); parts.append(c)
        q = {k: s[k] for k in ('source', 'pitch', 'course', 'stroke')} | {'file': f.replace('.wav', '.m4a'), 'offset': off, 'frames': len(c), 'cut': s['cut']}
        if s.get('made'): q['made'] = True
        if not plain: q['eq'] = s['eq']; q['fade'] = s['fade']
        samples.append(q)
    os.makedirs(out, exist_ok=True)
    for f, parts in sorted(files.items()):
        sf.write(out + '/' + f, np.concatenate(parts), rate, subtype='PCM_16')
        subprocess.run([FF, '-v', 'error', '-y', '-i', out + '/' + f, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out + '/' + f.replace('.wav', '.m4a')], check=True)
        os.remove(out + '/' + f)
    json.dump({'rate': rate, 'samples': samples}, open(out + '/plucks.json', 'w'), separators=(',', ':'))
    print(len(samples), 'plucks;', 'cut (ms) median', round(1000 * float(np.median([q['cut'] for q in samples])), 1), 'max', round(1000 * max(q['cut'] for q in samples), 1))


if __name__ == '__main__':
    main()
