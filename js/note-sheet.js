// NOTE_SHEET (2026-12-13, the owner, relayed: "Download note sheet": a clean PNG of a song's notes to read and to share).
// Loaded on tap from the song's ⋯ sheet (js/app.js, dynamic import). Draws the version's lines (as the song page shows
// them: linesOf + groupsOf, main notes) on a <canvas> at 2x, with the app's own names (NOTES[].ar, octaveOf, xLabel,
// touchLabel) and colours (the style.css tokens, read at draw time). Right-to-left note rows, one per line of the song
// (a line wider than the page wraps under itself); a song too tall to stay legible on one phone-shaped picture is split
// into numbered pages, never inside a line. No network: fonts are the self-hosted ones in fonts/fonts.css.
// SHEET_SAVE (2026-12-13, audit 15 items 1-6): built ahead (buildNoteSheet) for the preview sheet, saved by saveFiles inside
// the Save tap; labels placed by measured ink, the line number on the right, the header fitted to the width.
// window.__noteSheet (tests, tools/lab/ui-tests/note-sheet.cjs): every page's size, its rows and every text drawn.
import { octaveOf, maqamLabel, arNotes, SHOW, maybeMaqam, sfOn, sfText } from './notes.js';
import { linesOf, groupsOf, xLabel, touchLabel } from './library.js';
import { MAQAM_NAME, MAQAM_AR } from './learn-mode.js';

const W = 600, S = 2;                 // logical width; drawn at 2x (1200 px wide)
const MAX_H = Math.round(W * 2.6);    // the tallest page that still reads when a phone shows it whole
const PAD = 40, NUM_W = 34;           // side margin; the line-number column (RIGHT: the sheet reads right to left)
const NOTE = 30, TAG = 16, SMALL = 13;   // logical type sizes; 13 x 2 = 26 px is the smallest text drawn
export const MIN_TEXT_PX = SMALL * S;
const ROW_TOP = 36, LINE_GAP = 14, GAP = 22;   // a row's baseline below its top; space between lines; between cells
const SF = 18;   // SF_ALL (js/notes.js): the string and finger under each name
const UNDER_GAP = 6, TOUCH_SIZE = SMALL;   // the clear space under a name's descenders; the size of a tremolo's touches line
// a sign as the app draws it (style.css .nsign): the UI font at .62 em, raised .38 em, .06 em from the letters
const SIGN_EM = 0.62, SIGN_UP = 0.38, SIGN_GAP = 0.06;
const splitSign = (name) => { const m = /(½?[♭♯♮])$/.exec(name); return m ? [name.slice(0, -m[1].length), m[1]] : [name, '']; };
const ISO = /[⁦-⁩]/g;
const clean = (s) => String(s || '').replace(ISO, '');

// the ornament marks, the same signs the lesson draws (js/app.js ORN_SVG), as paths in their own viewBox
const ORN = {
  grace: { vb: [12, 16], head: [4.2, 12.4, 3.2, 2.3, -20], stroke: 'M7 12V1.5c1.6 1.2 3.6 2 4 4.2M2.5 9.5 10.5 4.5', w: 1.4, word: 'grace note' },
  mordent: { vb: [24, 14], stroke: 'M1.5 9.5 6 4l4.5 6L15 4l4.5 6L23 5M12.6 1v12', w: 1.8, word: 'mordent' },
  trill: { vb: [18, 10], stroke: 'M1 6c2-4 3-4 4 0s2 4 4 0 2-4 4 0 2 4 4 0', w: 1.6, tr: true, word: 'trill' },
};
const ornOf = (g) => (g && (g.orn || (g.notes && (g.notes.find((x) => x.orn) || {}).orn))) || null;

function tokens() {
  const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim();
  return { bg: v('--bg'), card: v('--card'), line: v('--line'), text: v('--text'), muted: v('--muted'), faint: v('--faint'),
    gold: v('--gold'), ui: v('--ui') || 'sans-serif', ar: v('--ar') || 'serif', arBig: v('--ar-big') || 'serif' };
}

