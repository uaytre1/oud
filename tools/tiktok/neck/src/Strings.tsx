// The moving parts of the neck: the six courses (the plucked one lit in pearl, as in the app), the plucked course's
// standing wave from the finger to the bridge, the finger marker sliding to each place, and the risha's stroke.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { ACTIVE, STRING, END_X, PEARL1, PEARL2, BOARD, INK, PEG_CX, BRASS_HI, NUT_X, SCALE_MM, AD, courseY, mmOfX, pressMm, semisOf, stringsOf, xOfMm } from './geometry';
import { currentIndex, Note, onsetFrame, ringing } from './timeline';

const WIDTH: Record<number, number> = { 1: 1.6, 2: 1.8, 3: 2.1, 4: 2.5, 5: 2.8, 6: 3.3 };
const X_END = END_X + 30; // the strings run on to the bridge, past the frame's safe edge (faded out by the mask)
const SLIDE_S = 0.13; // the finger arrives ON the onset, after a ~130 ms slide
const ease = Easing.bezier(0.22, 1, 0.36, 1);

const pressX = (n: Note) => (n.finger ? xOfMm(pressMm(semisOf(n.midi, n.string))) : NUT_X);

// A plucked string's motion: its first two modes between the finger (a node) and the bridge (a node), each decaying,
// at a slowed "visual" frequency so 60 fps shows a smooth swing instead of a jittery blur. Only the part of the string
// over the neck is in the frame, where the wave grows from zero at the finger.
function wave(x: number, x0: number, age: number, amp: number) {
  const L = SCALE_MM - mmOfX(x0), u = (mmOfX(x) - mmOfX(x0)) / L, ue = (mmOfX(END_X) - mmOfX(x0)) / L;
  const m1 = Math.sin(Math.PI * u) / Math.sin(Math.PI * ue), m2 = Math.sin(2 * Math.PI * u) / Math.sin(2 * Math.PI * ue);
  const line = amp * (m1 * Math.cos(2 * Math.PI * 5.2 * age) + 0.3 * m2 * Math.cos(2 * Math.PI * 9.1 * age + 1.1) * Math.exp(-age / 0.22));
  const env = Math.abs(amp) * (Math.abs(m1) + 0.3 * Math.abs(m2) * Math.exp(-age / 0.22));
  return { line, env };
}

