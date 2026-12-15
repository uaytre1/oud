// One scene: the hook band, the note now, the neck, the note lane. Fonts are the app's own (fonts/, SIL OFL).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, Freeze, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BG, CARD, CREAM, MUTED, SAFE_L, SAFE_W, setCenterY, setWidthK, TEXT } from './geometry';
import { Look, NeckArt } from './NeckArt';
import { Strings } from './Strings';
import { LaneKey, NoteLane, NoteName } from './Labels';
import { barModeOf, setCountStyle, CompactNow, FourCardBar, GhostDots, Highway, MiniStrip, NextDot, NowLine, PhraseMap, ScrollBar } from './Variants';
import { inTail, Note, Opts, OPTS, promiseOf, setOpts, settleOf } from './timeline';

export type NeckProps = { count?: 'dots' | 'badge' | 'big' | 'counter'; notes: Note[]; durationS: number; hook: string; example?: boolean; transparent?: boolean; look?: Look; title?: string; singer?: string; sub?: string; cards?: 'auto' | 'pages' | 'scroll'; opts?: Partial<Opts> };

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
const SongHeader: React.FC<{ title: string; sub: string }> = ({ title, sub }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  // the opening (critique 2026-12-15, owner: "make the first second strong"): frame 0 fully lit, the song name the
  // biggest thing on screen (up to 112 px, smaller for a long name so it fits x 151-929), settling to 50 px by 1.75 s;
  // it grows back in the loop's tail (timeline.ts settleOf)
  const q = settleOf(frame / fps, durationInFrames / fps), p = promiseOf(frame / fps, durationInFrames / fps);
  const big = Math.min(112, Math.floor(740 / (0.5 * Math.max(4, [...title].length))));
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: OPTS.tight ? 406 : 346, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ font: `700 ${(big - (big - 50) * q).toFixed(1)}px/1.1 Amiri`, color: CREAM }}>{title}</div>
      {/* the line under the title (owner, 2026-12-15): «اعزفها بيوم» at the start, then a clean hand-over (0.5 s: the line rises
          8 px and fades out, then the maqam rises in from 8 px below; never both at once) to the maqam alone, «مقام نهاوند» */}
      <div style={{ position: 'relative', font: `600 ${(38 - 9 * q).toFixed(1)}px/1.3 "Noto Naskh Arabic"`, color: q < 1 ? '#c9b48f' : MUTED, marginTop: 16 }}>
        {OPTS.promise ? <>
          <div style={{ opacity: 1 - Math.min(1, 2 * p), translate: `0px ${(-8 * Math.min(1, 2 * p)).toFixed(2)}px`, color: '#d9c49c' }}>{OPTS.promise}</div>
          <div style={{ position: 'absolute', inset: 0, opacity: Math.max(0, 2 * p - 1), translate: `0px ${(8 * (1 - Math.max(0, 2 * p - 1))).toFixed(2)}px` }}>{sub}</div>
        </> : sub}
      </div>
    </div>
  );
};

const LAYOUT = {
  A: { k: 1.25, neck: 885, name: 318, size: 168, lane: 1130 },
  A2: { k: 1.25, neck: 885, name: 318, size: 168, lane: 1130 },
  A3: { k: 1.25, neck: 1085, name: 507, size: 168, lane: 1130 }, // the final template (owner, 2026-12-14: picture 4); moved down 2026-12-15 (owner: clear of TikTok's top tabs, no empty band above the caption)
  A3W: { k: 1.25, neck: 885, name: 318, size: 168, lane: 1130 },
  B2: { k: 1.6, neck: 1010, name: 330, size: 150, lane: 1300 },
  C2: { k: 1, neck: 0, name: 290, size: 150, lane: 0 },
  B: { k: 1.2, neck: 1150, name: 250, size: 200, lane: 640 },
  C: { k: 1, neck: 860, name: 330, size: 160, lane: 1080 },
  D: { k: 1.75, neck: 860, name: 240, size: 160, lane: 1130 },
  E: { k: 1.25, neck: 840, name: 260, size: 190, lane: 1070 },
  F: { k: 1.2, neck: 840, name: 260, size: 190, lane: 1070 },
};

