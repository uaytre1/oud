// The note now (big Arabic name, its string and finger as two pills) and the note lane: every note as a chip in
// playing order, the row gliding right so each chip reaches the playhead on its onset (Arabic reads right to left, so
// the next notes wait on the left). The glide is continuous between onsets: no jumps, about ten notes in view.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AD, BRASS_HI, CREAM, FINGER_NAME, GOLD, INK, MUTED, PEARL, PEARL1, PEARL2, SAFE_L, SAFE_W } from './geometry';
import { currentIndex, Note, onsetFrame } from './timeline';

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const nameParts = (ar: string) => { const m = ar.match(/^(.*?)(½?[♭♯♮])$/); return m ? [m[1], m[2]] : [ar, '']; };

export const NoteName: React.FC<{ notes: Note[]; top?: number; size?: number }> = ({ notes, top = 420, size = 176 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ci = Math.max(0, currentIndex(notes, frame, fps));
  const n = notes[ci], age = Math.max(0, (frame - onsetFrame(n, fps)) / fps);
  const changed = ci === 0 || notes[ci - 1].name_ar !== n.name_ar || notes[ci - 1].string !== n.string;
  const k = changed ? ease(Math.min(1, age / 0.16)) : 1;
  const [base, sign] = nameParts(n.name_ar);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top, height: 360, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ height: Math.round(size * 1.42), display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.35 + 0.65 * k, translate: `0px ${(14 * (1 - k)).toFixed(2)}px` }}>
        <bdi dir="ltr" style={{ font: `700 ${size}px/1 Amiri`, color: PEARL, textShadow: `0 0 54px rgba(242,178,76,${(glow * 0.6).toFixed(3)}), 0 0 14px rgba(247,231,198,${(glow * 0.6).toFixed(3)})` }}>
          {base}{sign && <span style={{ fontSize: '0.4em', verticalAlign: '0.62em' }}>{sign}</span>}
        </bdi>
        {n.octave && <span style={{ font: '700 50px "Noto Naskh Arabic"', color: GOLD, marginInlineStart: 22, alignSelf: 'flex-start', marginTop: 40 }}>{n.octave}</span>}
      </div>
      <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 22, opacity: 0.5 + 0.5 * k }}>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 30px 18px', borderRadius: 40, color: '#150C06', background: PEARL2 }}>الوتر {AD(n.string)}</span>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 28px 18px', borderRadius: 40, color: CREAM, background: '#26170D', boxShadow: 'inset 0 0 0 2px rgba(242,178,76,.18)' }}>
          {n.finger ? `الإصبع ${AD(n.finger)}، ${FINGER_NAME[n.finger]}` : 'مطلق، بدون إصبع'}
        </span>
      </div>
    </div>
  );
};

