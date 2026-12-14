// One scene: the hook band, the note now, the neck, the note lane. Fonts are the app's own (fonts/, SIL OFL).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BG, CARD, CREAM, MUTED, SAFE_L, SAFE_W, setCenterY, setWidthK, TEXT } from './geometry';
import { Look, NeckArt } from './NeckArt';
import { Strings } from './Strings';
import { LaneKey, NoteLane, NoteName } from './Labels';
import { Note } from './timeline';

export type NeckProps = { notes: Note[]; durationS: number; hook: string; example?: boolean; transparent?: boolean; look?: Look; title?: string; singer?: string; sub?: string };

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
// the song, quiet at the top; for the first 1.5 s a larger banner with the singer, which then settles into the header
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const SongHeader: React.FC<{ title: string; singer: string; sub: string }> = ({ title, singer, sub }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const q = interpolate(t, [1.5, 2.1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const enter = interpolate(t, [0, 0.45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: 240, height: 110, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ font: `600 ${(84 - 38 * q).toFixed(1)}px/1.1 Amiri`, color: CREAM, opacity: 0.7 + 0.3 * enter, translate: `0px ${(8 * (1 - enter)).toFixed(2)}px` }}>
        {title}<span style={{ opacity: 1 - q }}>{q < 0.99 ? ` — ${singer}` : ''}</span>
      </div>
      <div style={{ font: '600 28px/1.3 "Noto Naskh Arabic"', color: MUTED, marginTop: 8, opacity: q }}>{sub}</div>
    </div>
  );
};

const LAYOUT = {
  A: { k: 1, neck: 950, name: 345, size: 172, lane: 1165 },
  B: { k: 1.2, neck: 1150, name: 250, size: 200, lane: 640 },
  C: { k: 1, neck: 860, name: 330, size: 160, lane: 1080 },
  D: { k: 1.75, neck: 860, name: 240, size: 160, lane: 1130 },
  E: { k: 1.25, neck: 840, name: 260, size: 190, lane: 1070 },
  F: { k: 1.2, neck: 840, name: 260, size: 190, lane: 1070 },
};

export const NeckLesson: React.FC<NeckProps> = ({ notes, hook, example, transparent, look = 'A', title = 'حب إيه', singer = 'أم كلثوم', sub = 'مقام بياتي • ٦ أوتار' }) => {
  useFonts();
  const L = LAYOUT[look];
  setWidthK(L.k); setCenterY(L.neck);
  if (!notes.length) return <AbsoluteFill style={{ background: BG }} />;
  return (
    <AbsoluteFill style={{ background: transparent ? 'transparent' : BG }}>
      {look === 'A' && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 62% 26% at 50% 47%, rgba(36,20,10,.45), rgba(36,20,10,0) 75%), radial-gradient(ellipse 80% 40% at 50% 47%, #24140A73, transparent 70%)' }} />}
      {look === 'A' && <SongHeader title={title} singer={singer} sub={sub} />}
      {(look === 'B' || look === 'F') && <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 70% 30% at 45% ${look === 'B' ? 62 : 55}%, rgba(247,242,232,.07), rgba(247,242,232,0) 70%)` }} />}
      {look === 'C' && (
        <div style={{ position: 'absolute', left: 28, width: 872, top: 236, height: 1214, borderRadius: 40, background: CARD, boxShadow: '0 30px 60px rgba(0,0,0,.45)' }}>
          <div style={{ position: 'absolute', right: 40, top: 34, direction: 'rtl', font: '700 46px/1 Amiri', color: TEXT }}>حب إيه</div>
          <div style={{ position: 'absolute', left: 72, top: 36, direction: 'rtl', font: '700 28px/1 "Noto Naskh Arabic"', color: MUTED, padding: '10px 18px 14px', borderRadius: 18, boxShadow: 'inset 0 0 0 2px rgba(169,156,135,.5)' }}>مثال</div>
          <div style={{ position: 'absolute', left: 72, right: 40, top: 104, height: 2, background: '#3d3229' }} />
        </div>
      )}
      {hook && (
        <div style={{ position: 'absolute', left: 60, width: 840, top: 240, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center',
          direction: 'rtl', textAlign: 'center', color: TEXT, font: '700 58px/1.15 Amiri', textShadow: '0 2px 18px rgba(18,10,5,.85)' }}
          dangerouslySetInnerHTML={{ __html: hook }} />
      )}
      {example && look !== 'C' && look !== 'A' && (
        <div style={{ position: 'absolute', left: 60, top: 248, direction: 'rtl', font: '700 28px/1 "Noto Naskh Arabic"', color: '#a99c87', padding: '8px 18px 12px', borderRadius: 18, boxShadow: 'inset 0 0 0 2px rgba(169,156,135,.5)' }}>مثال</div>
      )}
      <NoteName notes={notes} top={L.name} size={L.size} />
      <NeckArt look={look} />
      <Strings notes={notes} />
      <NoteLane notes={notes} y={L.lane} />
      <LaneKey y={look === 'B' ? L.lane + 262 : L.lane + 272} />
    </AbsoluteFill>
  );
};
