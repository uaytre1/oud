// The note now (big Arabic name, its string and finger as two pills in the course's colour) and the note lane: every
// note as a chip on one time line, scrolling at a constant speed to the playhead on the right (Arabic reads right to
// left, so the next notes wait on the left). No jumps: a chip's place is its time.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AD, BRASS, COURSE_COLOR, FINGER_NAME, PEARL } from './geometry';
import { currentIndex, Note, onsetFrame } from './timeline';

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const nameParts = (ar: string) => { const m = ar.match(/^(.*?)(½?[♭♯♮])$/); return m ? [m[1], m[2]] : [ar, '']; };

export const NoteName: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ci = Math.max(0, currentIndex(notes, frame, fps));
  const n = notes[ci], age = Math.max(0, (frame - onsetFrame(n, fps)) / fps);
  const changed = ci === 0 || notes[ci - 1].name_ar !== n.name_ar || notes[ci - 1].string !== n.string;
  const k = changed ? ease(Math.min(1, age / 0.16)) : 1;
  const col = COURSE_COLOR[n.string];
  const [base, sign] = nameParts(n.name_ar);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  return (
    <div style={{ position: 'absolute', left: 60, width: 840, top: 400, height: 360, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.35 + 0.65 * k, translate: `0px ${(14 * (1 - k)).toFixed(2)}px` }}>
        <bdi dir="ltr" style={{ font: '700 176px/1 "Noto Naskh Arabic"', color: PEARL, textShadow: `0 0 46px ${col}${Math.round(glow * 255).toString(16).padStart(2, '0')}, 0 4px 18px rgba(0,0,0,.6)` }}>
          {base}{sign && <span style={{ fontSize: '0.4em', verticalAlign: '0.62em' }}>{sign}</span>}
        </bdi>
        {n.octave && <span style={{ font: '700 50px "Noto Naskh Arabic"', color: BRASS, marginInlineStart: 22, alignSelf: 'flex-start', marginTop: 40 }}>{n.octave}</span>}
      </div>
      <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 6, opacity: 0.5 + 0.5 * k }}>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 28px 18px', borderRadius: 40, color: '#1a0f08', background: col }}>الوتر {AD(n.string)}</span>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 28px 18px', borderRadius: 40, color: PEARL, background: 'rgba(246,231,207,.1)', boxShadow: `inset 0 0 0 3px ${col}` }}>
          {n.finger ? `الإصبع ${AD(n.finger)}، ${FINGER_NAME[n.finger]}` : 'مطلق، بدون إصبع'}
        </span>
      </div>
    </div>
  );
};

const PLAYHEAD = 800, SPEED = 640, LANE_Y = 1330, CHIP_H = 150;
export const NoteLane: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <div style={{ position: 'absolute', left: 60, width: 840, top: LANE_Y - 30, height: CHIP_H + 60, overflow: 'hidden',
      WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 140px, #000 770px, transparent 840px)' }}>
      <div style={{ position: 'absolute', left: PLAYHEAD - 60 - 3, top: 10, width: 6, height: CHIP_H + 40, borderRadius: 3, background: BRASS, boxShadow: `0 0 18px ${BRASS}`, opacity: 0.9 }} />
      {notes.map((n) => {
        const x = PLAYHEAD - 60 + 42 - (n.t_on - t) * SPEED; // the chip's centre crosses the playhead at its onset
        if (x < -120 || x > 960) return null;
        const playing = t >= n.t_on && t < n.t_off;
        const p = playing ? interpolate(t - n.t_on, [0, 0.08], [0, 1], { extrapolateRight: 'clamp', easing: ease }) : 0;
        const col = COURSE_COLOR[n.string];
        const [base, sign] = nameParts(n.name_ar);
        return (
          <div key={n.i} style={{ position: 'absolute', left: x - 84, top: 30, width: 84, height: CHIP_H, boxSizing: 'border-box', borderRadius: 22,
            background: playing ? `rgba(246,231,207,${(0.1 + 0.08 * p).toFixed(3)})` : 'rgba(246,231,207,.06)', boxShadow: `inset 0 -6px 0 ${col}${playing ? '' : '99'}`,
            display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 16, scale: `${(1 + 0.06 * p).toFixed(4)}`, opacity: n.grace ? 0.7 : 1 }}>
            <bdi dir="ltr" style={{ font: '700 44px/1.1 "Noto Naskh Arabic"', color: PEARL, whiteSpace: 'nowrap' }}>{base}{sign && <span style={{ fontSize: '0.46em', verticalAlign: '0.6em' }}>{sign}</span>}</bdi>
            <span style={{ font: '700 30px/1 "Noto Naskh Arabic"', color: col, marginTop: 10 }}>{n.finger ? AD(n.finger) : '٠'}{' '}<span style={{ color: '#a99c87' }}>{n.risha === 'down' ? '↓' : '↑'}</span></span>
          </div>
        );
      })}
    </div>
  );
};
