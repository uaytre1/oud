// The owner's three layouts (2026-12-14): A2 simplified cards, B2 fingerboard first, C2 a calm note highway.
// Shared: the song header, the same notes and timing (frame_on), the app's warm espresso and pale gold.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AD, BRASS_HI, courseY, CREAM, FINGER_LABEL, MUTED, NUT_X, PEARL, PEARL1, PEARL2, SAFE_L, SAFE_W } from './geometry';
import { pressX } from './Strings';
import { currentIndex, inTail, Note, onsetFrame, OPTS } from './timeline';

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
const Bar = () => <span style={{ display: 'inline-block', width: 2, height: '0.8em', background: 'rgba(240,220,180,.35)', margin: '0 18px', verticalAlign: '-0.08em' }} />;

// ---- B2: above the neck, one compact block: the big note, then its string and finger in one line ----
export const CompactNow: React.FC<{ notes: Note[]; top: number; size: number }> = ({ notes, top, size }) => {
  const { cur, age } = useNow(notes);
  const glow = 0.35 + 0.35 * Math.exp(-age / 0.25);
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ font: `700 ${size}px/1.3 Amiri`, color: PEARL, textShadow: `0 0 54px rgba(235,203,146,${(glow * 0.6).toFixed(3)}), 0 0 14px rgba(247,231,198,${(glow * 0.6).toFixed(3)})` }}>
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
            <div style={{ font: '700 54px/1.2 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM, textShadow: playing ? '0 0 18px rgba(235,203,146,.55)' : 'none' }}><Name ar={n.name_ar} k={0.34} /></div>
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
                style={on ? { filter: 'drop-shadow(0 0 5px rgba(235,203,146,.55))' } : undefined} />
              <text x={HW_L + 34} y={laneY(s) + 13} textAnchor="middle" fill={on ? BRASS_HI : '#b9a98f'} style={{ font: `${on ? 800 : 700} 38px "Noto Naskh Arabic"` }}>{AD(s)}</text>
            </g>
          );
        })}
        <line x1={HW_L + 62} x2={HW_L + 62} y1={laneY(6) - 34} y2={laneY(1) + 34} stroke="#e6dccb" strokeOpacity={0.55} strokeWidth={4} />
        <line x1={LINE_X} x2={LINE_X} y1={laneY(6) - 40} y2={laneY(1) + 40} stroke={BRASS_HI} strokeWidth={4} style={{ filter: 'drop-shadow(0 0 10px rgba(235,203,146,.7))' }} />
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
              background: playing ? '#2a1a0c' : '#1d1109', boxShadow: playing ? `inset 0 0 0 3px ${BRASS_HI}, 0 0 22px -4px rgba(235,203,146,.6)` : 'inset 0 0 0 2px rgba(240,220,180,.28)',
              opacity: passed ? 0.25 : n.grace ? 0.75 : 1 }}>
              <span style={{ font: '700 44px/1 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM }}><Name ar={n.name_ar} k={0.36} lift={0.08} /></span>
              <span style={{ width: 38, height: 38, borderRadius: 19, display: 'grid', placeItems: 'center', font: '700 26px/1 "Noto Naskh Arabic"',
                background: n.finger ? (playing ? PEARL1 : 'rgba(246,239,228,.82)') : 'transparent', color: n.finger ? '#0f0c0a' : CREAM, boxShadow: n.finger ? 'none' : `inset 0 0 0 2px ${MUTED}` }}>{n.finger ? AD(n.finger) : '٠'}</span>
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
      <div style={{ font: '700 150px/1.3 Amiri', color: PEARL, textShadow: `0 0 50px rgba(235,203,146,${(glow * 0.6).toFixed(3)})` }}><Name ar={cur.name_ar} k={0.3} top="30%" lift={0.22} /></div>
      <div style={{ font: '700 42px/1.2 "Noto Naskh Arabic"', color: CREAM }}>
        <span style={{ color: PEARL2 }}>الوتر {AD(cur.string)}</span><Bar />{FINGER_LABEL[cur.finger]}
      </div>
    </div>
  );
};

