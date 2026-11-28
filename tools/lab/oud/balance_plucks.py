"""Select and balance dedicated oud plucks for the listening renders.

Usage: python balance_plucks.py RECORD_MY_OUD_ZIP GRADES_JSON PRIVATE_OUTPUT
The bank and raw source recordings stay in private storage.
"""
import argparse
import io
import json
import zipfile
from collections import defaultdict
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from scipy import signal

RATE = 24000
BALANCE_SECONDS = .5
MAX_PITCH_CENTS = 10
MIN_HARMONIC_RATIO = 12
MIN_RAW_HARMONIC_RATIO = 9.5
FREQ = librosa.fft_frequencies(sr=RATE, n_fft=2048)
RUMBLE = signal.butter(2, 60, 'highpass', fs=RATE, output='sos')
EAR_WEIGHT = signal.butter(1, 180, 'highpass', fs=RATE, output='sos')


def rms(x):
    return float(np.sqrt(np.mean(np.square(x))))


def db_ratio(a, b):
    return float(10 * np.log10(max(a, 1e-15) / max(b, 1e-15)))


def spectral_measure(x, fundamental):
    segment = x[round(.15 * RATE):round(.75 * RATE)]
    spectrum = abs(np.fft.rfft(segment * np.hanning(len(segment)))) ** 2
    frequencies = np.fft.rfftfreq(len(segment), 1 / RATE)
    partial = np.maximum(1, np.round(frequencies / fundamental)) * fundamental
    pitched = abs(frequencies - partial) < np.maximum(15, partial * .022)
    band = (frequencies > 80) & (frequencies < 6200)
    air = (frequencies >= 2450) & band & ~pitched
    return (db_ratio(spectrum[band & pitched].sum(), spectrum[band & ~pitched].sum()),
            db_ratio(spectrum[air].sum(), spectrum[band & pitched].sum()))


def quiet_decay(x, fundamental):
    """Reduce only energy between partials after the first pick click."""
    hop = 192
    spec = librosa.stft(x, n_fft=2048, hop_length=hop)
    partial = np.maximum(1, np.round(FREQ / fundamental)) * fundamental
    distance = (abs(FREQ - partial) - np.maximum(23, partial * .025)) / 27
    outside = np.clip(distance, 0, 1)
    high = np.interp(FREQ, [0, 600, 2300, 8400], [.10, .18, .57, .66])
    age = np.arange(spec.shape[1]) * hop / RATE
    ramp = np.clip((age - .065) / .12, 0, 1)
    spec *= 1 - (outside * high)[:, None] * ramp
    clean = librosa.istft(spec, hop_length=hop, length=len(x))
    # Crossfade from the unprocessed attack. Keep the rest of the recorded decay.
    blend = np.clip((np.arange(len(x)) / RATE - .055) / .06, 0, 1)
    return x + (clean - x) * blend


def inspect_take(bundle, take, grade):
    target = take['targetMidi']
    raw, rate = sf.read(io.BytesIO(bundle.read(take['file'])), always_2d=True)
    raw = raw.mean(axis=1)
    env = np.sqrt(np.maximum(0, signal.convolve(raw ** 2, np.ones(32) / 32, mode='same')))
    start = int(np.argmax(env > .1 * env.max()))
    a = max(0, start - rate // 200)
    start = a + int(np.argmax(np.diff(env[a:start + int(.12 * rate)])))
    speed = 2 ** ((target - grade['midi']) / 12)
    x = librosa.resample(raw[start:], orig_sr=rate, target_sr=RATE / speed)
    x = signal.sosfilt(RUMBLE, x)
    if len(x) < 1.5 * RATE:
        return None
    f0, voiced, _ = librosa.pyin(x[:RATE], sr=RATE, fmin=58, fmax=750, frame_length=2048, hop_length=240)
    window = (np.arange(len(f0)) * .01 >= .08) & (np.arange(len(f0)) * .01 <= .55)
    cents = 100 * (librosa.hz_to_midi(f0) - target)
    ok = voiced & (abs(cents) <= 16) & window
    if ok.sum() < .91 * window.sum() or abs(np.median(cents[ok])) > MAX_PITCH_CENTS:
        return None
    measured = float(np.median(cents[ok]))
    fundamental = librosa.midi_to_hz(target + measured / 100)
    before, air_before = spectral_measure(x, fundamental)
    if before < MIN_RAW_HARMONIC_RATIO:
        return None
    clean = quiet_decay(x, fundamental)
    after, air_after = spectral_measure(clean, fundamental)
    tail = db_ratio(rms(clean[-round(.06 * RATE):]) ** 2, rms(clean[:round(.5 * RATE)]) ** 2)
    if after < MIN_HARMONIC_RATIO:
        return None
    clean[:36] *= np.linspace(0, 1, 36)
    # The recorder can stop with the note still ringing. Only fade the last part
    # of that capture. Its full preceding decay and all other courses stay intact.
    fade = round((.18 if tail > -28 else .035) * RATE)
    clean[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    loudness = rms(signal.sosfilt(EAR_WEIGHT, clean)[:round(BALANCE_SECONDS * RATE)])
    metrics = {
        'source': take['file'], 'pitch': target, 'course': take['string'], 'stroke': take['stroke'],
        'pitch_error_cents': round(measured, 2), 'harmonics_before_db': round(before, 2),
        'harmonics_after_db': round(after, 2), 'air_before_db': round(air_before, 2),
        'air_after_db': round(air_after, 2), 'tail_relative_db': round(tail, 2),
    }
    return clean, loudness, metrics


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['archive', 'grades', 'output']:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    grades = {Path(row['file']).name: row for row in json.loads(args.grades.read_text())
              if row['keep'] and not row['pos'].startswith('memo') and row['hnr_db'] >= 9.5
              and row['bump_db'] < 7 and row['wobble_c'] <= 10}
    pools = defaultdict(list)
    with zipfile.ZipFile(args.archive) as bundle:
        manifest = json.loads(bundle.read('manifest.json'))
        eligible = [take for take in manifest['takes'] if take['kind'] == 'note' and take['file'] in grades
                    and take['string'] <= 4]
        for take in eligible:
            result = inspect_take(bundle, take, grades[take['file']])
            if result:
                pools[take['targetMidi'], take['string'], take['stroke']].append(result)
    selected = []
    for pool in pools.values():
        selected.extend(sorted(pool, key=lambda clip: (clip[2]['air_after_db'], -clip[2]['harmonics_after_db']))[:2])
    if not selected:
        raise SystemExit('No plucks met the tighter requirements')
    target = min(.085, min(.80 * level / np.max(abs(clip)) for clip, level, _ in selected))
    offset, bank, audit = 0, [], []
    for clip, level, row in selected:
        clip *= target / level
        audit.append(dict(row, offset=offset, frames=len(clip), weighted_rms=round(target, 6)))
        bank.append(clip)
        offset += len(clip)
    sf.write(args.output / 'plucks.wav', np.concatenate(bank), RATE, subtype='PCM_16')
    (args.output / 'plucks.json').write_text(json.dumps({'rate': RATE, 'samples': audit}, indent=2) + '\n')
    print(f"{len(selected)} kept from {len(eligible)} eligible plucks; {len(pools)} pitch/course/stroke combinations")
    for row in audit:
        if row['pitch'] in (50, 53, 55, 57, 58, 60):
            print(row['pitch'], row['course'], row['stroke'], row['harmonics_after_db'], row['air_after_db'], row['source'])


if __name__ == '__main__':
    main()
