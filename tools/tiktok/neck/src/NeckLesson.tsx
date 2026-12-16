// One scene: the hook band, the note now, the neck, the note lane. Fonts are the app's own (fonts/, SIL OFL).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, Freeze, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BG, CARD, CREAM, MUTED, SAFE_L, SAFE_W, setCenterY, setWidthK, TEXT } from './geometry';
import { Look, NeckArt } from './NeckArt';
import { Strings } from './Strings';
import { LaneKey, NoteLane, NoteName } from './Labels';
import { barModeOf, setCountStyle, CompactNow, FourCardBar, GhostDots, Highway, MiniStrip, NextDot, NowLine, PhraseMap, ScrollBar } from './Variants';
import { hookOf, inTail, Note, Opts, OPTS, setOpts } from './timeline';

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
  const durS = durationInFrames / fps;
  // the header (owner, 2026-12-15: viewers' eyes go to the neck first, "because it's playing"; the title move and the
  // big-note fade were not smooth): the song name sits in its place from frame 0, 68 px, no move. The ONE animation is the
  // line under it, «اعزفها بيوم» -> «مقام <maqam>», from 1.4 s, over 1.1 s on a slow even sine ease, in one of
  // three styles (opts.subAnim): 'fade' (a soft cross-dissolve, the old line leads), 'roll' (a ticker roll under a soft
  // edge mask), 'words' (word by word, right to left: each word fades out, then each new word fades up 6 px).
  // In the loop's last 0.45 s the line returns to «اعزفها بيوم» (the reverse, quicker), so the restart matches frame 0.
  const fs = Math.min(OPTS.titlePx, Math.floor(760 / (0.5 * Math.max(4, [...title].length)))); // titlePx 88: a sample, 2026-12-16 (the name seen first, still)
  // a slow, even sine ease (a spring front-loads the change into its first 0.2 s, which reads as sudden)
  const sine = (from: number, dur: number) => { const x = Math.max(0, Math.min(1, (frame / fps - from) / dur)); return 0.5 - 0.5 * Math.cos(Math.PI * x); };
  const back = durS > 3 ? sine(durS - 0.6, 0.45) : 0;
  const k = Math.max(0, sine(1.4, 1.1) - back); // 0 = the promise, 1 = the maqam
  const LH = 42;
  const line = (text: string, color: string, op: number, dy: number) => <div style={{ position: 'absolute', left: 0, right: 0, top: 0, color, opacity: op, transform: `translateY(${dy.toFixed(3)}px)` }}>{text}</div>;
  const words = (text: string, color: string, show: (i: number, n: number) => number) => {
    const ws = text.split(' ');
    return <div style={{ position: 'absolute', left: 0, right: 0, top: 0, color, display: 'flex', justifyContent: 'center', gap: '0.28em', direction: 'rtl' }}>
      {ws.map((w, i) => { const v = show(i, ws.length); return <span key={i} style={{ opacity: v, transform: `translateY(${(6 * (1 - v)).toFixed(3)}px)` }}>{w}</span>; })}
    </div>;
  };
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  let body: React.ReactNode = <div style={{ color: MUTED }}>{sub}</div>;
  if (OPTS.promise) {
    if (OPTS.subAnim === 'roll') body = <>{line(OPTS.promise, '#d9c49c', 1 - k, -LH * k)}{line(sub, MUTED, k, LH * (1 - k))}</>;
    else if (OPTS.subAnim === 'words') body = <>
      {words(OPTS.promise, '#d9c49c', (i, n) => 1 - clamp((k * 2 - (i / n) * 0.5) / 0.5))}
      {words(sub, MUTED, (i, n) => clamp((k * 2 - 1 - (i / n) * 0.5) / 0.5))}</>;
    else body = <>{line(OPTS.promise, '#d9c49c', 1 - clamp(k / 0.45), 0)}{line(sub, MUTED, clamp((k - 0.55) / 0.45), 0)}</>; // the old line is gone before the new one starts
  }
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: OPTS.tight ? 406 : OPTS.titlePx > 68 ? 322 : 346, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ font: `700 ${fs}px/1.1 Amiri`, color: CREAM }}>{title}</div>
      <div style={{ position: 'relative', height: LH, overflow: 'hidden', font: '600 32px/1.3 "Noto Naskh Arabic"', marginTop: 16,
        WebkitMaskImage: OPTS.subAnim === 'roll' ? 'linear-gradient(180deg, transparent 0, #000 22%, #000 78%, transparent 100%)' : undefined }}>{body}</div>
    </div>
  );
};