// ---- the final template: the phrase map. Every place the current line uses (string + finger, the open strings at the
// nut) as a thin hollow warm-gold ring with its faint finger number, so the hand shape of the phrase is always in view.
// The place being played is the lit dot (drawn by Strings, instantly); its ring steps aside and comes back as it ends. ----
const MAP_RING = 'rgba(240, 220, 180, 0.15)'; // the owner: the rings distracted at 0.28; now a hint only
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
            <text y={9} textAnchor="middle" fill="rgba(240, 220, 180, 0.22)" style={{ font: '700 24px "Noto Naskh Arabic"' }}>{AD(n.finger)}</text>
          </g>
        );
      }))}
    </svg>
  );
};

// ---- the final template's note strip (owner, 2026-12-14: a strip that slides on every note "snaps" and is too fast to
// read in this song's quick runs). The cards stand still in small sets (a line of the song, cut into sets of up to 4,
// even sizes); a repeated pick is ONE card whose arrows light one by one; only the gold highlight moves, card to card.
// When a set is done, the next set slides in once: a soft 0-to-100 ease-in-out of 0.5 s, finishing as its first note
// sounds. About 6 slides in 12 s instead of 40. ----
const PCARD_W = 154, PCARD_H = 278, PGAP = 22, P_Y = 1130, P_TURN = 0.7;
type Group = { notes: Note[]; first: Note };
const pagesOf = (notes: Note[]) => {
  const lines = new Map<number, Group[]>();
  for (const n of notes) {
    const gs = lines.get(n.line) ?? []; lines.set(n.line, gs);
    const last = gs[gs.length - 1];
    if (last && last.first.group === n.group) last.notes.push(n);
    else gs.push({ notes: [n], first: n });
  }
  const pages: Group[][] = [];
  for (const gs of lines.values()) {
    const k = Math.ceil(gs.length / 4), size = Math.ceil(gs.length / k);
    for (let i = 0; i < gs.length; i += size) pages.push(gs.slice(i, i + size));
  }
  return pages;
};
export const PagedLane: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { t, ci, frame, fps } = useNow(notes);
  const before = frame < onsetFrame(notes[0], fps);
  const pages = React.useMemo(() => pagesOf(notes), [notes]);
  // one turn per page change, always a full soft P_TURN: it ends as the new page's first note sounds when there is time,
  // else it starts just after the old page's last card lit and ends a little after (the new card lights while it settles)
  const turns = React.useMemo(() => {
    const out: number[] = []; let prevEnd = -Infinity;
    for (let b = 0; b + 1 < pages.length; b++) {
      const t0 = pages[b + 1][0].first.t_on, lastOn = pages[b][pages[b].length - 1].first.t_on;
      const s0 = Math.max(lastOn + 0.08, t0 - P_TURN, prevEnd);
      out.push(s0); prevEnd = s0 + P_TURN;
    }
    return out;
  }, [pages]);
  let pi = 0, turn = 0;
  for (let b = 0; b < turns.length; b++) {
    if (t >= turns[b] + P_TURN) pi = b + 1;
    else if (t >= turns[b]) { pi = b; turn = Easing.inOut(Easing.sin)((t - turns[b]) / P_TURN); break; }
    else break;
  }
  const cur = notes[ci];
  const pageW = (p: Group[]) => p.length * PCARD_W + (p.length - 1) * PGAP;
  const render = (p: Group[], dx: number, op: number, incoming: boolean) => {
    const w = pageW(p), right = SAFE_L + SAFE_W / 2 + w / 2; // the set is centred; its first card on the right (RTL)
    const cg = before ? -1 : p.findIndex((g) => g.notes.some((n) => n.i === cur.i));
    const curBeforePage = !before && cur.t_on < p[0].first.t_on;
    const cardX = (j: number) => right - (j + 1) * PCARD_W - j * PGAP + dx;
    // the gold frame GLIDES from the card just played to the one now (a soft 0-to-100 sine, mostly there by the onset),
    // so the eye is led from card to card instead of seeing it jump; on a new set it appears with the set
    let frameEl: React.ReactNode = null;
    if (cg >= 0) {
      const ci0 = notes.findIndex((m) => m.i === cur.i), prev = notes[ci0 - 1];
      const pg = prev ? p.findIndex((g) => g.notes.some((m) => m.i === prev.i)) : -1;
      let fx = cardX(cg);
      if (pg >= 0 && pg !== cg) {
        const D = Math.min(0.32, 0.9 * (cur.t_on - prev.t_on)), a = (t - (cur.t_on - 0.12)) / D;
        fx = cardX(pg) + (cardX(cg) - cardX(pg)) * Easing.inOut(Easing.sin)(Math.max(0, Math.min(1, a)));
      }
      frameEl = <div key="frame" style={{ position: 'absolute', left: fx - 4, top: P_Y - 8, width: PCARD_W + 8, height: PCARD_H + 8, borderRadius: 34, opacity: op,
        background: 'rgba(235,203,146,.05)', boxShadow: `inset 0 0 0 3px ${BRASS_HI}, 0 0 26px -2px rgba(235,203,146,.45)`, pointerEvents: 'none' }} />;
    }
    return [...p.map((g, j) => {
      const x = cardX(j);
      const playing = cg === j;
      const played = cg >= 0 ? j < cg : !curBeforePage && !before && !incoming;
      const isNext = cg >= 0 ? j === cg + 1 : (before || curBeforePage) && j === 0;
      const n = g.first;
      const pickNow = playing ? g.notes.findIndex((m) => m.i === cur.i) : -1;
      return (
        <div key={`${n.i}`} style={{ position: 'absolute', left: x, top: P_Y - 4, width: PCARD_W, opacity: op * (played ? 0.35 : 1) }}>
          {isNext && <div style={{ position: 'absolute', top: -46, width: PCARD_W, textAlign: 'center', font: '700 34px/1 "Noto Naskh Arabic"', color: PEARL2 }}>التالي</div>}
          <div style={{ height: PCARD_H, boxSizing: 'border-box', borderRadius: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20, gap: 16, direction: 'rtl',
            background: '#1a1511', boxShadow: isNext ? 'inset 0 0 0 2px rgba(240,220,180,.35)' : 'none' }}>
            <div style={{ font: '700 68px/1.05 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM, whiteSpace: 'nowrap' }}><Name ar={n.name_ar} k={0.32} /></div>
            <span style={{ font: '700 36px/1 "Noto Naskh Arabic"', color: playing ? PEARL1 : CREAM }}>وتر {AD(n.string)}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, direction: 'rtl' }}>
              <span style={{ width: 52, height: 52, borderRadius: 26, display: 'grid', placeItems: 'center', font: '700 34px/1 "Noto Naskh Arabic"',
                background: n.finger ? (playing ? PEARL1 : 'rgba(246,239,228,.82)') : 'transparent', color: n.finger ? '#0f0c0a' : CREAM, boxShadow: n.finger ? 'none' : `inset 0 0 0 2px ${MUTED}` }}>{n.finger ? AD(n.finger) : '٠'}</span>
              <span style={{ display: 'flex', direction: 'ltr', font: '700 38px/1 Archivo', letterSpacing: g.notes.length > 3 ? '-0.06em' : 0 }}>
                {g.notes.slice(0, 6).map((m, q) => <span key={q} style={{ color: playing && q === pickNow ? BRASS_HI : playing && q < pickNow ? 'rgba(235,203,146,.55)' : MUTED }}>{m.risha === 'down' ? '↓' : '↑'}</span>)}
              </span>
            </div>
            {n.octave && <span style={{ position: 'absolute', top: -14, right: 10, font: '700 22px/1 "Noto Naskh Arabic"', color: PEARL2 }}>{n.octave}</span>}
          </div>
        </div>
      );
    }), frameEl]; // the frame is drawn over the cards (it passes over them as it glides)
  };
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* the old set leaves first (fades in the first 45 %), the new one arrives after (from 35 %): they barely overlap */}
      {render(pages[pi], 70 * turn, 1 - Easing.inOut(Easing.sin)(Math.min(1, turn / 0.45)), false)}
      {turn > 0.35 && pages[pi + 1] && render(pages[pi + 1], -90 * (1 - turn), Easing.inOut(Easing.sin)(Math.min(1, (turn - 0.35) / 0.65)), true)}
    </div>
  );
};

