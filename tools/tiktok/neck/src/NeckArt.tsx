// The still parts of the neck: soundboard, fingerboard with grain and edge binding, the bone nut, the pegbox and its
// pegs, the beginner's position lines. Nothing here moves, so it never reads the frame.
import React from 'react';
import { boardBottom, boardTop, CENTER_Y, COURSE_COLOR, END_X, JOINT_MM, NUT_X, pressMm, xOfMm, courseY, AD } from './geometry';

const JOINT_X = xOfMm(JOINT_MM);

const boardPath = () => {
  const x0 = NUT_X - 2, x1 = JOINT_X + 26; // the fingerboard runs a little onto the soundboard
  return `M${x0} ${boardTop(x0)} L${x1} ${boardTop(x1)} Q${x1 + 14} ${CENTER_Y} ${x1} ${boardBottom(x1)} L${x0} ${boardBottom(x0)} Z`;
};

// the body's edge where the neck joins it: a wide circle (an oud's bowl is about 36 cm across), nearly upright here
const bodyEdge = () => {
  const R = 720, pts: string[] = [];
  for (let k = 0; k <= 24; k++) { const dy = -300 + (600 * k) / 24; pts.push(`${(JOINT_X - 2 + (dy * dy) / (2 * R)).toFixed(1)} ${(CENTER_Y + dy).toFixed(1)}`); }
  return 'M' + pts.join(' L');
};

