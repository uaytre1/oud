# Compare the browser pluck render (plucks_match.cjs: <dir>/browser.wav + <dir>/notes.json) with
# tools/lab/oud/render_import2.py on the same notes and the same bank (no --dyn). Both are brought to the same overall
# level (Python levels its peak to 0.88, the browser plays at GAIN), then compared in 50 ms windows: the level difference
# in dB where the sound is within 40 dB of its loudest window, and the correlation of the waveforms in each window.
# usage: plucks_match.py <dir> <bank dir: plucks.wav + plucks.json>   (ring 2 or dry, as the browser render was made)
# With ring 2 the browser runs at its own rate (48 kHz) and Python at the bank's (24 kHz): a comb's delay is one period in
# whole samples at each rate, so the open strings sit a few cents apart and the match cannot be as close as dry.
import sys, json, subprocess, os, numpy as np, soundfile as sf, librosa
d, bank = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__))
dry = ['--dry'] if json.load(open(d + '/notes.json')).get('mode') == 'dry' else []
subprocess.run([sys.executable, here + '/render_import2.py', bank, d + '/notes.json', bank + '/plucks.wav', d + '/python.wav'] + dry, check=True)
py, rate = sf.read(d + '/python.wav'); br, bsr = sf.read(d + '/browser.wav')
br = librosa.resample(br, orig_sr=bsr, target_sr=rate) if bsr != rate else br
n = min(len(py), len(br)); py, br = py[:n], br[:n]
lag = int(np.argmax(np.correlate(br[:rate * 2], py[:rate * 2], 'full'))) - (rate * 2 - 1)   # should be 0 (both start at 0.1 s)
br = br * np.sqrt(np.mean(py ** 2) / np.mean(br ** 2))
w = int(.05 * rate); k = n // w
rms = lambda x: np.sqrt(np.mean(x[:k * w].reshape(k, w) ** 2, axis=1)) + 1e-12
lp, lb = 20 * np.log10(rms(py)), 20 * np.log10(rms(br)); on = lp > lp.max() - 40
diff = np.abs(lp - lb)[on]
P, B = py[:k * w].reshape(k, w)[on], br[:k * w].reshape(k, w)[on]
corr = np.sum(P * B, 1) / np.sqrt(np.sum(P * P, 1) * np.sum(B * B, 1))
print('lag %d samples; %d windows of 50 ms' % (lag, on.sum()))
print('level difference per 50 ms: median %.2f dB, 95th percentile %.2f dB, worst %.2f dB at %.2f s' % (np.median(diff), np.percentile(diff, 95), diff.max(), np.flatnonzero(on)[diff.argmax()] * .05))
print('waveform correlation per 50 ms: median %.3f, 5th percentile %.3f, worst %.3f; whole clip %.3f' % (np.median(corr), np.percentile(corr, 5), corr.min(), np.sum(py * br) / np.sqrt(np.sum(py * py) * np.sum(br * br))))