// ---- the final template's card bar: PHRASE PAGES (owner, 2026-12-15, after the critique: "detect the phrase, split them
// into cleaner parts, 3-5 cards"). tools/tiktok/notes_export.mjs decides the cards (a note picked again is ONE card; two
// identical neighbours join into one ×N card) and the pages (3, 4 or 5 cards, broken at the music's rests and line ends,
// a repeated motif shown as the same page again, every page on screen at least 1.2 s, the last page 3 cards or more).
// Read right to left; the cards never move, only the gold frame steps from card to card; just BEFORE a page's first note
// the bar swaps to the next page in ONE frame (no fade: owner, 2026-12-15, a transition "feels like a note playing").
// Every page is centred. No half-shown cards. Placement (owner, 2026-12-15, from TikTok's own upload preview): y 1343-1613
// (72 px above a two-line caption, which starts at y ~1689), inside x 235-845, clear of the button rail on both sides. ----
const B_H = 270, B_Y = 1343, BAR_L = 180, BAR_R = 900;
// card width and gap by page size: 3-4 cards 142 px (14 apart), 5 cards 112 px (12 apart): the row always fits x 235-845
const sizeOf = (count: number) => (count >= 6 ? { w: 96, gap: 8, name: 50 } : count >= 5 ? { w: 112, gap: 12, name: 58 } : { w: 142, gap: 14, name: 68 }); // 6: a carried page only
const B_W = 142, B_GAP = 14; // the scroll bar's card
// the gold frame (3 px cream-gold, glow). A switch is a ~0.1 s crossfade (owner, 2026-12-14: "instantaneous more but
// smooth"): the old frame fades out where it is while the new one fades in on the new card with a small settle (1.04 -> 1)
const FRAME_X = 0.1;
const goldFrame = (key: string, x: number, op: number, settle: number, pulse: number, w = B_W) => (
  <div key={key} style={{ position: 'absolute', left: x - 4, top: B_Y - 4, width: w + 8, height: B_H + 8, borderRadius: 34, opacity: op,
    scale: `${(1 + 0.04 * (1 - settle)).toFixed(4)}`, background: 'rgba(235,203,146,.05)',
    boxShadow: `inset 0 0 0 3px ${BRASS_HI}, 0 0 ${(24 + 18 * pulse).toFixed(1)}px -2px rgba(235,203,146,${(0.45 + 0.3 * pulse).toFixed(3)})` }} />
);
// the cards of a lesson: notes_export's `card` (older data: the app's `group`); the pages: its `page` (older data: 4 a page)
export const cardsOf = (notes: Note[]) => {
  const out: Note[][] = [];
  for (const n of notes) { const last = out[out.length - 1]; const k = (m: Note) => m.card ?? m.group; if (last && k(last[0]) === k(n)) last.push(n); else out.push([n]); }
  return out;
};
export const phrasePages = (cards: Note[][]) => {
  const out: Note[][][] = [];
  cards.forEach((c, k) => { const p = c[0].page ?? Math.floor(k / 4); (out[p] ||= []).push(c); });
  return out.filter(Boolean);
};
// state 'now': the card sounding; 'played': it KEEPS its gold (owner, 2026-12-14: don't fade the notes already played);
// 'later': cream. pulse (1 -> 0 over 0.22 s after each pick): the finger badge pulses on every press, so a repeated note
// shows each pick. No risha arrow (owner, 2026-12-15: "remove the pluck arrows").
export let COUNT_STYLE: 'dots' | 'badge' | 'big' | 'counter' = 'badge'; // the owner's pick (2026-12-14): the corner badge
export const setCountStyle = (c: typeof COUNT_STYLE) => { COUNT_STYLE = c; };
const groupCard = (g: Note[], x: number, op: number, state: 'now' | 'played' | 'later', key: string, curNote: Note, pulse = 0, w = B_W, nameSize = 68) => {
    const n = g[0], q = state === 'now' ? g.findIndex((m) => m.i === curNote.i) : -1;
    // cards still to come are plain cream; the playing and played cards are cream-gold (owner, 2026-12-15, after trying one
    // tone for all: "I like the cards yet to come plain cream, it was clean")
    const lit = state !== 'later';
    return (
      <div key={key} style={{ position: 'absolute', left: x, top: B_Y, width: w, height: B_H, opacity: op }}>
        <div style={{ width: w, height: B_H, boxSizing: 'border-box', borderRadius: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', paddingTop: n.octave ? 40 : 30, gap: n.octave ? 12 : 16, direction: 'rtl', // a low note's name sits 10 px lower, clear of «قرار» (it ran into لا♭)
          background: state === 'later' ? '#1a1511' : '#221b15' }}>
          <div style={{ font: `700 ${nameSize}px/1.05 "Noto Naskh Arabic"`, color: state === 'now' ? PEARL1 : CREAM, whiteSpace: 'nowrap', position: 'relative' }}><Name ar={n.name_ar} k={0.32} />
            {g.length > 1 && COUNT_STYLE === 'big' && <bdi dir="ltr" style={{ position: 'absolute', left: '100%', top: '0.32em', marginLeft: 6, font: '700 34px/1 "Noto Naskh Arabic"', color: lit ? BRASS_HI : 'rgba(246,239,228,.7)' }}>×{AD(g.length)}</bdi>}
          </div>
          <span style={{ font: `700 ${w < 130 ? 32 : 36}px/1 "Noto Naskh Arabic"`, color: lit ? PEARL2 : CREAM }}>وتر {AD(n.string)}</span>
          <span style={{ width: 56, height: 56, borderRadius: 28, display: 'grid', placeItems: 'center', font: '700 36px/1 "Noto Naskh Arabic"',
            scale: `${(1 + 0.14 * pulse).toFixed(4)}`,
            background: n.finger ? (lit ? BRASS_HI : 'rgba(246,239,228,.82)') : 'transparent', color: n.finger ? '#0f0c0a' : CREAM,
            boxShadow: `${n.finger ? '' : `inset 0 0 0 2px ${lit ? BRASS_HI : MUTED}, `}0 0 ${(18 * pulse).toFixed(1)}px rgba(235,203,146,${(0.9 * pulse).toFixed(3)})` }}>{n.finger ? AD(n.finger) : '٠'}</span>
          {g.length > 1 && COUNT_STYLE === 'badge' && (
            // a solid ebony pill with a cream-gold edge and «×٤», held off the card's frame by a ring of background
            // (critique 2026-12-15: on the playing card it read gold on gold), so it reads on the frame, card and ground
            <div dir="ltr" style={{ position: 'absolute', top: -24, left: w < 130 ? -8 : -20, height: 52, padding: '0 16px', borderRadius: 26, display: 'flex', alignItems: 'center', gap: 3,
              background: '#0f0c0a', boxShadow: `0 0 0 5px #0f0c0a, inset 0 0 0 2.5px ${lit ? BRASS_HI : 'rgba(230,220,203,.7)'}, 0 4px 12px rgba(0,0,0,.55)`, color: lit ? PEARL1 : CREAM }}>
              <span style={{ font: '700 26px/1 Archivo' }}>×</span><span style={{ font: '700 34px/1.25 "Noto Naskh Arabic"', paddingTop: 2 }}>{AD(g.length)}</span>
            </div>
          )}
          {g.length > 1 && COUNT_STYLE === 'counter' && (
            <bdi dir="rtl" style={{ font: '700 30px/1 "Noto Naskh Arabic"', color: lit ? BRASS_HI : 'rgba(246,239,228,.6)', padding: '6px 14px 9px', borderRadius: 16,
              background: lit ? 'rgba(235,203,146,.14)' : 'rgba(246,239,228,.07)' }}>{AD(state === 'now' ? q + 1 : state === 'played' ? g.length : 0)} من {AD(g.length)}</bdi>
          )}
          {g.length > 1 && COUNT_STYLE !== 'counter' && (
            // one dot per pick, 14 px (critique 2026-12-15: 11 px was too small to count on a phone)
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, direction: 'rtl' }}>
              {COUNT_STYLE === 'dots' && <bdi dir="ltr" style={{ font: '700 26px/1 "Noto Naskh Arabic"', color: lit ? 'rgba(240,220,180,.9)' : 'rgba(246,239,228,.45)', marginInlineEnd: 4 }}>×{AD(g.length)}</bdi>}
              {g.map((m, r) => {
                const on = state === 'played' || (state === 'now' && r <= q);
                return <span key={r} style={{ width: 14, height: 14, borderRadius: 7, background: on ? BRASS_HI : 'rgba(246,239,228,.3)',
                  scale: state === 'now' && r === q ? `${(1 + 0.45 * pulse).toFixed(3)}` : '1',
                  boxShadow: state === 'now' && r === q ? `0 0 ${(6 + 8 * pulse).toFixed(1)}px rgba(235,203,146,.8)` : 'none' }} />;
              })}
            </div>
          )}
          {n.octave && <span style={{ position: 'absolute', top: 3, right: 14, font: '700 25px/1 "Noto Naskh Arabic"', color: PEARL2 }}>{n.octave}</span>}
        </div>
      </div>
    );
  };

