// The note now (big Arabic name, its string and finger as two pills) and the note lane: every note as a chip in
// playing order, the row gliding right so each chip reaches the playhead on its onset (Arabic reads right to left, so
// the next notes wait on the left). The glide is continuous between onsets: no jumps, about ten notes in view.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AD, BRASS_HI, CREAM, FINGER_LABEL, FINGER_SHORT, FINGER_WORD, GOLD, INK, MUTED, PEARL, PEARL1, PEARL2, SAFE_L, SAFE_R, SAFE_W } from './geometry';
const SAFE_R_L = SAFE_R - 76; // the clear area's right edge in the strip's own coordinates
import { currentIndex, inTail, Note, onsetFrame, OPTS } from './timeline';

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const nameParts = (ar: string) => { const m = ar.match(/^(.*?)(½?[♭♯♮])$/); return m ? [m[1], m[2]] : [ar, '']; };
// a note name with its sign (سي♭, مي½♭): the name alone decides the centre and the size (every note the same), the sign is
// a small mark tucked at its top right corner, so it never pushes the name aside or runs out of a card
// lift: a name ending in ي (سي ري مي) hangs its tail low and looks dropped; it is raised a little so it sits like فا or صول
const Name: React.FC<{ base: string; sign: string; k?: number; top?: string; lift?: number }> = ({ base, sign, k = 0.34, top = '0.08em', lift = 0.06 }) => (
  <span style={{ position: 'relative', display: 'inline-block', translate: `0px ${/ي$/.test(base) ? -lift : 0}em` }}>
    {base}
    {sign && <span style={{ position: 'absolute', left: '96%', top, fontSize: `${k}em`, lineHeight: 1, whiteSpace: 'nowrap', letterSpacing: '-0.04em' }}>{sign}</span>}
  </span>
);

// the finger as the same numbered dot as on the neck and the cards (critique round 3, sample for the owner): a solid
// cream-gold dot with the digit; an open string is a ring with ٠
const FingerDot: React.FC<{ f: number }> = ({ f }) => (
  <span style={{ display: 'inline-grid', placeItems: 'center', width: 46, height: 46, borderRadius: 23, marginInlineEnd: 14, verticalAlign: '-0.12em',
    font: '700 30px/1 "Noto Naskh Arabic"', background: f ? BRASS_HI : 'transparent', color: f ? '#0f0c0a' : PEARL1,
    boxShadow: f ? '0 0 10px rgba(235,203,146,.45)' : `inset 0 0 0 3px ${PEARL2}` }}>{AD(f)}</span>
);
export const NoteName: React.FC<{ notes: Note[]; top?: number; size?: number; single?: boolean }> = ({ notes, top = 420, size = 176, single }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { durationInFrames } = useVideoConfig();
  const tail = inTail(frame, fps, durationInFrames); // the loop's tail shows the first note again, as frame 0 does
  const ci = tail ? 0 : Math.max(0, currentIndex(notes, frame, fps));
  const n = notes[ci], age = Math.max(0, (frame - onsetFrame(n, fps)) / fps);
  const changed = ci > 0 && (notes[ci - 1].name_ar !== n.name_ar || notes[ci - 1].string !== n.string);
  // a short, subtle change (owner, 2026-12-14); frame 0 and the tail are fully lit (critique 2026-12-15: no fade-in)
  const k = changed && !tail ? ease(Math.min(1, age / 0.12)) : 1;
  // the opening (critique 2026-12-15): the song name is the biggest thing for 0-1.2 s, the big note 120 px, then it grows
  // to its full size by 1.75 s; the box keeps its full height, so nothing below it moves
  // the opening (owner, 2026-12-15): the song name sits in this place first; the big note fades in (and rises 10 px) as
  // the name glides up, from 1.2 s to 1.7 s; no change of size
  // the big note is there from frame 0, full size and light (owner, 2026-12-15: its fade-in was not smooth)
  const fontPx0 = size, introDim0 = 1;
  // the count-in is heard, not written (owner, 2026-12-15: "no countdown written"): make_video.sh adds the ticks
  const [base, sign] = nameParts(n.name_ar);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  const fontPx = fontPx0, introDim = introDim0;
  const first = n.t_on < 2.4, hit = OPTS.hit && !tail && age >= 0 ? Math.exp(-age / 0.14) : 0, pop = 1 + (first ? 0.17 : 0.07) * hit;
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top, height: 360, direction: 'rtl', textAlign: 'center' }}>
      {hit > 0.01 && <div style={{ position: 'absolute', left: '50%', top: size * 0.71 - 330, width: 1000, height: 660, marginLeft: -500, opacity: hit * (first ? 0.5 : 0.22), background: 'radial-gradient(closest-side, rgba(235,190,110,.75), rgba(200,140,60,.28) 45%, rgba(200,140,60,0))' }} />}
      <div style={{ height: Math.round(size * 1.42), display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: (0.55 + 0.45 * k) * introDim, translate: `0px ${(6 * (1 - k) + 10 * (1 - introDim)).toFixed(2)}px` }}>
        <bdi dir="ltr" style={{ display: 'inline-block', scale: pop.toFixed(4), font: `700 ${fontPx.toFixed(1)}px/1 Amiri`, color: PEARL, textShadow: `0 0 54px rgba(235,203,146,${(glow * 0.6).toFixed(3)}), 0 0 14px rgba(247,231,198,${(glow * 0.6).toFixed(3)})` }}>
          <Name base={base} sign={sign} k={0.3} top="30%" lift={0.22} />
        </bdi>
        {n.octave && <span style={{ font: '700 50px "Noto Naskh Arabic"', color: GOLD, marginInlineStart: 22, alignSelf: 'flex-start', marginTop: 40 }}>{n.octave}</span>}
      </div>
      {single ? (
        // one calm pill: «وتر ٣ | إصبع ثاني», an open string «وتر ٣ فاضي»; a thin soft bar between (critique 2026-12-15: a dot next
        // to a digit can read as ٠, which section 5 forbids)
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22, opacity: 0.5 + 0.5 * k }}>
          <span style={{ font: '700 48px/1 "Noto Naskh Arabic"', padding: '16px 40px 20px', borderRadius: 44, color: CREAM, background: '#221b15', boxShadow: 'inset 0 0 0 2px rgba(235,203,146,.22)', whiteSpace: 'nowrap' }}>
            <span style={{ color: PEARL2 }}>وتر {AD(n.string)}</span>
            {n.finger ? <><span style={{ display: 'inline-block', width: 2.5, height: '0.72em', background: 'rgba(240,220,180,.45)', margin: '0 22px', verticalAlign: '-0.06em' }} />{OPTS.pillDot && <FingerDot f={n.finger} />}{FINGER_SHORT[n.finger]}</> : <>{OPTS.pillDot && <><span style={{ display: 'inline-block', width: 2.5, height: '0.72em', background: 'rgba(240,220,180,.45)', margin: '0 22px', verticalAlign: '-0.06em' }} /><FingerDot f={0} /></>}<span style={{ marginInlineStart: 14 }}>فاضي</span></>}
          </span>
        </div>
      ) : <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 22, opacity: 0.5 + 0.5 * k }}>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 30px 18px', borderRadius: 40, color: '#0f0c0a', background: PEARL2 }}>الوتر {AD(n.string)}</span>
        <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', padding: '14px 28px 18px', borderRadius: 40, color: CREAM, background: '#221b15', boxShadow: 'inset 0 0 0 2px rgba(235,203,146,.18)' }}>
          {FINGER_LABEL[n.finger] ?? ''}
        </span>
      </div>}
    </div>
  );
};