export const NeckLesson: React.FC<NeckProps> = ({ notes, hook, example, transparent, look = 'A', title = 'حب إيه', sub = 'مقام بياتي — ٦ أوتار', cards = 'auto', count = 'badge', opts }) => {
  useFonts();
  setOpts(opts);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  // the loop (critique round 2, 2026-12-15): in the tail the neck, the rings and the card bar show frame 0 exactly (note 1
  // lit on its string, page 1 with card 1 framed), so the restart does not jump; the header and big note grow back smoothly
  const tail = inTail(frame, fps, durationInFrames);
  const F = ({ children }: { children: React.ReactNode }) => (tail ? <Freeze frame={0}>{children}</Freeze> : <>{children}</>);
  setCountStyle(count);
  // the tight layout (critique round 3 sample): the big note 140 px and its pill moved down next to the neck, the header 60 px lower
  const L = look === 'A3' && OPTS.tight ? { ...LAYOUT.A3, name: 611, size: 140 } : LAYOUT[look];
  setWidthK(L.k); setCenterY(L.neck);
  if (!notes.length) return <AbsoluteFill style={{ background: BG }} />;
  return (
    <AbsoluteFill style={{ background: transparent ? 'transparent' : BG }}>
      {(look === 'A' || look === 'A2' || look === 'A3' || look === 'A3W' || look === 'B2' || look === 'C2') && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 62% 26% at 50% 47%, rgba(30,24,18,.45), rgba(30,24,18,0) 75%), radial-gradient(ellipse 80% 40% at 50% 47%, #24140A73, transparent 70%)' }} />}
      {(look === 'A' || look === 'A2' || look === 'A3' || look === 'A3W' || look === 'B2') && <SongHeader title={title} sub={sub} />}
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
      {example && ['B', 'D', 'E', 'F'].includes(look) && (
        <div style={{ position: 'absolute', left: 60, top: 248, direction: 'rtl', font: '700 28px/1 "Noto Naskh Arabic"', color: '#a99c87', padding: '8px 18px 12px', borderRadius: 18, boxShadow: 'inset 0 0 0 2px rgba(169,156,135,.5)' }}>مثال</div>
      )}
      {look === 'C2' ? (
        <>
          <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: 222, direction: 'rtl', textAlign: 'center', font: '700 44px/1.2 Amiri', color: CREAM }}>
            حب إيه <span style={{ display: 'inline-block', width: 2, height: '0.7em', background: 'rgba(240,220,180,.35)', margin: '0 16px', verticalAlign: '-0.05em' }} /><span style={{ color: '#c9b48f', font: '600 34px "Noto Naskh Arabic"' }}>مقام بياتي</span>
          </div>
          <NowLine notes={notes} top={L.name} />
          <Highway notes={notes} />
        </>
      ) : look === 'B2' ? (
        <>
          <CompactNow notes={notes} top={L.name} size={L.size} />
          <NeckArt look="A" />
          <Strings notes={notes} />
          <GhostDots notes={notes} />
          <MiniStrip notes={notes} y={L.lane} />
        </>
      ) : (
        <>
          <NoteName notes={notes} top={L.name} size={L.size} single={look === 'A3' || look === 'A3W'} />
          <NeckArt look={look === 'A2' || look === 'A3' || look === 'A3W' ? 'A' : look} />
          <F><Strings notes={notes} /></F>
          {look === 'A3' && <F><PhraseMap notes={notes} /></F>}
          {look === 'A3' && <F><NextDot notes={notes} /></F>}
          {look === 'A3' ? <F>{(cards === 'auto' ? barModeOf(notes) : cards) === 'scroll' ? <ScrollBar notes={notes} /> : <FourCardBar notes={notes} />}</F> : <NoteLane notes={notes} y={L.lane} stringText={look === 'A2' || look === 'A3W'} words={look === 'A3W'} />}
          {look !== 'A2' && look !== 'A3' && look !== 'A3W' && <LaneKey y={look === 'A' ? L.lane + 340 : look === 'B' ? L.lane + 262 : L.lane + 272} />}
        </>
      )}
    </AbsoluteFill>
  );
};