// the tail (owner, 2026-12-15: a clean loop): in the last LOOP_S of the video (timeline.ts) the bar shows page 1 again,
// unlit, and the header grows back, so the last frame looks like frame 0 and the restart does not jump
export const FourCardBar: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { t, ci, frame, fps } = useNow(notes);
  const { durationInFrames } = useVideoConfig();
  const tail = inTail(frame, fps, durationInFrames);
  const before = frame < onsetFrame(notes[0], fps);
  const cards = React.useMemo(() => cardsOf(notes), [notes]);
  const pages = React.useMemo(() => phrasePages(cards), [cards]);
  const gi = before || tail ? -1 : cards.findIndex((g) => g.some((n) => n.i === notes[ci].i));
  // the page swap: INSTANT, a hard cut in one frame, just before the next page's first note, never before the page's last
  // card has been lit for 0.08 s (its first pick)
  // CARRY (critique round 3, a sample for the owner): where the music has no gap of 0.33 s before a page, the next page
  // comes 0.25 s early anyway and keeps the card still sounding as its first card, so no card is off screen while it
  // plays and the learner still reads the new phrase ahead
  const tight = (b: number) => pages[b + 1][0][0].t_on - pages[b][pages[b].length - 1].slice(-1)[0].t_on < 0.33;
  const turnAt = (b: number) => {
    const last = pages[b][pages[b].length - 1], t4 = last[last.length - 1].t_on, t5 = pages[b + 1][0][0].t_on;
    if (OPTS.carry && tight(b)) return Math.max(last[0].t_on + 0.04, t5 - 0.25);
    return Math.max(t4 + 0.08, t5 - 0.25); // 0.25 s ahead when the gap allows it (pages are chosen so it does)
  };
  let pi = 0;
  if (!tail) for (let b = 0; b + 1 < pages.length; b++) { if (t >= turnAt(b)) pi = b + 1; else break; }
  const carried = OPTS.carry && pi > 0 && tight(pi - 1) ? pages[pi - 1][pages[pi - 1].length - 1] : null;
  const firstOf = (p: number) => pages.slice(0, p).reduce((a, pg) => a + pg.length, 0);
  const pulse = before || tail ? 0 : Math.max(0, 1 - (t - notes[ci].t_on) / 0.22);
  const pg = carried ? [carried, ...pages[pi]] : pages[pi];
  const off = carried ? 1 : 0; // the carried card sits first (on the right)
  const { w, gap, name } = sizeOf(pg.length);
  const right = 540 + (pg.length * w + (pg.length - 1) * gap) / 2; // the row centred, whatever its size
  const cardX = (j: number) => right - (j + 1) * w - j * gap; // card 1 on the right
  const out: React.ReactNode[] = [];
  const frames: React.ReactNode[] = []; // drawn first, so a card's ×N badge sits on top of the frame (critique round 2)
  pg.forEach((g, j) => {
    const k = firstOf(pi) + j - off;
    const state = gi < 0 ? 'later' : k === gi ? 'now' : k < gi ? 'played' : 'later';
    out.push(groupCard(g, cardX(j), 1, state, `c${k}`, notes[ci], state === 'now' ? pulse : 0, w, name));
  });
  // the gold frame: on the card sounding now, moved exactly on its first pick's onset frame, never ahead of the sound
  const j = gi - firstOf(pi) + off;
  if (gi >= 0 && j >= 0 && j < pg.length) {
    // the very first card is framed from frame 0 (critique 2026-12-15: frame 0 fully lit); later cards crossfade 0.1 s
    const k = gi === 0 ? 1 : Easing.out(Easing.cubic)(Math.max(0, Math.min(1, (t - cards[gi][0].t_on) / FRAME_X)));
    if (j > 0 && k < 1) frames.push(goldFrame(`fo${pi}`, cardX(j - 1), 1 - k, 1, 0, w));
    frames.push(goldFrame(`fr${pi}`, cardX(j), k, k, pulse, w));
  }
  return <div style={{ position: 'absolute', inset: 0 }}>{frames}{out}</div>;
};