export const NeckArt: React.FC<{ litSemis?: number | null }> = React.memo(() => {
  const top0 = boardTop(NUT_X), bot0 = boardBottom(NUT_X);
  const pegs = [0, 1, 2, 3, 4, 5];
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="fadeR" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset={(830 / 1080).toFixed(3)} stopColor="#fff" />
          <stop offset={(END_X / 1080).toFixed(3)} stopColor="#000" />
        </linearGradient>
        <mask id="fadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920">
          <rect width="1080" height="1920" fill="url(#fadeR)" />
        </mask>
        {/* rosewood-walnut fingerboard: lit from above, darker under */}
        <linearGradient id="board" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a4426" />
          <stop offset=".18" stopColor="#4e301a" />
          <stop offset=".75" stopColor="#3a2312" />
          <stop offset="1" stopColor="#241409" />
        </linearGradient>
        <linearGradient id="boardSheen" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".35" />
          <stop offset=".25" stopColor="#fff" stopOpacity="0" />
          <stop offset=".6" stopColor="#ffdcae" stopOpacity=".07" />
          <stop offset="1" stopColor="#000" stopOpacity=".1" />
        </linearGradient>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0016 0.16" numOctaves="5" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.04  0 0 0 0 0.015  0 0 0 2.2 -0.95" />
        </filter>
        <filter id="grainLight" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0025 0.32" numOctaves="3" seed="3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.36  0 0 0 0 0.18  0 0 0 1.6 -0.78" />
        </filter>
        <clipPath id="boardClip"><path d={boardPath()} /></clipPath>
        <radialGradient id="spruce" cx=".1" cy=".5" r=".9">
          <stop offset="0" stopColor="#b98d55" />
          <stop offset=".5" stopColor="#8f6636" />
          <stop offset="1" stopColor="#4a3018" />
        </radialGradient>
        <linearGradient id="nut" x1="0" x2="1">
          <stop offset="0" stopColor="#bfae8f" />
          <stop offset=".45" stopColor="#f7efdd" />
          <stop offset="1" stopColor="#cdbb98" />
        </linearGradient>
        <linearGradient id="pegbox" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a2c16" />
          <stop offset=".5" stopColor="#2e1a0c" />
          <stop offset="1" stopColor="#1b0f06" />
        </linearGradient>
        <linearGradient id="peg" x1="0" x2="1">
          <stop offset="0" stopColor="#2a170a" />
          <stop offset=".4" stopColor="#7b5130" />
          <stop offset=".6" stopColor="#5d3a1f" />
          <stop offset="1" stopColor="#1e1007" />
        </linearGradient>
        <radialGradient id="light" cx=".42" cy=".52" r=".55">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity=".16" />
          <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
        </radialGradient>
        <filter id="shadow" x="-10%" y="-30%" width="120%" height="160%">
          <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#000" floodOpacity=".75" />
        </filter>
      </defs>
      {/* a warm key light behind the neck */}
      <rect x="0" y="560" width="1080" height="900" fill="url(#light)" />
      <g mask="url(#fadeMask)">
        {/* soundboard: the body's shoulders open out past the joint */}
        <path d={bodyEdge() + ` L1080 ${CENTER_Y + 300} L1080 ${CENTER_Y - 300} Z`} fill="url(#spruce)" filter="url(#shadow)" />
        <path d={bodyEdge()} fill="none" stroke="#2a170a" strokeWidth="6" />
        {/* the fingerboard */}
        <g filter="url(#shadow)"><path d={boardPath()} fill="url(#board)" /></g>
        <g clipPath="url(#boardClip)">
          <rect x={NUT_X - 4} y={top0 - 40} width={JOINT_X - NUT_X + 60} height={bot0 - top0 + 120} filter="url(#grain)" />
          <rect x={NUT_X - 4} y={top0 - 40} width={JOINT_X - NUT_X + 60} height={bot0 - top0 + 120} filter="url(#grainLight)" opacity=".5" />
          <path d={boardPath()} fill="url(#boardSheen)" />
          {/* the edge binding, lit on top */}
          <path d={`M${NUT_X} ${boardTop(NUT_X) + 2} L${JOINT_X + 26} ${boardTop(JOINT_X + 26) + 2}`} stroke="#d9b98a" strokeOpacity=".55" strokeWidth="3" />
          <path d={`M${NUT_X} ${boardBottom(NUT_X) - 2} L${JOINT_X + 26} ${boardBottom(JOINT_X + 26) - 2}`} stroke="#000" strokeOpacity=".45" strokeWidth="4" />
        </g>
        {/* beginner's position lines (the tapes a teacher puts on a fretless neck): one per half step */}
        {[1, 2, 3, 4, 5].map((s) => {
          const x = xOfMm(pressMm(s));
          return <line key={s} x1={x} x2={x} y1={boardTop(x) + 6} y2={boardBottom(x) - 6} stroke="#f6e7cf" strokeOpacity=".13" strokeWidth="2" strokeDasharray="5 7" />;
        })}
      </g>
      {/* pegbox: the head, seen from above, with its pegs */}
      <rect x={58} y={top0 - 10} width={NUT_X - 62} height={bot0 - top0 + 20} rx={14} fill="url(#pegbox)" filter="url(#shadow)" />
      <rect x={64} y={top0 - 4} width={NUT_X - 74} height={bot0 - top0 + 8} rx={10} fill="#120904" opacity=".55" />
      {pegs.map((k) => (
        <g key={'t' + k}>
          <rect x={72 + k * 16} y={top0 - 40} width={9} height={34} rx={4} fill="url(#peg)" />
          <ellipse cx={76.5 + k * 16} cy={top0 - 44} rx={8} ry={9} fill="url(#peg)" stroke="#120904" strokeWidth={1.5} />
          {k < 5 && <rect x={80 + k * 16} y={bot0 + 6} width={9} height={34} rx={4} fill="url(#peg)" />}
          {k < 5 && <ellipse cx={84.5 + k * 16} cy={bot0 + 44} rx={8} ry={9} fill="url(#peg)" stroke="#120904" strokeWidth={1.5} />}
        </g>
      ))}
      {/* the bone nut */}
      <rect x={NUT_X - 12} y={top0 - 6} width={13} height={bot0 - top0 + 12} rx={3} fill="url(#nut)" />
      {/* course numbers, each in its colour */}
      {[1, 2, 3, 4, 5, 6].map((c) => (
        <g key={'n' + c}>
          <circle cx={112} cy={courseY(c, NUT_X)} r={22} fill="#120904" stroke={COURSE_COLOR[c]} strokeWidth={3} />
          <text x={112} y={courseY(c, NUT_X) + 11} textAnchor="middle" fill={COURSE_COLOR[c]} style={{ font: '700 30px "Noto Naskh Arabic"' }}>{AD(c)}</text>
        </g>
      ))}
    </svg>
  );
});