// "Bayati on Re" -> "بياتي على ري" (each word the app knows; an unknown word: no Arabic line)
// Mi: the app's maqam data has one maqam whose home note is the half-flat مي½♭ (Sikah; js/upload-analyze.js USUAL_TONICS,
// the maqamat exercise's Sikah scale). Every other maqam on Mi (Kurd, Nahawand, Hijaz on Mi) rests on the natural مي♮.
const TONIC = { Do: 'دو', Re: 'ري', Mi: 'مي♮', Fa: 'فا', Sol: 'صول', La: 'لا', Si: 'سي♮' };
const HALF_FLAT_HOME = new Set(['sikah']);
// an upload's reading names the home note by its key (song.maqamRead.tonic): its own name, nothing to guess
const KEY_AR = { do: 'دو', doS: 'دو♯', re: 'ري', miB: 'مي♭', mi: 'مي½♭', miN: 'مي♮', fa: 'فا', faS: 'فا♯', sol: 'صول', laB: 'لا♭', la: 'لا', si: 'سي♭', siN: 'سي♮' };
const keyAr = (t, fam) => (!SHOW.HOME_MI ? KEY_AR[t] : t === 'mi' && !HALF_FLAT_HOME.has(fam) ? 'مي♮' : KEY_AR[t] || (/½b$/.test(t || '') && KEY_AR[t.slice(0, -2)] ? KEY_AR[t.slice(0, -2)].replace(/[♭♯♮]|½♭/g, '') + '½♭' : undefined));   // HOME_MI (js/notes.js)
export function maqamArabic(en, read = null) {
  const byName = Object.fromEntries(Object.entries(MAQAM_NAME).map(([k, n]) => [n.toLowerCase(), k]));
  const words = String(en || '').trim().split(/\s+/), out = [];
  const reads = read ? [read, read.or].filter(Boolean) : [];   // the reading's home notes, in the order the label names them
  let fam = '', nth = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i], lw = w.toLowerCase();
    const half = lw === 'on' && /^(Do|Re|Mi|Fa|Sol|La|Si)½[♭♯]$/.test(words[i + 1] || '');   // a quarter-tone home: its name as the app shows it
    if (half) { out.push('على', maqamLabel('on ' + words[i + 1]).slice(3)); nth++; i++; }
    else if (lw === 'huzam') { fam = 'huzam'; out.push('هزام'); }
    else if (byName[lw]) { fam = byName[lw]; out.push(MAQAM_AR[fam]); }
    else if (lw === 'on' && reads[nth] && keyAr(reads[nth].tonic, fam) && words[i + 1]) { out.push('على', keyAr(reads[nth].tonic, fam)); nth++; i++; }
    else if (/^mi[nN]$/.test(w)) out.push('مي♮');
    else if (lw === 'on') out.push('على');
    else if (lw === 'and') out.push('و');
    else if (lw === 'or') out.push('أو');
    else if (/^[؀-ۿ]/.test(w)) out.push(w);
    else { const t = /^(Do|Re|Mi|Fa|Sol|La|Si)([♭♯]?)$/i.exec(w); if (!t) return ''; const base = t[1][0].toUpperCase() + t[1].slice(1).toLowerCase();
      out.push(t[2] ? clean(maqamLabel('x on ' + base + t[2]).slice(5)) : base === 'Mi' && HALF_FLAT_HOME.has(fam) ? 'مي½♭' : TONIC[base]); nth++; }
  }
  return out.join(' ');
}

/** an ASCII file name: the song's id and the version (and the page) */
export function fileBase(song, version, pass) {
  const a = (s) => String(s || '').normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
  const passPart = version.passes && version.passes.length > 1 ? '-' + a(pass.id) : '';
  return `${a(song.id) || 'song'}-${a(version.id) || 'version'}${passPart}-notes`;
}

