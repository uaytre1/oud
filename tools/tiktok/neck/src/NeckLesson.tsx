// One scene: the hook band, the note now, the neck, the note lane. Fonts are the app's own (fonts/, SIL OFL).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, staticFile } from 'remotion';
import { BG, PEARL } from './geometry';
import { NeckArt } from './NeckArt';
import { Strings } from './Strings';
import { NoteLane, NoteName } from './Labels';
import { Note } from './timeline';

export type NeckProps = { notes: Note[]; durationS: number; hook: string; example?: boolean; transparent?: boolean };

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

export const NeckLesson: React.FC<NeckProps> = ({ notes, hook, example, transparent }) => {
  useFonts();
  if (!notes.length) return <AbsoluteFill style={{ background: BG }} />;
  return (
    <AbsoluteFill style={{ background: transparent ? 'transparent' : BG }}>
      {hook && (
        <div style={{ position: 'absolute', left: 60, width: 840, top: 240, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center',
          direction: 'rtl', textAlign: 'center', color: PEARL, font: '700 58px/1.15 Amiri', textShadow: '0 2px 18px rgba(18,10,5,.85)' }}
          dangerouslySetInnerHTML={{ __html: hook }} />
      )}
      {example && (
        <div style={{ position: 'absolute', right: 180, top: 408, direction: 'rtl', font: '700 30px/1 "Noto Naskh Arabic"', color: '#1a0f08', background: '#a99c87', padding: '8px 18px 12px', borderRadius: 20 }}>مثال</div>
      )}
      <NoteName notes={notes} />
      <NeckArt />
      <Strings notes={notes} />
      <NoteLane notes={notes} />
    </AbsoluteFill>
  );
};