// The lane: one chip per note in playing order, laid out with real gaps: a wider gap where a line ends, and a gap that
// grows with the time to the next note (fast notes sit close, a long note leaves room). The row glides left to right
// along a smooth curve through each chip's onset (monotone cubic, so its speed never jumps), the playing chip at the
// playhead on the right. Each chip says the note, its string (a small neck with that string lit) and its finger.
const PLAYHEAD = 790, CHIP_W = 128, CHIP_H = 232, LINE_GAP = 54;
const gapFor = (dt: number) => Math.max(8, Math.min(70, (dt - 0.14) * 90));
const layout = (notes: Note[]) => {
  const x = [0];
  for (let k = 1; k < notes.length; k++) x.push(x[k - 1] + CHIP_W + gapFor(notes[k].t_on - notes[k - 1].t_on) + (notes[k].line !== notes[k - 1].line ? LINE_GAP : 0));
  return x;
};
// Fritsch-Carlson monotone cubic through (t_on[k], x[k])
const smoothAt = (ts: number[], xs: number[], t: number) => {
  const n = ts.length;
  if (t <= ts[0]) return xs[0];
  if (t >= ts[n - 1]) return xs[n - 1];
  const d = ts.slice(1).map((tt, k) => (xs[k + 1] - xs[k]) / (tt - ts[k]));
  const m = ts.map((_, k) => (k === 0 ? d[0] : k === n - 1 ? d[n - 2] : d[k - 1] * d[k] <= 0 ? 0 : (2 * d[k - 1] * d[k]) / (d[k - 1] + d[k])));
  let k = 0; while (t >= ts[k + 1]) k++;
  const h = ts[k + 1] - ts[k], u = (t - ts[k]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * xs[k] + (u3 - 2 * u2 + u) * h * m[k] + (-2 * u3 + 3 * u2) * xs[k + 1] + (u3 - u2) * h * m[k + 1];
};
const StringIcon: React.FC<{ s: number; lit: boolean }> = ({ s, lit }) => (
  <svg width={58} height={44} viewBox="0 0 46 40">
    {[6, 5, 4, 3, 2, 1].map((c, j) => (
      <line key={c} x1={2} x2={44} y1={4 + j * 6.4} y2={4 + j * 6.4} stroke={c === s ? (lit ? PEARL1 : CREAM) : MUTED} strokeOpacity={c === s ? 1 : 0.35} strokeWidth={c === s ? 3.2 : 1.4} strokeLinecap="round"
        style={c === s && lit ? { filter: 'drop-shadow(0 0 3px rgba(242,178,76,.8))' } : undefined} />
    ))}
  </svg>
);
// a one-line key under the lane, so the chips need no words: the string, the finger, the risha
export const LaneKey: React.FC<{ y: number }> = ({ y }) => (
  <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: y, display: 'flex', justifyContent: 'center', gap: 44, direction: 'rtl', font: '700 30px/1 "Noto Naskh Arabic"', color: MUTED }}>
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><StringIcon s={3} lit={false} />الوتر</span>
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 34, height: 34, borderRadius: 17, display: 'grid', placeItems: 'center', background: 'rgba(246,239,228,.82)', color: INK, font: '700 22px/1 "Noto Naskh Arabic"' }}>٢</span>الإصبع</span>
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ font: '700 32px/1 Archivo' }}>↓↑</span>الريشة</span>
  </div>
);
export const NoteLane: React.FC<{ notes: Note[]; y?: number }> = ({ notes, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps, LANE_Y = y ?? 1050;
  const xs = layout(notes), ts = notes.map((n) => n.t_on);
  // a long note holds its chip near the playhead (a slow drift), then the row glides on in the last 0.35 s: one smooth
  // monotone curve through extra knots, so the playing chip stays readable and the motion never stops or jumps
  const kt: number[] = [], kx: number[] = [];
  ts.forEach((tt, k) => {
    kt.push(tt); kx.push(xs[k]);
    const h = k + 1 < ts.length ? ts[k + 1] - tt : 0;
    if (h > 0.5) { kt.push(ts[k + 1] - 0.35); kx.push(xs[k] + 0.12 * (xs[k + 1] - xs[k])); }
  });
  const scroll = smoothAt(kt, kx, t);
  const ci = Math.max(0, currentIndex(notes, frame, fps));
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: LANE_Y - 50, height: CHIP_H + 90, overflow: 'hidden',
      WebkitMaskImage: `linear-gradient(to right, transparent 0, #000 110px, #000 ${SAFE_W - 40}px, transparent ${SAFE_W}px)` }}>
      {notes.map((n, k) => {
        const cx = PLAYHEAD - SAFE_L - (xs[k] - scroll); // chip centre: on the playhead at its onset
        if (cx < -CHIP_W || cx > 900) return null;
        const playing = k === ci && t >= n.t_on;
        const isNext = k === ci + 1 || (t < notes[0].t_on && k === 0);
        const p = playing ? interpolate(t - n.t_on, [0, 0.08], [0, 1], { extrapolateRight: 'clamp', easing: ease }) : 0;
        const gone = playing ? 0 : Math.min(1, Math.max(0, (cx - (PLAYHEAD - SAFE_L)) / (CHIP_W * 0.7)));
        const [base, sign] = nameParts(n.name_ar);
        const lineBreak = k > 0 && n.line !== notes[k - 1].line;
        return (
          <React.Fragment key={n.i}>
            {lineBreak && <div style={{ position: 'absolute', left: cx + CHIP_W / 2 + gapFor(n.t_on - notes[k - 1].t_on) / 2 + LINE_GAP / 2 - 1.5, top: 70, width: 3, height: CHIP_H - 40, borderRadius: 2, background: 'rgba(242,178,76,.24)', opacity: 1 - gone }} />}
            {isNext && <div style={{ position: 'absolute', left: cx - CHIP_W / 2, width: CHIP_W, top: 0, textAlign: 'center', font: '700 28px/1 "Noto Naskh Arabic"', color: PEARL2 }}>التالي</div>}
            <div style={{ position: 'absolute', left: cx - CHIP_W / 2, top: 44, width: CHIP_W, height: CHIP_H, boxSizing: 'border-box', borderRadius: 26,
              background: playing ? '#24160C' : '#1D1109',
              boxShadow: playing ? `inset 0 0 0 3px ${BRASS_HI}, 0 0 ${(24 * p).toFixed(1)}px -2px rgba(242,178,76,.45)` : isNext ? 'inset 0 0 0 2px rgba(243,210,139,.35)' : 'none',
              display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 16, gap: 12, scale: `${(1 + 0.05 * p).toFixed(4)}`,
              opacity: (n.grace ? 0.75 : 1) * (1 - gone) }}>
              <bdi dir="ltr" style={{ font: '700 56px/1.05 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM, whiteSpace: 'nowrap' }}>{base}{sign && <span style={{ fontSize: '0.46em', verticalAlign: '0.62em' }}>{sign}</span>}</bdi>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, direction: 'rtl' }}>
                <span style={{ font: '700 30px/1 "Noto Naskh Arabic"', color: CREAM }}>{AD(n.string)}</span>
                <StringIcon s={n.string} lit={playing} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, direction: 'rtl' }}>
                <span style={{ width: 42, height: 42, borderRadius: 21, display: 'grid', placeItems: 'center', font: '700 28px/1 "Noto Naskh Arabic"',
                  background: n.finger ? (playing ? PEARL1 : 'rgba(246,239,228,.82)') : 'transparent', color: n.finger ? INK : CREAM, boxShadow: n.finger ? 'none' : `inset 0 0 0 2px ${MUTED}` }}>{n.finger ? AD(n.finger) : '٠'}</span>
                <span style={{ font: '700 34px/1 Archivo', color: MUTED }}>{n.risha === 'down' ? '↓' : '↑'}</span>
              </div>
              {n.octave && <span style={{ position: 'absolute', top: -16, right: 8, font: '700 22px/1 "Noto Naskh Arabic"', color: GOLD }}>{n.octave}</span>}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
