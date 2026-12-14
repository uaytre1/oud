// The still parts of the neck, in the app's own colours (style.css section 6: "the fingerboard is ebony with spruce
// strings"): the board, the pegbox, the nut, the beginner's position lines (one per half step), the string numbers.
// Six looks: A the app exactly (flat ebony, a hairline edge); B real ebony (fine grain, bone nut, binding, a soft key
// light); C the app's neck on a card like an app screen; D a close-up of A; E lines only (no board); F walnut.
import React from 'react';
import { AD, BOARD, BOARD_EDGE, boardBottom, boardTop, CARD2, END_X, NUT_X, PEG_CX, PEG_X0, pressMm, STRING, xOfMm, courseY } from './geometry';

export type Look = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'A2' | 'B2' | 'C2' | 'A3' | 'A3W';
const X1 = END_X + 40; // the board runs on past the safe edge; faded out by the mask

export const NeckArt: React.FC<{ look: Look }> = React.memo(({ look }) => {
  const t0 = boardTop(NUT_X), b0 = boardBottom(NUT_X);
  const board = `M${NUT_X - 2} ${t0} L${X1} ${boardTop(X1)} L${X1} ${boardBottom(X1)} L${NUT_X - 2} ${b0} Z`;
  const real = look === 'B' || look === 'F';
  const fill = look === 'F' ? 'url(#walnut)' : look === 'B' ? 'url(#ebony)' : BOARD;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="fadeR" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" /><stop offset={((END_X - 60) / 1080).toFixed(3)} stopColor="#fff" /><stop offset={(END_X / 1080).toFixed(3)} stopColor="#000" />
        </linearGradient>
        <mask id="fadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><rect width="1080" height="1920" fill="url(#fadeR)" /></mask>
        <linearGradient id="ebony" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1713" /><stop offset=".2" stopColor="#100c0a" /><stop offset="1" stopColor="#060504" />
        </linearGradient>
        <linearGradient id="walnut" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2d22" /><stop offset=".25" stopColor={CARD2} /><stop offset="1" stopColor="#17110d" />
        </linearGradient>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0016 0.13" numOctaves="4" seed="9" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.3  0 0 0 1.4 -0.78" />
        </filter>
        <linearGradient id="nut" x1="0" x2="1"><stop offset="0" stopColor="#c9bda6" /><stop offset=".5" stopColor="#f4ede0" /><stop offset="1" stopColor="#bfb29a" /></linearGradient>
        <clipPath id="boardClip"><path d={board} /></clipPath>
        <filter id="shadow" x="-10%" y="-40%" width="120%" height="180%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".7" /></filter>
      </defs>
      <g mask="url(#fadeMask)">
        {look !== 'E' && <path d={board} fill={fill} stroke="rgba(237,227,208,.10)" strokeWidth={1.5} filter={look === 'C' ? undefined : 'url(#shadow)'} />}
        {real && (
          <g clipPath="url(#boardClip)">
            <rect x={NUT_X} y={t0 - 60} width={X1 - NUT_X} height={b0 - t0 + 120} filter="url(#grain)" opacity={look === 'B' ? 0.22 : 0.4} />
            <path d={`M${NUT_X} ${t0 + 1.5} L${X1} ${boardTop(X1) + 1.5}`} stroke="#e9dcc4" strokeOpacity=".28" strokeWidth={2.5} />
            <path d={`M${NUT_X} ${b0 - 1.5} L${X1} ${boardBottom(X1) - 1.5}`} stroke="#000" strokeOpacity=".6" strokeWidth={3} />
          </g>
        )}
        {[1, 2, 3, 4, 5].map((s) => {
          const x = xOfMm(pressMm(s));
          return <line key={s} x1={x} x2={x} y1={boardTop(x) + 3} y2={boardBottom(x) - 3} stroke={STRING} strokeOpacity={look === 'E' ? 0.22 : 0.16} strokeWidth="2" strokeDasharray="4 6" />;
        })}
        {look === 'E' && <path d={`M${NUT_X} ${t0} L${X1} ${boardTop(X1)} M${NUT_X} ${b0} L${X1} ${boardBottom(X1)}`} stroke="rgba(237,227,208,.14)" strokeWidth={2} />}
      </g>
      {look === 'E'
        ? <rect x={PEG_X0 + 4} y={t0 - 14} width={NUT_X - PEG_X0 - 12} height={b0 - t0 + 28} rx={14} fill="none" stroke="rgba(237,227,208,.16)" strokeWidth={2} />
        : <rect x={PEG_X0} y={t0 - 14} width={NUT_X - PEG_X0 - 6} height={b0 - t0 + 28} rx={14} fill={BOARD_EDGE} />}
      <rect x={NUT_X - 5} y={t0 - 1} width={6} height={b0 - t0 + 2} rx={2} fill={real ? 'url(#nut)' : STRING} opacity={real ? 1 : 0.8} />
      {[1, 2, 3, 4, 5, 6].map((c) => (
        <text key={c} x={PEG_CX} y={courseY(c, NUT_X) + 13} textAnchor="middle" fill="#b9a98f" style={{ font: '700 38px "Noto Naskh Arabic"' }}>{AD(c)}</text>
      ))}
    </svg>
  );
});
