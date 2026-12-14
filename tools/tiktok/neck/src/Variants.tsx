// The owner's three layouts (2026-12-14): A2 simplified cards, B2 fingerboard first, C2 a calm note highway.
// Shared: the song header, the same notes and timing (frame_on), the app's warm espresso and pale gold.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AD, BRASS_HI, courseY, CREAM, FINGER_LABEL, MUTED, NUT_X, PEARL, PEARL1, PEARL2, SAFE_L, SAFE_W } from './geometry';
import { pressX } from './Strings';
import { currentIndex, Note, onsetFrame } from './timeline';

const ease = Easing.out(Easing.cubic);
const nameParts = (ar: string) => { const m = ar.match(/^(.*?)(½?[♭♯♮])$/); return m ? [m[1], m[2]] : [ar, '']; };
const Name: React.FC<{ ar: string; k?: number; top?: string; lift?: number }> = ({ ar, k = 0.34, top = '0.1em', lift = 0.06 }) => {
  const [base, sign] = nameParts(ar);
  return (
    <bdi dir="ltr" style={{ position: 'relative', display: 'inline-block', translate: `0px ${/ي$/.test(base) ? -lift : 0}em` }}>
      {base}
      {sign && <span style={{ position: 'absolute', left: '96%', top, fontSize: `${k}em`, lineHeight: 1, whiteSpace: 'nowrap', letterSpacing: '-0.04em' }}>{sign}</span>}
    </bdi>
  );
};
const useNow = (notes: Note[]) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ci = Math.max(0, currentIndex(notes, frame, fps));
  return { frame, fps, t: frame / fps, ci, cur: notes[ci], age: Math.max(0, (frame - onsetFrame(notes[ci], fps)) / fps) };
};
// a hairline between two parts of a line (a dot beside an Arabic digit can read as ٠)
const Bar = () => <span style={{ display: 'inline-block', width: 2, height: '0.8em', background: 'rgba(243,210,139,.35)', margin: '0 18px', verticalAlign: '-0.08em' }} />;

// ---- B2: above the neck, one compact block: the big note, then its string and finger in one line ----
export const CompactNow: React.FC<{ notes: Note[]; top: number; size: number }> = ({ notes, top, size }) => {
  const { cur, age } = useNow(notes);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ font: `700 ${size}px/1.3 Amiri`, color: PEARL, textShadow: `0 0 54px rgba(242,178,76,${(glow * 0.6).toFixed(3)}), 0 0 14px rgba(247,231,198,${(glow * 0.6).toFixed(3)})` }}>
        <Name ar={cur.name_ar} k={0.3} top="30%" lift={0.22} />
        {cur.octave && <span style={{ font: '700 40px "Noto Naskh Arabic"', color: PEARL2, marginInlineStart: 18, verticalAlign: '0.9em' }}>{cur.octave}</span>}
      </div>
      <div style={{ font: '700 44px/1.2 "Noto Naskh Arabic"', color: CREAM, marginTop: 6 }}>
        <span style={{ color: PEARL2 }}>الوتر {AD(cur.string)}</span><Bar />{FINGER_LABEL[cur.finger]}
      </div>
    </div>
  );
};

// ---- B2: the next two places, faint on the neck itself (a ring with its order number), so the eyes stay on the neck ----
export const GhostDots: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { ci, frame, fps } = useNow(notes);
  const before = frame < onsetFrame(notes[0], fps);
  // the next two DIFFERENT places to press (a repeat of the lit place is already shown by the lit dot)
  const placeOf = (n: Note) => `${n.string}:${n.finger ? pressX(n).toFixed(0) : 'open'}`;
  const seen = new Set(before ? [] : [placeOf(notes[ci])]), next: Note[] = [];
  for (let k = before ? 0 : ci + 1; k < notes.length && next.length < 2; k++) if (!seen.has(placeOf(notes[k]))) { seen.add(placeOf(notes[k])); next.push(notes[k]); }
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      {next.map((n, j) => {
        const x = n.finger ? pressX(n) : NUT_X + 22, y = courseY(n.string, x);
        const op = j === 0 ? 0.75 : 0.45;
        return (
          <g key={n.i} opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle r={23} fill="rgba(21,12,6,.65)" stroke={PEARL2} strokeWidth={3} strokeDasharray={j === 0 ? undefined : '5 4'} />
            <text y={10} textAnchor="middle" fill={PEARL2} style={{ font: '700 28px "Noto Naskh Arabic"' }}>{AD(j + 1)}</text>
          </g>
        );
      })}
    </svg>
  );
};

