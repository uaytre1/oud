// The still parts of the neck, drawn like the app's neck (js/app.js neckSVG, style.css): a plain wood fingerboard lit
// toward the body, a simple pegbox, the nut, the beginner's position lines (one per half step), the string numbers.
import React from 'react';
import { AD, boardBottom, boardTop, END_X, NUT_X, pressMm, xOfMm, courseY } from './geometry';

const X1 = END_X + 40; // the board runs on past the safe edge; faded out by the mask
export type Look = 'A' | 'B' | 'C' | 'D';
// A: the app's wood. B: ebony, the darkest and most minimal. C: flat lines, like the website's cards. D: A as a close-up.
export const NeckArt: React.FC<{ look: Look }> = React.memo(({ look }) => {
  const t0 = boardTop(NUT_X), b0 = boardBottom(NUT_X);
  const board = `M${NUT_X - 2} ${t0} L${X1} ${boardTop(X1)} L${X1} ${boardBottom(X1)} L${NUT_X - 2} ${b0} Z`;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="fadeR" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" /><stop offset={(840 / 1080).toFixed(3)} stopColor="#fff" /><stop offset={(END_X / 1080).toFixed(3)} stopColor="#000" />
        </linearGradient>
        <mask id="fadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><rect width="1080" height="1920" fill="url(#fadeR)" /></mask>
        {/* the app's wood: #5a3519 -> #6e4527 -> #b98a55 toward the body */}
        <linearGradient id="wood" x1="0" x2="1">
          <stop offset="0" stopColor="#5a3519" /><stop offset=".78" stopColor="#6e4527" /><stop offset="1" stopColor="#b98a55" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".10" /><stop offset=".12" stopColor="#fff" stopOpacity="0" />
          <stop offset=".8" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0018 0.11" numOctaves="4" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 1.6 -0.7" />
        </filter>
        <linearGradient id="ebony" x1="0" x2="1"><stop offset="0" stopColor="#1d1510" /><stop offset=".8" stopColor="#261c15" /><stop offset="1" stopColor="#3a2c20" /></linearGradient>
        <filter id="grainLight" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0018 0.12" numOctaves="4" seed="11" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 1.3 -0.75" />
        </filter>
        <clipPath id="boardClip"><path d={board} /></clipPath>
        <filter id="shadow" x="-10%" y="-40%" width="120%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="14" floodColor="#000" floodOpacity=".6" /></filter>
      </defs>
      <g mask="url(#fadeMask)">
        {look === 'C' ? (
          <path d={board} fill="rgba(246,231,207,.05)" stroke="rgba(246,231,207,.3)" strokeWidth={2} />
        ) : (
          <>
            <path d={board} fill={look === 'B' ? 'url(#ebony)' : 'url(#wood)'} filter="url(#shadow)" />
            <g clipPath="url(#boardClip)">
              <rect x={NUT_X} y={t0 - 60} width={X1 - NUT_X} height={b0 - t0 + 120} filter={look === 'B' ? 'url(#grainLight)' : 'url(#grain)'} opacity={look === 'B' ? 0.35 : 0.55} />
              <path d={board} fill="url(#shade)" />
              {look === 'B' && <path d={`M${NUT_X} ${t0 + 1.5} L${X1} ${boardTop(X1) + 1.5}`} stroke="#f2b24c" strokeOpacity=".35" strokeWidth={2} />}
            </g>
          </>
        )}
        {[1, 2, 3, 4, 5].map((s) => {
          const x = xOfMm(pressMm(s));
          return <line key={s} x1={x} x2={x} y1={boardTop(x) + 3} y2={boardBottom(x) - 3} stroke="#e6dccb" strokeOpacity=".2" strokeWidth="2" strokeDasharray="4 5" />;
        })}
      </g>
      {/* pegbox and nut, as the app draws them */}
      {look === 'C'
        ? <rect x={66} y={t0 - 14} width={NUT_X - 72} height={b0 - t0 + 28} rx={14} fill="none" stroke="rgba(246,231,207,.3)" strokeWidth={2} />
        : <rect x={66} y={t0 - 14} width={NUT_X - 72} height={b0 - t0 + 28} rx={14} fill={look === 'B' ? '#0d0907' : '#241c15'} filter="url(#shadow)" />}
      <rect x={NUT_X - 5} y={t0 - 1} width={6} height={b0 - t0 + 2} rx={2} fill="#e6dccb" opacity=".85" />
      {[1, 2, 3, 4, 5, 6].map((c) => (
        <text key={c} x={(66 + NUT_X - 6) / 2} y={courseY(c, NUT_X) + 9} textAnchor="middle" fill="#988b77" style={{ font: '700 25px "Noto Naskh Arabic"' }}>{AD(c)}</text>
      ))}
    </svg>
  );
});