// ---- the next note's place on the neck, lit a little ahead (the owner: so the finger knows where to land on a page flip):
// a clear gold ring at the next place while the current note sounds; stronger while on a page's last card ----
export const NextDot: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { ci, frame, fps, t } = useNow(notes);
  const before = frame < onsetFrame(notes[0], fps);
  const cur = notes[ci], next = before ? notes[0] : notes[ci + 1];
  if (!next) return null;
  const at = (n: Note) => (n.finger ? { x: pressX(n), y: courseY(n.string, pressX(n)) } : { x: NUT_X + 22, y: courseY(n.string, NUT_X) });
  const a = at(next), c = at(cur);
  if (!before && Math.abs(a.x - c.x) < 1 && Math.abs(a.y - c.y) < 1) return null; // the same place: the lit dot shows it
  const lastOfPage = !before && next.page != null && cur.page != null ? next.page !== cur.page : !before && ci % 4 === 3;
  const span = Math.max(0.05, next.t_on - cur.t_on), into = before ? 1 : Math.min(1, (t - cur.t_on) / Math.min(0.25, span));
  const op = (lastOfPage ? 0.8 : 0.5) * into;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <g opacity={op} transform={`translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`}>
        <circle r={22} fill="rgba(21,12,6,.55)" stroke="#F0DCB4" strokeWidth={lastOfPage ? 3 : 2.5} />
        <text y={9} textAnchor="middle" fill="#F0DCB4" style={{ font: '700 26px "Noto Naskh Arabic"' }}>{AD(next.finger)}</text>
      </g>
    </svg>
  );
};