// the title hook (timeline.ts hookOf): the name at 190 px, centred at y 676, travels to the header's place (68 px, y 383).
// The text is set once at the big size and only scaled and moved. willChange keeps it one picture, so it moves by parts
// of a pixel: without it the letters snapped to whole pixels at the slow start and stop (measured). At rest it is drawn fresh, so the small name is sharp.
const HookTitle: React.FC<{ title: string; sub: string; t0: number }> = ({ title, sub, t0 }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const h = hookOf(frame / fps, durationInFrames / fps, t0);
  const n = Math.max(4, [...title].length), small = Math.min(68, Math.floor(760 / (0.5 * n))), big = Math.min(190, Math.floor(760 / (0.46 * n)));
  const y = 676 + (383 - 676) * h.move, s = 1 + (small / big - 1) * h.move;
  return (
    <div style={{ position: 'absolute', left: SAFE_L, width: SAFE_W, top: 0, direction: 'rtl', textAlign: 'center' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, transform: `translateY(${y.toFixed(3)}px) scale(${s.toFixed(5)})`, willChange: h.move > 0 && h.move < 1 ? 'transform' : 'auto' }}>
        <div style={{ font: `700 ${big}px/1 Amiri`, color: CREAM, transform: 'translateY(-50%)', whiteSpace: 'nowrap', textShadow: `0 0 60px rgba(235,203,146,${(0.28 * (1 - h.move)).toFixed(3)})` }}>{title}</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 800, font: '600 50px/1.3 "Noto Naskh Arabic"', color: '#d9c49c', opacity: h.line }}>{OPTS.openSub}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 437, font: '600 32px/1.3 "Noto Naskh Arabic"', color: MUTED, opacity: h.maqam }}>{sub}</div>
    </div>
  );
};

const LAYOUT = {
  A: { k: 1.25, neck: 885, name: 318, size: 168, lane: 1130 },
  A2: { k: 1.25, neck: 885, name: 318, size: 168, lane: 1130 },
  A3: { k: 1.25, neck: 1085, name: 520, size: 168, lane: 1130 }, // the final template (owner, 2026-12-14: picture 4); moved down 2026-12-15 (owner: clear of TikTok's top tabs, no empty band above the caption)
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
  const hooked = look === 'A3' && OPTS.open === 'title', hk = hookOf(frame / fps, durationInFrames / fps, notes.length ? notes[0].t_on : 0);
  const show = (o: number): React.CSSProperties => ({ position: 'absolute', inset: 0, opacity: hooked ? o : 1 });
  if (!notes.length) return <AbsoluteFill style={{ background: BG }} />;
  return (
    <AbsoluteFill style={{ background: transparent ? 'transparent' : BG }}>
      {(look === 'A' || look === 'A2' || look === 'A3' || look === 'A3W' || look === 'B2' || look === 'C2') && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 62% 26% at 50% 47%, rgba(30,24,18,.45), rgba(30,24,18,0) 75%), radial-gradient(ellipse 80% 40% at 50% 47%, #24140A73, transparent 70%)' }} />}
      {(look === 'A' || look === 'A2' || look === 'A3' || look === 'A3W' || look === 'B2') && (hooked ? <HookTitle title={title} sub={sub} t0={notes[0].t_on} /> : <SongHeader title={title} sub={sub} />)}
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
          <div style={show(hk.note)}><NoteName notes={notes} top={L.name} size={L.size} single={look === 'A3' || look === 'A3W'} /></div>
          <div style={show(hk.stage)}>
          <NeckArt look={look === 'A2' || look === 'A3' || look === 'A3W' ? 'A' : look} />
          <F><Strings notes={notes} /></F>
          {look === 'A3' && <F><PhraseMap notes={notes} /></F>}
          {look === 'A3' && <F><NextDot notes={notes} /></F>}
          {look === 'A3' ? <F>{(cards === 'auto' ? barModeOf(notes) : cards) === 'scroll' ? <ScrollBar notes={notes} /> : <FourCardBar notes={notes} />}</F> : <NoteLane notes={notes} y={L.lane} stringText={look === 'A2' || look === 'A3W'} words={look === 'A3W'} />}
          </div>
          {look !== 'A2' && look !== 'A3' && look !== 'A3W' && <LaneKey y={look === 'A' ? L.lane + 340 : look === 'B' ? L.lane + 262 : L.lane + 272} />}
        </>
      )}
    </AbsoluteFill>
  );
};