// the cells of one line, in playing order: what is drawn for each group of notes
// under the name, as one quiet line: how many picks (×4, ×6 رش), the low register (قرار); a tremolo's touches (+ فا لا)
// go on a smaller second line of their own, so they never widen the cell past its name and count
const isoCount = (s) => s.replace(/×\d+/, (m) => '⁦' + m + '⁩');   // only ×n is held left to right: "×6 رش" reads ×6 first
function cellsOf(ctx, line, T) {   // a chip's mark alone, as the lesson's chips (no neighbour's name)
  return groupsOf(line.filter((x) => !x.grace)).map((g) => {
    const name = clean(g.ar), o = ornOf(g), kind = o && ORN[o.kind] ? o.kind : null;
    const cnt = g.count > 1 ? xLabel(g) : '', under = [cnt ? isoCount(arNotes(cnt)) : '', octaveOf(g), g.unsure ? '؟' : ''].filter(Boolean).join('  ');   // UNSURE_SEEN (js/notes.js): ؟ under a note the reading was not sure of
    const touch = arNotes(clean(touchLabel(g))), sf = sfOn() ? sfText(g, '·') : '';
    const [base, sign] = splitSign(name);
    ctx.direction = 'rtl';
    ctx.font = `600 ${NOTE}px ${T.ar}`; const baseW = ctx.measureText(base).width;
    ctx.font = `600 ${NOTE * SIGN_EM}px ${T.ui}`; const signW = sign ? ctx.measureText(sign).width + NOTE * SIGN_GAP : 0;
    const nameW = baseW + signW;
    ctx.font = `600 ${TAG}px ${T.ui}, ${T.ar}`; const underW = under ? ctx.measureText(under).width : 0;
    ctx.font = `500 ${TOUCH_SIZE}px ${T.ui}, ${T.ar}`; const touchW = touch ? ctx.measureText(touch).width : 0;
    ctx.direction = 'ltr';
    ctx.font = `650 ${SF}px ${T.ui}`; const sfW = sf ? ctx.measureText(sf).width : 0;
    const ornW = kind ? drawOrn(ctx, kind, 0, 0, ORN_SIZE, '', true) + 5 : 0;
    return { g, name, base, sign, baseW, cnt, under, touch, sf, sfW, kind, nameW, ornW, underW, touchW, w: Math.max(nameW + ornW, underW, touchW, sfW) };
  });
}

// lay out one line into sub-rows (right to left, wrapping), returns rows of cells with x positions; the line's number
// sits in the right margin, beside its first note
function wrapLine(cells) {
  const right = W - PAD - NUM_W, left = PAD, rows = [];
  let row = [], x = right;
  for (const c of cells) {
    if (row.length && x - c.w < left) { rows.push(row); row = []; x = right; }
    c.x1 = x; c.x0 = x - c.w; row.push(c); x = c.x0 - GAP;
  }
  if (row.length) rows.push(row);
  return rows;
}

