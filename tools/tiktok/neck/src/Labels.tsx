// The note now (big Arabic name, its string and finger as two pills) and the note lane: every note as a chip in
// playing order, the row gliding right so each chip reaches the playhead on its onset (Arabic reads right to left, so
// the next notes wait on the left). The glide is continuous between onsets: no jumps, about ten notes in view.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AD, BRASS, FINGER_NAME, PEARL, WIDTH_K } from './geometry';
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
  const col = BRASS;
  const [base, sign] = nameParts(n.name_ar);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  return (
    <div style={{ position: 'absolute', left: 60, width: 840, top, height: 360, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.35 + 0.65 * k, translate: `0px ${(14 * (1 - k)).toFixed(2)}px` }}>
        <bdi dir="ltr" style={{ font: `700 ${size}px/1 "Noto Naskh Arabic"`, color: PEARL, textShadow: `0 0 44px rgba(242,178,76,${glow.toFixed(3)}), 0 4px 18px rgba(0,0,0,.6)` }}>
          {base}{sign && <span style={{ fontSize: '0.4em', verticalAlign: '0.62em' }}>{sign}</span>}
        </bdi>
        {n.octave && <span style={{ font: '700 50px "Noto Naskh Arabic"', color: BRASS, marginInlineStart: 22, alignSelf: 'flex-start', marginTop: 40 }}>{n.octave}</span>}
      </div>
      <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 6, opacity: 0.5 + 0.5 * k }}>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 28px 18px', borderRadius: 40, color: '#1a0f08', background: col }}>الوتر {AD(n.string)}</span>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 28px 18px', borderRadius: 40, color: PEARL, background: 'rgba(246,231,207,.08)', boxShadow: 'inset 0 0 0 2px rgba(246,231,207,.35)' }}>
          {n.finger ? `الإصبع ${AD(n.finger)}، ${FINGER_NAME[n.finger]}` : 'مطلق، بدون إصبع'}
        </span>
      </div>
    </div>
  );
};

const PLAYHEAD = 790, STEP = 86, CHIP_W = 74, LANE_Y0 = 1220, CHIP_H = 132;
// where the row stands at time t, in chips: k at note k's onset, gliding at an even pace to k + 1 at the next onset
const rowAt = (notes: Note[], t: number) => {
  if (t <= notes[0].t_on) return 0;
  for (let k = 0; k < notes.length - 1; k++) if (t < notes[k + 1].t_on) return k + (t - notes[k].t_on) / (notes[k + 1].t_on - notes[k].t_on);
  const last = notes.length - 1, end = notes[last].t_off;
  return last + Math.min(1, (t - notes[last].t_on) / Math.max(0.2, end - notes[last].t_on));
};
export const NoteLane: React.FC<{ notes: Note[]; y?: number }> = ({ notes, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps, pos = rowAt(notes, t), LANE_Y = y ?? LANE_Y0 + (WIDTH_K - 1) * 150;
  return (
    <div style={{ position: 'absolute', left: 60, width: 840, top: LANE_Y - 24, height: CHIP_H + 48, overflow: 'hidden',
      WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 110px, #000 780px, transparent 840px)' }}>
      <div style={{ position: 'absolute', left: PLAYHEAD - 60 - 2, top: 6, width: 4, height: CHIP_H + 36, borderRadius: 2, background: BRASS, boxShadow: `0 0 14px ${BRASS}`, opacity: 0.85 }} />
      {notes.map((n, k) => {
        const cx = PLAYHEAD - 60 - (k - pos) * STEP; // chip centre: on the playhead at its onset
        if (cx < -60 || cx > 900) return null;
        const playing = t >= n.t_on && t < n.t_off;
        const p = playing ? interpolate(t - n.t_on, [0, 0.08], [0, 1], { extrapolateRight: 'clamp', easing: ease }) : 0;
        const [base, sign] = nameParts(n.name_ar);
        const gone = Math.min(1, Math.max(0, (cx - (PLAYHEAD - 60)) / (STEP * 0.8))); // a played chip fades as it leaves the playhead
        return (
          <div key={n.i} style={{ position: 'absolute', left: cx - CHIP_W / 2, top: 24, width: CHIP_W, height: CHIP_H, boxSizing: 'border-box', borderRadius: 18,
            background: playing ? `rgba(242,178,76,${(0.08 + 0.1 * p).toFixed(3)})` : 'rgba(246,231,207,.06)',
            boxShadow: playing ? `inset 0 0 0 ${(2 + p).toFixed(2)}px ${BRASS}` : 'none',
            display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 14, scale: `${(1 + 0.06 * p).toFixed(4)}`, opacity: (n.grace ? 0.7 : 1) * (playing ? 1 : 1 - gone) }}>
            <bdi dir="ltr" style={{ font: '700 40px/1.1 "Noto Naskh Arabic"', color: PEARL, whiteSpace: 'nowrap' }}>{base}{sign && <span style={{ fontSize: '0.46em', verticalAlign: '0.6em' }}>{sign}</span>}</bdi>
            <span style={{ font: '700 26px/1 "Noto Naskh Arabic"', color: BRASS, marginTop: 10, direction: 'rtl' }}>{n.finger ? AD(n.finger) : '٠'}<span style={{ color: '#a99c87', marginInlineStart: 6 }}>{n.risha === 'down' ? '↓' : '↑'}</span></span>
            {n.octave && <span style={{ position: 'absolute', top: -14, font: '700 20px/1 "Noto Naskh Arabic"', color: BRASS }}>{n.octave}</span>}
          </div>
        );
      })}
    </div>
  );
};