// ---- B2: under the neck, a slim strip of the next notes (no boxes): the name and its risha arrow, gliding one step a beat ----
export const MiniStrip: React.FC<{ notes: Note[]; y: number }> = ({ notes, y }) => {
  const { t, ci } = useNow(notes);
  const STEP = 170, RIGHT = SAFE_L + SAFE_W - 70;
  let pos = 0;
  for (let k = 1; k < notes.length; k++) {
    if (t < notes[k].t_on) break;
    const D = Math.min(0.28, 0.9 * ((k + 1 < notes.length ? notes[k + 1].t_on : notes[k].t_on + 1) - notes[k].t_on));
    pos = k - 1 + ease(Math.min(1, (t - notes[k].t_on) / D));
  }
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: y, height: 120, overflow: 'hidden',
      WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 140px, #000 100%)' }}>
      {notes.map((n, k) => {
        const cx = RIGHT - SAFE_L - (k - pos) * STEP;
        if (cx < -100 || cx > SAFE_W + 100) return null;
        const playing = k === ci;
        const gone = Math.min(1, Math.max(0, (cx - (RIGHT - SAFE_L)) / 60));
        return (
          <div key={n.i} style={{ position: 'absolute', left: cx - 75, width: 150, top: 0, textAlign: 'center', direction: 'rtl', opacity: playing ? 1 : (1 - gone) * (k === ci + 1 ? 0.95 : 0.6) }}>
            <div style={{ font: '700 54px/1.2 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM, textShadow: playing ? '0 0 18px rgba(242,178,76,.55)' : 'none' }}><Name ar={n.name_ar} k={0.34} /></div>
            <div style={{ font: '700 34px/1 Archivo', color: playing ? BRASS_HI : MUTED }}>{n.risha === 'down' ? '↓' : '↑'}</div>
            {playing && <div style={{ margin: '8px auto 0', width: 46, height: 4, borderRadius: 2, background: BRASS_HI }} />}
          </div>
        );
      })}
    </div>
  );
};

// ---- C2: the note highway: six string lanes; each note a pill on its own string, gliding at an even speed to the gold line ----
const LANES_TOP = 820, LANE_GAP = 96, HW_L = 150, HW_R = 930, LINE_X = 780, SPEED = 1000, PILL_W = 150, PILL_H = 76;
const laneY = (s: number) => LANES_TOP + (6 - s) * LANE_GAP; // string 6 on top, string 1 (the thinnest) at the bottom, as on the neck
export const Highway: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { t, ci, cur, age, frame, fps } = useNow(notes);
  const before = frame < onsetFrame(notes[0], fps);
  const W = { 1: 1.6, 2: 1.8, 3: 2.1, 4: 3.0, 5: 3.4, 6: 3.9 } as Record<number, number>;
  const hit = before ? 0 : interpolate(age, [0, 0.25], [1, 0], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="hwfade" x1="0" x2="1">
            <stop offset={(HW_L / 1080).toFixed(3)} stopColor="#000" /><stop offset={((HW_L + 110) / 1080).toFixed(3)} stopColor="#fff" />
            <stop offset={((HW_R - 30) / 1080).toFixed(3)} stopColor="#fff" /><stop offset={(HW_R / 1080).toFixed(3)} stopColor="#000" />
          </linearGradient>
          <mask id="hwmask" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><rect width="1080" height="1920" fill="url(#hwfade)" /></mask>
        </defs>
        <rect x={HW_L - 8} y={laneY(6) - 50} width={HW_R - HW_L + 8} height={LANE_GAP * 5 + 100} rx={28} fill="#0d0805" opacity={0.75} />
        {[1, 2, 3, 4, 5, 6].map((s) => {
          const on = !before && s === cur.string;
          return (
            <g key={s}>
              <line x1={HW_L + 70} x2={HW_R} y1={laneY(s)} y2={laneY(s)} stroke={on ? PEARL1 : '#e6dccb'} strokeOpacity={on ? 0.9 : 0.32} strokeWidth={W[s] + (on ? 0.8 : 0)} mask="url(#hwmask)"
                style={on ? { filter: 'drop-shadow(0 0 5px rgba(242,178,76,.55))' } : undefined} />
              <text x={HW_L + 34} y={laneY(s) + 13} textAnchor="middle" fill={on ? BRASS_HI : '#b9a98f'} style={{ font: `${on ? 800 : 700} 38px "Noto Naskh Arabic"` }}>{AD(s)}</text>
            </g>
          );
        })}
        <line x1={HW_L + 62} x2={HW_L + 62} y1={laneY(6) - 34} y2={laneY(1) + 34} stroke="#e6dccb" strokeOpacity={0.55} strokeWidth={4} />
        <line x1={LINE_X} x2={LINE_X} y1={laneY(6) - 40} y2={laneY(1) + 40} stroke={BRASS_HI} strokeWidth={4} style={{ filter: 'drop-shadow(0 0 10px rgba(242,178,76,.7))' }} />
        {!before && <circle cx={LINE_X} cy={laneY(cur.string)} r={40 + 10 * (1 - hit)} fill="none" stroke={BRASS_HI} strokeWidth={2} opacity={0.35 * hit} />}
      </svg>
      <div style={{ position: 'absolute', left: HW_L + 70, width: HW_R - HW_L - 70, top: 0, height: 1920, overflow: 'hidden',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 110px, #000 calc(100% - 20px), transparent 100%)' }}>
        {notes.map((n, k) => {
          const x = LINE_X - (n.t_on - t) * SPEED; // the pill's centre is on the gold line at its onset
          if (x < HW_L - PILL_W || x > HW_R + PILL_W) return null;
          const playing = k === ci && !before;
          const passed = t > n.t_on && !playing;
          return (
            <div key={n.i} style={{ position: 'absolute', left: x - PILL_W / 2 - (HW_L + 70), top: laneY(n.string) - PILL_H / 2, width: PILL_W, height: PILL_H, borderRadius: PILL_H / 2,
              boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, direction: 'rtl',
              background: playing ? '#2a1a0c' : '#1d1109', boxShadow: playing ? `inset 0 0 0 3px ${BRASS_HI}, 0 0 22px -4px rgba(242,178,76,.6)` : 'inset 0 0 0 2px rgba(243,210,139,.28)',
              opacity: passed ? 0.25 : n.grace ? 0.75 : 1 }}>
              <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM }}><Name ar={n.name_ar} k={0.36} lift={0.08} /></span>
              <span style={{ width: 38, height: 38, borderRadius: 19, display: 'grid', placeItems: 'center', font: '700 26px/1 "Noto Naskh Arabic"',
                background: n.finger ? (playing ? PEARL1 : 'rgba(246,239,228,.82)') : 'transparent', color: n.finger ? '#150C06' : CREAM, boxShadow: n.finger ? 'none' : `inset 0 0 0 2px ${MUTED}` }}>{n.finger ? AD(n.finger) : '٠'}</span>
              <span style={{ font: '700 28px/1 Archivo', color: playing ? BRASS_HI : MUTED }}>{n.risha === 'down' ? '↓' : '↑'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---- C2: above the highway: the current note in one line ----
export const NowLine: React.FC<{ notes: Note[]; top: number }> = ({ notes, top }) => {
  const { cur, age } = useNow(notes);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ font: '700 150px/1.3 Amiri', color: PEARL, textShadow: `0 0 50px rgba(242,178,76,${(glow * 0.6).toFixed(3)})` }}><Name ar={cur.name_ar} k={0.3} top="30%" lift={0.22} /></div>
      <div style={{ font: '700 42px/1.2 "Noto Naskh Arabic"', color: CREAM }}>
        <span style={{ color: PEARL2 }}>الوتر {AD(cur.string)}</span><Bar />{FINGER_LABEL[cur.finger]}
      </div>
    </div>
  );
};

// ---- the final template: the phrase map. Every place the current line uses (string + finger, the open strings at the
// nut) as a thin hollow warm-gold ring with its faint finger number, so the hand shape of the phrase is always in view.
// The place being played is the lit dot (drawn by Strings, instantly); its ring steps aside and comes back as it ends. ----
const MAP_RING = 'rgba(243, 210, 139, 0.15)'; // the owner: the rings distracted at 0.28; now a hint only
export const PhraseMap: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { t, ci, frame, fps } = useNow(notes);
  const before = frame < onsetFrame(notes[0], fps);
  const cur = notes[ci];
  const key = (n: Note) => `${n.string}:${n.finger ? pressX(n).toFixed(0) : 'open'}`;
  const placesOf = (line: number) => {
    const m = new Map<string, Note>();
    for (const n of notes) if (n.line === line && !m.has(key(n))) m.set(key(n), n);
    return [...m.values()];
  };
  // a new line: its rings fade in over 0.3 s while the old line's fade out
  const lineStart = notes.find((n) => n.line === cur.line)!.t_on;
  const sw = before ? 1 : Math.min(1, (t - lineStart) / 0.3);
  const prevLine = notes.filter((n) => n.line < cur.line).pop()?.line;
  const sets: { places: Note[]; op: number }[] = [{ places: placesOf(cur.line), op: sw }];
  if (prevLine != null && sw < 1) sets.push({ places: placesOf(prevLine), op: 1 - sw });
  // how long since a place stopped being the one played (its ring comes back over 0.25 s)
  const back = (n: Note) => {
    if (!before && key(n) === key(cur)) return 0;
    let last = -1;
    for (let k = 0; k <= ci; k++) if (key(notes[k]) === key(n)) last = k;
    if (last < 0 || before) return 1;
    const ended = notes[last + 1] ? notes[last + 1].t_on : notes[last].t_off;
    return Math.min(1, Math.max(0, (t - ended) / 0.25));
  };
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      {sets.map((set, j) => set.places.map((n) => {
        const x = n.finger ? pressX(n) : NUT_X + 22, y = courseY(n.string, x), op = set.op * back(n);
        if (op < 0.01) return null;
        return (
          <g key={`${j}:${key(n)}`} opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle r={20} fill="none" stroke={MAP_RING} strokeWidth={2} />
            <text y={9} textAnchor="middle" fill="rgba(243, 210, 139, 0.22)" style={{ font: '700 24px "Noto Naskh Arabic"' }}>{AD(n.finger)}</text>
          </g>
        );
      }))}
    </svg>
  );
};