// text that must fit a width: the size shrinks to `min`, then it breaks into lines at `sep` (words, or " · " parts)
function fitText(ctx, text, font, size, min, maxW, sep = ' ') {
  const w = (s, z) => { ctx.font = font(z); return ctx.measureText(s).width; };
  let z = size; while (z > min && w(text, z) > maxW) z -= 1;
  if (w(text, z) <= maxW) return { size: z, lines: [text] };
  const parts = text.split(sep), lines = [];
  let cur = '';
  for (const p of parts) { const t = cur ? cur + sep + p : p; if (cur && w(t, z) > maxW) { lines.push(cur); cur = p; } else cur = t; }
  if (cur) lines.push(cur);
  return { size: z, lines };
}
const metric = (ctx, font, s) => { ctx.font = font; const m = ctx.measureText(s); return { a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; };

function header(ctx, info, T, page, pages, draw) {
  const { song, version, pass, refHz } = info;
  const latin = !/[؀-ۿ]/.test(song.title), maxW = W - 2 * PAD;
  let y = 40;
  // a block of centred lines: each baseline below the last one's measured descent, `gap` clear between them
  const block = (lines, size, weight, family, color, dir, gap, more = {}) => {
    const f = `${weight} ${size}px ${family}`;
    for (const s of lines) { const m = metric(ctx, f, clean(s)); y += m.a; draw(s, W / 2, y, { size, weight, family, color, align: 'center', dir, ...more }); y += m.d + gap; }
  };
  const tFam = latin ? T.ui : T.arBig, tW = latin ? 650 : 700, tDir = latin ? 'ltr' : 'rtl';
  if (page === 0) {
    const t = fitText(ctx, clean(song.title), (z) => `${tW} ${z}px ${tFam}`, latin ? 32 : 44, latin ? 24 : 30, maxW);
    y += 4; block(t.lines, t.size, tW, tFam, T.text, tDir, 12);
    const who = [song.titleEn && song.titleEn !== song.title && song.titleEn !== 'My song' ? song.titleEn : '', song.artist].filter(Boolean).join(' · ');
    if (who) block(fitText(ctx, who, (z) => `500 ${z}px ${T.ui}`, 16, 15, maxW).lines, 16, 500, T.ui, T.muted, 'ltr', 12);
    const mq = song.id === 'maqamat' ? '' : song.maqam;   // a scale: its version is the maqam (named on the next line)
    if (mq && !/^\d/.test(mq)) {
      const maybe = maybeMaqam(song) && !/ or /.test(mq);   // MAYBE (js/notes.js)
      const ar0 = maqamArabic(mq, song.maqamRead), ar = ar0 ? arNotes((maybe ? 'ربما ' : '') + 'مقام ' + ar0) : '', en = (maybe ? 'Possible ' : '') + clean(mq).replace(/\bmiN\b/g, 'Mi'), dot = '   ·   ';   // a tonic's sign stays beside its name (مي♮), as in the app
      const fEn = { size: 17, weight: 600, family: T.ui, color: T.text, align: 'left', dir: 'ltr' };
      const fAr = { size: 18, weight: 600, family: T.ar, color: T.text, align: 'left', dir: 'rtl' };
      ctx.font = `600 17px ${T.ui}`; const wEn = ctx.measureText(en).width, wDot = ar ? ctx.measureText(dot).width : 0;
      ctx.direction = 'rtl'; ctx.font = `600 18px ${T.ar}`; const wAr = ar ? ctx.measureText(ar).width : 0; ctx.direction = 'ltr';
      const mEn = metric(ctx, `600 17px ${T.ui}`, en), mAr = ar ? metric(ctx, `600 18px ${T.ar}`, ar) : { a: 0, d: 0 };
      if (wEn + wDot + wAr <= maxW) {
        y += Math.max(mEn.a, mAr.a);
        let x = W / 2 - (wEn + wDot + wAr) / 2;
        draw(en, x, y, fEn); x += wEn;
        if (ar) { draw(dot, x, y, { ...fEn, color: T.muted }); x += wDot; draw(ar, x, y, { ...fAr, raw: true }); }
        y += Math.max(mEn.d, mAr.d) + 12;
      } else {   // too wide for one line: the English, then the Arabic under it
        block(fitText(ctx, en, (z) => `600 ${z}px ${T.ui}`, 17, 15, maxW).lines, 17, 600, T.ui, T.text, 'ltr', 8);
        if (ar) block([ar], 18, 600, T.ar, T.text, 'rtl', 12, { raw: true });
      }
    }
  } else {
    const t = fitText(ctx, clean(song.title), (z) => `${tW} ${z}px ${tFam}`, 28, 22, maxW);
    y += 4; block(t.lines, t.size, tW, tFam, T.text, tDir, 12);
  }
  const bits = [`${version.name}${version.passes.length > 1 ? ' · ' + pass.title : ''}`];
  if (song.part && !/^whole /i.test(song.part) && song.part !== 'Exercise') bits.push(song.part);
  const tu = version.tuning;
  if (tu && Number.isFinite(tu.offset) && Math.abs(tu.offset) >= 0.1) bits.push(`recording ${Math.round(Math.abs(tu.offset) * 100)} cents ${tu.offset < 0 ? 'low' : 'high'}`);
  if (refHz && Math.round(refHz) !== 440) bits.push(`A = ${Math.round(refHz)} Hz`);
  if (pass.notes.some((n) => n.unsure)) bits.push('؟ = unsure');
  if (sfOn()) bits.push('S = string (S1 is the thinnest), F = finger');
  if (pages > 1) bits.push(`Page ${page + 1} of ${pages}`);
  const info2 = fitText(ctx, arNotes(bits.join('  ·  ')), (z) => `500 ${z}px ${T.ui}, ${T.ar}`, 15, 14, maxW, '  ·  ');
  block(info2.lines, info2.size, 500, `${T.ui}, ${T.ar}`, T.muted, 'ltr', 4, { raw: true });
  y += 10;
  ctx.fillStyle = T.gold; ctx.fillRect(W / 2 - 14, y, 28, 2);   // brass: one small accent, nothing else
  return y + 30;
}
const FOOT_H = 64;
function footer(draw, h, T) {
  const y = h - 28;
  draw('Oud Coach · uaytre1.github.io/oud', W / 2, y, { size: SMALL, weight: 500, family: T.ui, color: T.faint, align: 'center' });
  return y;
}

const ORN_SIZE = 15;
function drawOrn(ctx, kind, x, y, size, color, dry = false) {   // x, y: the mark's top-left; size: its height; dry: width only
  const o = ORN[kind]; let dx = 0;
  if (dry) { if (o.tr) { ctx.font = `italic 700 ${size * 0.8}px serif`; dx = ctx.measureText('tr').width + 1; } return dx + o.vb[0] * (o.tr ? size * 0.6 : size) / o.vb[1]; }
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.tr) { ctx.font = `italic 700 ${size * 0.8}px serif`; ctx.textBaseline = 'top'; ctx.fillText('tr', x, y); dx = ctx.measureText('tr').width + 1; ctx.textBaseline = 'alphabetic'; }
  const k = (o.tr ? size * 0.6 : size) / o.vb[1];
  ctx.translate(x + dx, y + (o.tr ? size * 0.2 : 0)); ctx.scale(k, k); ctx.lineWidth = o.w;
  if (o.head) { const [cx, cy, rx, ry, rot] = o.head; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot * Math.PI / 180, 0, 2 * Math.PI); ctx.fill(); }
  ctx.stroke(new Path2D(o.stroke));
  ctx.restore();
  return dx + o.vb[0] * (o.tr ? size * 0.6 : size) / o.vb[1];
}