// ---- the card bar for SLOW songs (owner, 2026-12-14: "with slow notes there should be gradual scrolling; for songs that
// are fast the 4 notes; no mix between them"). The same cards, the gold frame fixed in the right-hand slot; the row
// glides gradually, a soft 0-to-100 sine that STARTS on each card's first onset (never before its sound: the gold slot
// always shows the string being played). Played cards slide out to the right and fade; three next cards wait on the left. ----
export const ScrollBar: React.FC<{ notes: Note[] }> = ({ notes }) => {
  const { t, ci, frame, fps } = useNow(notes);
  const before = frame < onsetFrame(notes[0], fps);
  const groups = React.useMemo(() => cardsOf(notes), [notes]);
  const gi = before ? -1 : groups.findIndex((g) => g.some((n) => n.i === notes[ci].i));
  // CONSTANT SCROLL (owner, 2026-12-14: "constant, not stopping, keep going, not choppy"): the row moves at ONE speed for
  // the whole video. Cards are placed by time, so each reaches the reading place (the centre of the row) exactly as it
  // sounds and keeps going right; the speed is the slowest that keeps the closest two cards apart (200-360 px/s).
  const firsts = groups.map((g) => g[0].t_on);
  const minGap = Math.max(0.1, Math.min(...firsts.slice(1).map((x, k) => x - firsts[k]), 9));
  const V = Math.max(200, Math.min(360, (B_W + B_GAP + 10) / minGap));
  const X0 = 540 - B_W / 2; // the reading place: a card is here on its onset
  const pulse = before ? 0 : Math.max(0, 1 - (t - notes[ci].t_on) / 0.22);
  const out: React.ReactNode[] = [];
  let frameX: number | null = null;
  groups.forEach((g, k) => {
    const x = X0 + (t - g[0].t_on) * V;
    if (x < BAR_L - B_W || x > BAR_R) return;
    // soft edges: cards come in on the left and leave on the right inside the centre 80 %
    const edge = Math.max(0, Math.min(1, (x - BAR_L) / (B_W * 0.6))) * Math.max(0, Math.min(1, (BAR_R - B_W - x) / (B_W * 0.6) + 1));
    const state = before || gi < 0 ? 'later' : k === gi ? 'now' : k < gi ? 'played' : 'later';
    if (state === 'now') frameX = x;
    out.push(groupCard(g, x, edge, state, `s${k}`, notes[ci], state === 'now' ? pulse : 0));
  });
  if (frameX != null && gi >= 0) {
    const k = Easing.out(Easing.cubic)(Math.max(0, Math.min(1, (t - groups[gi][0].t_on) / FRAME_X)));
    if (gi > 0 && k < 1) out.push(goldFrame('fo', X0 + (t - groups[gi - 1][0].t_on) * V, 1 - k, 1, 0));
    out.push(goldFrame('fr', frameX, k, k, pulse));
  }
  return <div style={{ position: 'absolute', inset: 0 }}>{out}</div>;
};

// slow or fast: the median time between cards; 0.5 s or more is slow (the app's teaching versions are about 0.7 s, its
// real recordings 0.2-0.4 s). One mode for the whole video.
export const barModeOf = (notes: Note[]) => {
  const firsts: number[] = [];
  notes.forEach((n, k) => { if (k === 0 || (notes[k - 1].card ?? notes[k - 1].group) !== (n.card ?? n.group)) firsts.push(n.t_on); });
  const gaps = firsts.slice(1).map((x, k) => x - firsts[k]).sort((a, b) => a - b);
  // and EVERY gap must leave room for a whole card: the row moves at most 360 px/s, so two cards closer than
  // (B_W + B_GAP + 10) / 360 = 0.46 s overlap (owner, 2026-12-15, draft 07: the median alone let 8 of 21 cards overlap)
  return (gaps[gaps.length >> 1] ?? 1) >= 0.5 && (gaps[0] ?? 1) >= (B_W + B_GAP + 10) / 360 ? 'scroll' : 'pages';
};
