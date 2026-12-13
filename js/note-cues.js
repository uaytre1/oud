// Offline spoken solfège generated with CMU Flite and its SLT voice.
const CUES = {
  "Do": [0.0, 0.401],
  "Do (low)": [0.446, 0.62994],
  "Fa": [1.12094, 0.32588],
  "Fa (low)": [1.49181, 0.57412],
  "Fa♯": [2.11094, 0.79481],
  "La": [2.95075, 0.4725],
  "La (low)": [3.46825, 0.64906],
  "La half-flat": [4.16231, 0.94681],
  "La♭": [5.15412, 0.689],
  "Mi": [5.88812, 0.37238],
  "Mi half-flat": [6.3055, 0.87362],
  "Mi half-flat (high)": [7.22412, 1.09488],
  "Mi♭": [8.364, 0.60938],
  "Mi♭ (high)": [9.01838, 0.88206],
  "Re": [9.94544, 0.48137],
  "Re (high)": [10.47181, 0.67569],
  "Si": [11.1925, 0.34006],
  "Si (low)": [11.57756, 0.52731],
  "Si half-flat": [12.14987, 0.93963],
  "Si♭": [13.1345, 0.68637],
  "Si♭ (low)": [13.86588, 0.91787],
  "Sol": [14.82875, 0.70625],
  "Sol (low)": [15.58, 0.87894],
  "Sol♭": [16.50394, 0.84681],
};

let bank;
export function loadNoteCues(context) {
  if (bank) return bank;
  const cancel = new AbortController();
  const timeout = setTimeout(() => cancel.abort(), 2000);
  // SAY_AAC (review T1, 2026-12-13): AAC m4a, 107 KB (was a 544 KB 16-bit WAV); the cue times above are unchanged (the
  // decoder trims the AAC start, checked by tools/lab/ui-tests/tech-say-cues.cjs: lag 0 ms, every cue correlation >= 0.999)
  bank = fetch(new URL('../media/say-notes.m4a', import.meta.url), { signal: cancel.signal })
    .then(response => {
      if (!response.ok) throw new Error('Cannot load spoken notes');
      return response.arrayBuffer();
    })
    .then(data => context.decodeAudioData(data))
    .catch(error => { bank = null; throw error; })
    .finally(() => clearTimeout(timeout));
  return bank;
}

export const noteCue = name => CUES[name?.replace(/ \(string \d+\)/, '')];