export const Strings: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ci = Math.max(0, currentIndex(notes, frame, fps));
  const cur = notes[ci];
  const ring = ringing(notes, frame, fps);
  const curAge = (frame - onsetFrame(cur, fps)) / fps;
  const before = frame < onsetFrame(notes[0], fps);

  const courses = [6, 5, 4, 3, 2, 1].map((c) => {
    const active = c === cur.string && !before;
    const r = ring[c];
    const x0 = r ? pressX(r.note) : NUT_X;
    let amp = 0, age = 0;
    if (r && !before) {
      age = r.age;
      amp = 11 * Math.exp(-age / 0.9) * (r.movedAge != null ? Math.exp(-r.movedAge / 0.12) : 1) * (r.note.risha === 'down' ? 1 : -1);
    }
    const col = active ? ACTIVE : STRING;
    return (
      <g key={c} opacity={active ? 1 : 0.55}>
        {stringsOf(c).map((dy, j) => {
          const base = (x: number) => courseY(c, x) + dy;
          const pts: string[] = [], up: string[] = [], dn: string[] = [];
          const N = 44;
          for (let k = 0; k <= N; k++) {
            const x = x0 + ((X_END - x0) * k) / N, w = Math.abs(amp) > 0.05 ? wave(x, x0, age, amp) : { line: 0, env: 0 };
            pts.push(`${x.toFixed(1)},${(base(x) + w.line).toFixed(2)}`);
            up.push(`${x.toFixed(1)},${(base(x) - w.env).toFixed(2)}`);
            dn.unshift(`${x.toFixed(1)},${(base(x) + w.env).toFixed(2)}`);
          }
          const still = `M${NUT_X},${base(NUT_X).toFixed(2)} L${x0.toFixed(1)},${base(x0).toFixed(2)}`;
          const moving = `M${pts.join(' L')}`;
          const w = WIDTH[c] + (active ? 0.7 : 0);
          return (
            <g key={j}>
              <path d={`${still} M${x0.toFixed(1)},${(base(x0) + 5).toFixed(2)} L${X_END},${(base(X_END) + 5).toFixed(2)}`} stroke="#000" strokeOpacity=".38" strokeWidth={w + 1.5} fill="none" style={{ filter: 'blur(2px)' }} />
              {Math.abs(amp) > 0.4 && <path d={`M${up.join(' L')} L${dn.join(' L')} Z`} fill={col} fillOpacity={active ? 0.22 : 0.12} style={{ filter: 'blur(1.5px)' }} />}
              {active && <path d={`${still} ${moving}`} stroke={PEARL2} strokeWidth={w + 6} strokeOpacity=".28" fill="none" style={{ filter: 'blur(5px)' }} />}
              <path d={`${still} ${moving}`} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" />
              {c >= 4 && <path d={`${still} ${moving}`} stroke="#1a0f08" strokeOpacity=".35" strokeWidth={w} strokeDasharray="1.1 1.7" fill="none" />}
              <path d={`${still} ${moving}`} stroke="#fff" strokeOpacity={active ? 0.6 : 0.35} strokeWidth={0.9} fill="none" transform="translate(0,-0.8)" />
            </g>
          );
        })}
      </g>
    );
  });

  // the finger marker: slides from where it was to the next note's place, arriving on its onset; lifts on open notes
  const next = notes[ci + 1];
  const prevFingered = (() => { for (let k = ci; k >= 0; k--) if (notes[k].finger) return notes[k]; return null; })();
  const P = (n: Note) => ({ x: pressX(n), y: courseY(n.string, pressX(n)), f: n.finger, c: n.string });
  let marker: { x: number; y: number; f: number; c: number; op: number } | null = null;
  const fNext = next ? onsetFrame(next, fps) : Infinity;
  const span = next ? Math.min(SLIDE_S * fps, fNext - onsetFrame(cur, fps)) : 0;
  if (next && next.finger && frame >= fNext - span && !before) {
    const p = ease(Math.min(1, (frame - (fNext - span)) / span));
    const from = prevFingered ? P(prevFingered) : P(next), to = P(next);
    marker = { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p, f: next.finger, c: next.string, op: cur.finger ? 1 : p };
  } else if (cur.finger || (before && notes[0].finger)) {
    const n = before ? notes[0] : cur;
    marker = { ...P(n), op: 1 };
  } else if (prevFingered && prevFingered !== cur) {
    marker = { ...P(prevFingered), op: 1 - ease(Math.min(1, curAge / 0.1)) };
  }

  // the risha's stroke: crosses the course on the onset, then its arrow rests and fades
  const rx = 900, ry = courseY(cur.string, rx), dir = cur.risha === 'down' ? 1 : -1;
  const sweep = interpolate(curAge, [0, 0.12], [-34, 22], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const rOp = before ? 0 : interpolate(curAge, [0, 0.05, 0.35, 0.7], [0.0, 1, 1, 0.35], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const openRing = !before && !cur.finger;

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="sfade" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset={((END_X - 70) / 1080).toFixed(3)} stopColor="#fff" />
          <stop offset={(END_X / 1080).toFixed(3)} stopColor="#000" />
        </linearGradient>
        <mask id="smask" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><rect width="1080" height="1920" fill="url(#sfade)" /></mask>
        <radialGradient id="glow"><stop offset="0" stopColor={PEARL2} stopOpacity=".38" /><stop offset=".55" stopColor={PEARL2} stopOpacity=".14" /><stop offset="1" stopColor={PEARL2} stopOpacity="0" /></radialGradient>
        <linearGradient id="streak" x1="0" y1={dir > 0 ? '0' : '1'} x2="0" y2={dir > 0 ? '1' : '0'}>
          <stop offset="0" stopColor={BRASS_HI} stopOpacity="0" />
          <stop offset="1" stopColor={BRASS_HI} stopOpacity=".6" />
        </linearGradient>
      </defs>
      <g mask="url(#smask)">{courses}</g>
      {!before && <g><rect x={PEG_CX - 18} y={courseY(cur.string, NUT_X) - 17} width={36} height={34} rx={8} fill="#2a190c" /><text x={PEG_CX} y={courseY(cur.string, NUT_X) + 10} textAnchor="middle" fill={BRASS_HI} style={{ font: '800 31px "Noto Naskh Arabic"' }}>{AD(cur.string)}</text></g>}
      {openRing && (
        <g transform={`translate(${NUT_X + 22} ${courseY(cur.string, NUT_X)})`}>
          <circle r={15} fill={BOARD} stroke={PEARL2} strokeWidth={3} style={{ filter: 'drop-shadow(0 0 6px rgba(242,178,76,.45))' }} />
          <text y={7} textAnchor="middle" fill={PEARL1} style={{ font: '700 20px "Noto Naskh Arabic"' }}>٠</text>
        </g>
      )}
      {marker && marker.op > 0.01 && (
        <g opacity={marker.op} transform={`translate(${marker.x.toFixed(2)} ${marker.y.toFixed(2)})`}>
          <circle r={46} fill="url(#glow)" />
          <circle r={21} fill={PEARL1} style={{ filter: 'drop-shadow(0 0 8px rgba(242,178,76,.55))' }} />
          <text y={10} textAnchor="middle" fill={INK} style={{ font: '700 30px "Noto Naskh Arabic"' }}>{AD(marker.f)}</text>
        </g>
      )}
      {/* on each onset a warm-gold ripple from the finger (or the open-string ring) and a brief gold lift on the string */}
      {!before && curAge < 0.45 && (() => {
        const p = curAge / 0.45, at = cur.finger ? { x: pressX(cur), y: courseY(cur.string, pressX(cur)) } : { x: NUT_X + 22, y: courseY(cur.string, NUT_X) };
        return (
          <g>
            <circle cx={at.x} cy={at.y} r={22 + 46 * Easing.out(Easing.cubic)(p)} fill="none" stroke={BRASS_HI} strokeWidth={3 * (1 - p) + 0.5} opacity={0.6 * (1 - p)} />
            <path d={`M${at.x.toFixed(1)} ${at.y.toFixed(1)} L${END_X - 70} ${courseY(cur.string, END_X - 70).toFixed(1)}`} stroke={BRASS_HI} strokeWidth={6} strokeOpacity={0.32 * (1 - p)} fill="none" style={{ filter: 'blur(4px)' }} />
          </g>
        );
      })()}
      {rOp > 0.01 && (
        <g opacity={rOp}>
          <g transform={`translate(${rx} ${(ry + dir * (sweep + 40)).toFixed(2)})`}>
            <circle r={24} fill="rgba(21,12,6,.78)" />
            <path d={dir > 0 ? 'M-12 -6 L0 6 L12 -6' : 'M-12 6 L0 -6 L12 6'} fill="none" stroke={BRASS_HI} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      )}
    </svg>
  );
};