// The lane: one chip per note in playing order, laid out with real gaps: a wider gap where a line ends, and a gap that
// grows with the time to the next note (fast notes sit close, a long note leaves room). The row glides left to right
// one step per note, on the beat, the playing card in the gold slot on the right. Each chip says the note, its string (a small neck with that string lit) and its finger.
// the strip spans 86 % (x 76-1004); the readable cards stay inside x 151-929, clear of TikTok's button rails
const LANE_L = 76, LANE_W = 928, PLAYHEAD = 852, CHIP_W = 154, CHIP_H = 278, LINE_GAP = 54;
const gapFor = (dt: number) => Math.max(8, Math.min(70, (dt - 0.14) * 90));
const layout = (notes: Note[]) => {
  const x = [0];
  for (let k = 1; k < notes.length; k++) x.push(x[k - 1] + CHIP_W + gapFor(notes[k].t_on - notes[k - 1].t_on) + (notes[k].line !== notes[k - 1].line ? LINE_GAP : 0));
  return x;
};
const StringIcon: React.FC<{ s: number; lit: boolean }> = ({ s, lit }) => (
  <svg width={70} height={54} viewBox="0 0 46 40">
    {[6, 5, 4, 3, 2, 1].map((c, j) => (
      <line key={c} x1={2} x2={44} y1={4 + j * 6.4} y2={4 + j * 6.4} stroke={c === s ? (lit ? PEARL1 : CREAM) : MUTED} strokeOpacity={c === s ? 1 : 0.35} strokeWidth={c === s ? 3.2 : 1.4} strokeLinecap="round"
        style={c === s && lit ? { filter: 'drop-shadow(0 0 3px rgba(235,203,146,.8))' } : undefined} />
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
export const NoteLane: React.FC<{ notes: Note[]; y?: number; stringText?: boolean; words?: boolean }> = ({ notes, y, stringText, words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps, LANE_Y = y ?? 1050;
  const xs = layout(notes), ts = notes.map((n) => n.t_on);
  // GLIDE (the owner, 2026-12-14: the one-step snap read too fast): each note's step is a soft 0-to-100 ease-in-out (sine)
  // over GLIDE_S, CENTRED on its onset (it starts GLIDE_S/2 before the note and ends GLIDE_S/2 after). The steps add up:
  // in a fast run they blend into one steady motion with the playing card in the gold slot (no lag); on a long note the
  // card settles and rests. The speed is zero at both ends of every step, so nothing ever snaps.
  const GLIDE_S = 0.45;
  let scroll = xs[0];
  for (let k = 1; k < ts.length; k++) {
    const a = (t - (ts[k] - GLIDE_S / 2)) / GLIDE_S;
    if (a <= 0) break;
    scroll += (xs[k] - xs[k - 1]) * Easing.inOut(Easing.sin)(Math.min(1, a));
  }
  const ci = Math.max(0, currentIndex(notes, frame, fps));
  return (
    <div style={{ position: 'absolute', left: LANE_L, width: LANE_W, top: LANE_Y - 56, height: CHIP_H + 100, overflow: 'hidden',
      WebkitMaskImage: `linear-gradient(to right, transparent 0, transparent ${SAFE_L - LANE_L - 20}px, #000 190px, #000 ${SAFE_R_L - 4}px, transparent ${LANE_W}px)` }}>
      {notes.map((n, k) => {
        const cx = PLAYHEAD - LANE_L - (xs[k] - scroll); // chip centre: on the playhead at its onset
        if (cx < -CHIP_W || cx > 900) return null;
        const playing = k === ci && t >= n.t_on;
        const isNext = k === ci + 1 || (t < notes[0].t_on && k === 0);
        const p = playing ? interpolate(t - n.t_on, [0, 0.08], [0, 1], { extrapolateRight: 'clamp', easing: ease }) : 0;
        const gone = playing ? 0 : Math.min(1, Math.max(0, (cx - (PLAYHEAD - LANE_L)) / (CHIP_W * 0.7)));
        const [base, sign] = nameParts(n.name_ar);
        const lineBreak = k > 0 && n.line !== notes[k - 1].line;
        return (
          <React.Fragment key={n.i}>
            {lineBreak && <div style={{ position: 'absolute', left: cx + CHIP_W / 2 + gapFor(n.t_on - notes[k - 1].t_on) / 2 + LINE_GAP / 2 - 1.5, top: 80, width: 3, height: CHIP_H - 50, borderRadius: 2, background: 'rgba(235,203,146,.24)', opacity: 1 - gone }} />}
            {isNext && <div style={{ position: 'absolute', left: cx - CHIP_W / 2, width: CHIP_W, top: 2, textAlign: 'center', font: '700 34px/1 "Noto Naskh Arabic"', color: PEARL2 }}>التالي</div>}
            <div style={{ position: 'absolute', left: cx - CHIP_W / 2, top: 52, width: CHIP_W, height: CHIP_H, boxSizing: 'border-box', borderRadius: 30,
              background: playing ? '#24160C' : '#1a1511',
              boxShadow: playing ? `inset 0 0 0 3px ${BRASS_HI}, 0 0 ${(24 * p).toFixed(1)}px -2px rgba(235,203,146,.45)` : isNext ? 'inset 0 0 0 2px rgba(240,220,180,.35)' : 'none',
              display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20, gap: 16, scale: `${(1 + 0.05 * p).toFixed(4)}`,
              opacity: (n.grace ? 0.75 : 1) * (1 - gone) * (k < ci ? 0.35 : 1) /* a played card dims at once */ }}>
              <bdi dir="ltr" style={{ font: '700 68px/1.05 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM, whiteSpace: 'nowrap' }}><Name base={base} sign={sign} k={0.32} /></bdi>
              {words ? (
                // in words, no icons: «وتر ٣» then «إصبع اثنين» (or «فاضي»), then the risha arrow
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, direction: 'rtl', marginTop: -2 }}>
                  <span style={{ font: '700 34px/1.1 "Noto Naskh Arabic"', color: PEARL2 }}>وتر {AD(n.string)}</span>
                  <span style={{ font: '700 29px/1.1 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM, whiteSpace: 'nowrap' }}>{FINGER_WORD[n.finger]}</span>
                  <span style={{ font: '700 36px/1 Archivo', color: playing ? BRASS_HI : MUTED, marginTop: 2 }}>{n.risha === 'down' ? '↓' : '↑'}</span>
                </div>
              ) : <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, direction: 'rtl' }}>
                {stringText ? <span style={{ font: '700 36px/1 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM }}>وتر {AD(n.string)}</span> : <>
                <span style={{ font: '700 38px/1 "Noto Naskh Arabic"', color: CREAM }}>{AD(n.string)}</span>
                <StringIcon s={n.string} lit={playing} /></>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, direction: 'rtl' }}>
                <span style={{ width: 52, height: 52, borderRadius: 26, display: 'grid', placeItems: 'center', font: '700 34px/1 "Noto Naskh Arabic"',
                  background: n.finger ? (playing ? PEARL1 : 'rgba(246,239,228,.82)') : 'transparent', color: n.finger ? INK : CREAM, boxShadow: n.finger ? 'none' : `inset 0 0 0 2px ${MUTED}` }}>{n.finger ? AD(n.finger) : '٠'}</span>
                <span style={{ font: '700 42px/1 Archivo', color: MUTED }}>{n.risha === 'down' ? '↓' : '↑'}</span>
              </div></>}
              {n.octave && <span style={{ position: 'absolute', top: -16, right: 8, font: '700 22px/1 "Noto Naskh Arabic"', color: GOLD }}>{n.octave}</span>}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
