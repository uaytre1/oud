# "Ring 2": the open strings answer every note (owner, 2026-11-30, choosing between three renders of the same notes:
# "ring 2 sounds much smoother ... two sounds best"; the levelling of ring 3 added "static noise behind it, slight but
# annoying", so no levelling and no room). The recipe of the sample he chose (the gate's mk13.py), shared by
# render_import2.py (its default) and js/plucks.js (the same numbers, as one ConvolverNode):
#  - one feedback comb per open course of a standard oud (midi 36 41 45 50 55 60, plus the song's tuning offset), fed by
#    the dry mix: delay = one period in whole samples; a two-tap loop filter (0.65 on the delay, 0.35 on the delay plus one
#    sample) so the highs die faster; feedback gain for a 60 dB fall in 1.6 s;
#  - only what the combs add (output minus input), band-passed 90-3500 Hz (2nd-order Butterworth high-pass at 90 Hz, then
#    2nd-order low-pass at 3500 Hz: written out below so the browser runs exactly the same coefficients);
#  - added 14 dB under the dry sound, then the whole brought back to the dry loudness.
# The sample set the 14 dB from each render's own RMS. The browser cannot know a song's RMS before it plays, so both use a
# fixed level (WET, MAKEUP) measured on the site's songs and made songs (oud-sound.md, "Ring 2", gives the spread).
import numpy as np
from scipy import signal

RATE = 24000    # the combs run at the bank's rate, as in the sample he chose (js/plucks.js computes them at 24 kHz too)

OPEN = (36, 41, 45, 50, 55, 60)
T60 = 1.6
TAPS = (0.65, 0.35)
# Measured on 46 note sets (every site song version and the three made songs, 2026-11-30): the combs' band-passed output
# is 20.1 x the dry RMS (median; 12.2-26.1, they resonate), so at this fixed level the open strings sit 14.0 dB under the
# dry sound (median; middle half 14.3-13.4, all 18.4-11.8 dB); dry RMS / ring-2 RMS is 0.92 (median; 0.87-0.97).
WET = 10 ** (-14 / 20) / 20.1
MAKEUP = 0.92


def tuning(midis):
    """The song's tuning offset in half steps: the median distance of its notes from the quarter-tone grid (0 for the
    app's own keys)."""
    m = np.asarray(midis, float) * 2
    return float(np.median((m - np.round(m)) / 2)) if len(m) else 0.0


def biquads(rate):
    """2nd-order Butterworth high-pass 90 Hz and low-pass 3500 Hz (bilinear, pre-warped), as (b, a) pairs."""
    out = []
    for fc, high in ((90.0, True), (3500.0, False)):
        k = np.tan(np.pi * fc / rate); n = 1 / (1 + np.sqrt(2) * k + k * k)
        b = [n, -2 * n, n] if high else [k * k * n, 2 * k * k * n, k * k * n]
        out.append((b, [1.0, 2 * (k * k - 1) * n, (1 - np.sqrt(2) * k + k * k) * n]))
    return out


def comb(f, rate):
    """Delay in whole samples and the two loop coefficients for an open string at f Hz."""
    D = int(round(rate / f)); g = 10 ** (-3 * D / (rate * T60))
    return D, g * TAPS[0], g * TAPS[1]


def strings(x, rate, off=0.0):
    """What the six open strings add to the dry mix x (at RATE), band-passed, before WET."""
    assert rate == RATE, 'ring.py runs at the bank rate (24 kHz): a whole-sample period is another string at another rate'
    y = np.zeros_like(x)
    for m in OPEN:
        D, c0, c1 = comb(440 * 2 ** ((m + off - 69) / 12), rate)
        den = np.zeros(D + 2); den[0] = 1; den[D] = -c0; den[D + 1] = -c1
        y += signal.lfilter([1.0], den, x) - x
    for b, a in biquads(rate): y = signal.lfilter(b, a, y)
    return y


def ring(x, rate, off=0.0):
    return (x + WET * strings(x, rate, off)) * MAKEUP