/** draw the sheet: { song, version, pass, refHz } -> { pages: [{ canvas, name }], debug } */
export async function makeNoteSheet(info) {
  const { song, version, pass } = info;
  const T = tokens();
  if (document.fonts && document.fonts.load) {
    const fam = (f) => f.split(',')[0].trim();
    await Promise.all([
      document.fonts.load(`600 ${NOTE}px ${fam(T.ar)}`, 'دو ري مي فا صول لا سي قرار رش'),
      document.fonts.load(`700 44px ${fam(T.arBig)}`, clean(song.title) || 'عود'),
      document.fonts.load(`600 16px ${fam(T.ui)}`, 'Oud Coach ×0123456789'),
      document.fonts.load(`500 16px ${fam(T.ui)}`, 'Oud Coach'),
    ].map((p) => p.catch(() => null)));
  }
  const probe = document.createElement('canvas').getContext('2d');
  // a row's geometry from the fonts' own measured ink: the count line starts UNDER_GAP below the deepest descender of
  // the names (ري مي سي), the touches line UNDER_GAP / 2 below the count line
  const nm = metric(probe, `600 ${NOTE}px ${T.ar}`, 'ري مي سي صول دو'), um = metric(probe, `600 ${TAG}px ${T.ui}, ${T.ar}`, '×12 قرار رش');
  const tm = metric(probe, `500 ${TOUCH_SIZE}px ${T.ui}, ${T.ar}`, '+ فا صول سي♭');
  const sm = metric(probe, `650 ${SF}px ${T.ui}`, 'S2·F1'), SF_DY = Math.ceil(nm.d + UNDER_GAP + sm.a), SF_H = sfOn() ? Math.ceil(sm.a + sm.d + UNDER_GAP) : 0;
  const UNDER_DY = Math.ceil(nm.d + UNDER_GAP + um.a) + SF_H, TOUCH_DY = Math.ceil(UNDER_DY + um.d + UNDER_GAP / 2 + tm.a);
  const ROW_H = Math.ceil(ROW_TOP + UNDER_DY + um.d + 8), TOUCH_H = Math.ceil(TOUCH_DY - UNDER_DY - um.d + tm.d);
  const rowH = (row) => ROW_H + (row.some((c) => c.touch) ? TOUCH_H : 0);
  const lines = linesOf(pass.notes).map((ln, k) => {
    const rows = wrapLine(cellsOf(probe, ln, T));
    return { line: k + 1, rows, h: rows.reduce((t, r) => t + rowH(r), 0) + LINE_GAP };
  });
  // the ornament legend: only the marks used on that page
  const kindsOf = (pl) => Object.keys(ORN).filter((k) => pl.some((l) => l.rows.some((r) => r.some((c) => c.kind === k))));
  const legH = (pl) => (kindsOf(pl).length ? 34 : 0);
  // pages: the header's height is measured on a scratch canvas, then lines are packed whole
  const headH = (page, pages) => { const c = document.createElement('canvas').getContext('2d'); return header(c, info, T, page, pages, () => {}); };
  // the fewest pages that hold every line whole under MAX_H, the lines shared out so the pages are about equally tall
  // (19 short lines: 10 + 9, not 15 + 4)
  const total = lines.reduce((t, l) => t + l.h, 0);
  const plan = (k) => {
    const out = Array.from({ length: k }, () => []); let before = 0;
    for (const l of lines) { out[Math.min(k - 1, Math.floor((before + l.h / 2) / (total / k)))].push(l); before += l.h; }
    return out.filter((pl) => pl.length);
  };
  const fits = (sp) => sp.every((pl, p) => headH(p, sp.length) + pl.reduce((t, l) => t + l.h, 0) + legH(pl) + FOOT_H <= MAX_H || pl.length === 1);
  let split = plan(1);
  for (let k = 2; !fits(split) && k <= lines.length; k++) split = plan(k);
  const debug = { title: song.title, lines: lines.length, minTextPx: MIN_TEXT_PX, pages: [] };
  const pages = split.map((pl, p) => {
    const bodyH = pl.reduce((s, l) => s + l.h, 0), h = Math.ceil(headH(p, split.length) + bodyH + legH(pl) + FOOT_H);
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = h * S;
    const ctx = cv.getContext('2d'); ctx.scale(S, S);
    const dbg = { width: cv.width, height: cv.height, rows: [], texts: [], legend: kindsOf(pl) };
    const draw = (s, x, y, o) => {
      const txt = o.raw ? s : o.bidi ? arNotes(s) : clean(s);
      ctx.font = `${o.weight || 500} ${o.size}px ${o.family}`; ctx.fillStyle = o.color; ctx.textAlign = o.align || 'left';
      ctx.direction = o.dir || 'ltr'; ctx.fillText(txt, x, y);
      const m = ctx.measureText(txt);
      dbg.texts.push({ text: clean(s), size: o.size * S, x0: (x - m.actualBoundingBoxLeft) * S, x1: (x + m.actualBoundingBoxRight) * S,
        y0: (y - m.actualBoundingBoxAscent) * S, y1: (y + m.actualBoundingBoxDescent) * S, ...(o.role ? { role: o.role, cell: o.cell, line: o.line } : {}) });
    };
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, h);
    let y = header(ctx, info, T, p, split.length, draw);
    pl.forEach((l, li) => {
      if (li > 0) { ctx.fillStyle = T.line; ctx.fillRect(PAD, y - LINE_GAP / 2 - 0.5, W - 2 * PAD, 1); }
      draw(String(l.line), W - PAD, y + ROW_TOP, { size: 15, weight: 600, family: T.ui, color: T.faint, align: 'right', role: 'num', line: l.line });
      dbg.rows.push({ line: l.line, notes: l.rows.flat().map((c) => c.name + (c.cnt ? ' ' + clean(c.cnt) : '')), wraps: l.rows.length,
        cells: l.rows.flat().map((c) => ({ x0: c.x0 * S, x1: c.x1 * S, w: c.w * S, nameW: c.nameW * S, underW: c.underW * S, touchW: c.touchW * S, touch: clean(c.touch) })) });
      let ry = y, ci = 0;
      l.rows.forEach((row) => {
        const base = ry + ROW_TOP;
        for (const c of row) {
          const id = `${l.line}.${ci++}`, tag = { line: l.line, cell: id };
          // right to left inside the cell: [ornament][name] read from the right: the mark first, as a grace is written;
          // the name, its count line and its touches line centred on one axis
          const ax = Math.max(c.x0 + (c.nameW + c.ornW) / 2, Math.min(c.x1 - c.w / 2, c.x1 - (c.nameW + c.ornW) / 2));
          let x = ax + (c.nameW + c.ornW) / 2;
          if (c.kind) { const my = base - NOTE * 0.9, mw = drawOrn(ctx, c.kind, x - c.ornW + 5, my, ORN_SIZE, T.muted); x -= c.ornW;
            dbg.texts.push({ text: '(' + c.kind + ')', size: ORN_SIZE * S, x0: (x + 5) * S, x1: (x + 5 + mw) * S, y0: my * S, y1: (my + ORN_SIZE) * S, role: 'orn', ...tag }); }
          const nx = x - c.nameW, mid = nx + c.nameW / 2;
          draw(c.base, nx, base, { size: NOTE, weight: 600, family: T.ar, color: T.text, align: 'left', dir: 'rtl', role: 'name', ...tag });
          if (c.sign) draw(c.sign, nx + c.baseW + NOTE * SIGN_GAP, base - NOTE * SIGN_UP, { size: NOTE * SIGN_EM, weight: 600, family: T.ui, color: T.text, align: 'left', dir: 'ltr', sign: true, role: 'sign', ...tag });
          const ux = (w) => Math.max(c.x0 + w / 2, Math.min(mid, c.x1 - w / 2));
          if (c.sf) draw(c.sf, ux(c.sfW), base + SF_DY, { size: SF, weight: 650, family: T.ui, color: T.text, align: 'center', dir: 'ltr', raw: true, role: 'sf', ...tag });
          if (c.under) draw(c.under, ux(c.underW), base + UNDER_DY, { size: TAG, weight: 600, family: `${T.ui}, ${T.ar}`, color: T.muted, align: 'center', dir: 'rtl', raw: true, role: 'under', ...tag });
          if (c.touch) draw(c.touch, ux(c.touchW), base + TOUCH_DY, { size: TOUCH_SIZE, weight: 500, family: `${T.ui}, ${T.ar}`, color: T.faint, align: 'center', dir: 'rtl', raw: true, role: 'touch', ...tag });
        }
        ry += rowH(row);
      });
      y += l.h;
    });
    if (dbg.legend.length) {
      let x = PAD; const ly = h - FOOT_H - 8;
      for (const k of dbg.legend) {
        const mw = drawOrn(ctx, k, x, ly - 13, 14, T.muted); x += mw + 6;
        draw(ORN[k].word, x, ly, { size: SMALL, weight: 500, family: T.ui, color: T.faint, align: 'left' });
        ctx.font = `500 ${SMALL}px ${T.ui}`; x += ctx.measureText(ORN[k].word).width + 22;
      }
    }
    footer(draw, h, T);
    debug.pages.push(dbg);
    const name = fileBase(song, version, pass) + (split.length > 1 ? `-page-${p + 1}` : '') + '.png';
    return { canvas: cv, name };
  });
  window.__noteSheet = debug;
  return { pages, debug };
}

