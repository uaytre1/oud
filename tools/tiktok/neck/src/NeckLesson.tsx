// One scene: the hook band, the note now, the neck, the note lane. Fonts are the app's own (fonts/, SIL OFL).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, staticFile } from 'remotion';
import { BG, PEARL, setCenterY, setWidthK } from './geometry';
import { Look, NeckArt } from './NeckArt';
import { Strings } from './Strings';
import { NoteLane, NoteName } from './Labels';
import { Note } from './timeline';

export type NeckProps = { notes: Note[]; durationS: number; hook: string; example?: boolean; transparent?: boolean; look?: Look };

const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = staticFile('fonts/fonts.css');
    link.onload = () => Promise.all(['700 80px "Noto Naskh Arabic"', '700 60px Amiri', '600 30px Archivo'].map((f) => document.fonts.load(f, 'فا صول ١٢')))
      .then(() => continueRender(handle));
    document.head.appendChild(link);
  }, [handle]);
};

// each design's layout: where the name, the neck and the lane sit (all inside the safe area x 60-900, y 400-1560)
const LAYOUT = {
  A: { k: 1, neck: 1050, name: 430, size: 176, lane: 1290 },
  B: { k: 1.2, neck: 1225, name: 410, size: 200, lane: 830 },
  C: { k: 1, neck: 1060, name: 520, size: 150, lane: 1290 },
  D: { k: 1.75, neck: 1080, name: 400, size: 150, lane: 1370 },
};

export const NeckLesson: React.FC<NeckProps> = ({ notes, hook, example, transparent, look = 'A' }) => {
  useFonts();
  const L = LAYOUT[look];
  setWidthK(L.k); setCenterY(L.neck);
  if (!notes.length) return <AbsoluteFill style={{ background: BG }} />;
  return (
    <AbsoluteFill style={{ background: transparent ? 'transparent' : BG }}>
      {look === 'B' && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 32% at 45% 60%, rgba(255,207,138,.13), rgba(255,207,138,0) 70%)' }} />}
      {look === 'C' && (
        <div style={{ position: 'absolute', left: 28, width: 872, top: 404, height: 1090, borderRadius: 40, background: '#1d1712', boxShadow: 'inset 0 0 0 2px rgba(246,231,207,.07), 0 30px 60px rgba(0,0,0,.45)' }}>
          <div style={{ position: 'absolute', right: 40, top: 34, direction: 'rtl', font: '700 46px/1 Amiri', color: PEARL }}>حب إيه</div>
          <div style={{ position: 'absolute', left: 72, top: 36, direction: 'rtl', font: '700 28px/1 "Noto Naskh Arabic"', color: '#a99c87', padding: '10px 18px 14px', borderRadius: 18, boxShadow: 'inset 0 0 0 2px rgba(169,156,135,.5)' }}>مثال</div>
          <div style={{ position: 'absolute', left: 72, right: 40, top: 104, height: 2, background: 'rgba(246,231,207,.07)' }} />
        </div>
      )}
      {hook && (
        <div style={{ position: 'absolute', left: 60, width: 840, top: 240, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center',
          direction: 'rtl', textAlign: 'center', color: PEARL, font: '700 58px/1.15 Amiri', textShadow: '0 2px 18px rgba(18,10,5,.85)' }}
          dangerouslySetInnerHTML={{ __html: hook }} />
      )}
      {example && look !== 'C' && (
        <div style={{ position: 'absolute', left: 60, top: 408, direction: 'rtl', font: '700 28px/1 "Noto Naskh Arabic"', color: '#a99c87', padding: '8px 18px 12px', borderRadius: 18, boxShadow: 'inset 0 0 0 2px rgba(169,156,135,.5)' }}>مثال</div>
      )}
      <NoteName notes={notes} top={L.name} size={L.size} />
      <NeckArt look={look} />
      <Strings notes={notes} />
      <NoteLane notes={notes} y={L.lane} />
    </AbsoluteFill>
  );
};