const blobOf = (cv) => new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('PNG not made'))), 'image/png'));

/** build the sheet's PNG files ahead of the tap that saves them: { files: [File], debug } */
export async function buildNoteSheet(info) {
  const { pages, debug } = await makeNoteSheet(info);
  const files = [];
  for (const p of pages) files.push(new File([await blobOf(p.canvas)], p.name, { type: 'image/png' }));
  return { files, debug };
}

/** save ready files. Called INSIDE the tap, with nothing awaited before navigator.share (iPhone Safari refuses a share
 *  that comes after an await: the tap's permission is gone). A phone that can share files gets the share sheet with all
 *  the pages in one call (iPhone: Save Image); anything else downloads them through a link.
 *  -> a Promise of { how: 'share' | 'cancel' | 'download', files } */
export function saveFiles(files, title) {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.share && navigator.canShare({ files })) {
    return navigator.share({ files, title: clean(title) }).then(() => ({ how: 'share', files: files.map((f) => f.name) }),
      (e) => (e && e.name === 'AbortError' ? { how: 'cancel', files: [] } : download(files)));   // refused: download
  }
  return download(files);
}
async function download(files) {
  for (const f of files) {
    const url = URL.createObjectURL(f), a = document.createElement('a');
    a.href = url; a.download = f.name; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (files.length > 1) await new Promise((r) => setTimeout(r, 400));
  }
  return { how: 'download', files: files.map((f) => f.name) };
}
