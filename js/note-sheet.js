// NOTE_SHEET (2026-12-13, the owner, relayed: "Download note sheet": a clean PNG of a song's notes to read and to share).
// Loaded on tap from the song's ⋯ sheet (js/app.js, dynamic import). Draws the version's lines (as the song page shows
// them: linesOf + groupsOf, main notes) on a <canvas> at 2x, with the app's own names (NOTES[].ar, octaveOf, xLabel,
// touchLabel) and colours (the style.css tokens, read at draw time). Right-to-left note rows, one per line of the song
// (a line wider than the page wraps under itself); a song too tall to stay legible on one phone-shaped picture is split
// into numbered pages, never inside a line. No network: fonts are the self-hosted ones in fonts/fonts.css.
// window.__noteSheet (tests, tools/lab/ui-tests/note-sheet.cjs): every page's size, its rows and every text drawn.
import { octaveOf, maqamLabel, arNotes } from './notes.js';
import { linesOf, groupsOf, xLabel, touchLabel } from './library.js';
import { MAQAM_NAME, MAQAM_AR } from './learn-mode.js';

const W = 600, S = 2;                 // logical width; drawn at 2x (1200 px wide)
const MAX_H = Math.round(W * 2.6);    // the tallest page that still reads when a phone shows it whole
const PAD = 40, NUM_W = 34;           // side margin; the line-number column (left)
const NOTE = 30, TAG = 16, SMALL = 13;   // logical type sizes; 13 x 2 = 26 px is the smallest text drawn
export const MIN_TEXT_PX = SMALL * S;
const ROW_H = 70, LINE_GAP = 14, GAP = 18;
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
const TONIC = { Do: 'دو', Re: 'ري', Mi: 'مي½♭', Fa: 'فا', Sol: 'صول', La: 'لا', Si: 'سي♮' };
export function maqamArabic(en) {
  const byName = Object.fromEntries(Object.entries(MAQAM_NAME).map(([k, n]) => [n.toLowerCase(), MAQAM_AR[k]]));
  const words = String(en || '').trim().split(/\s+/), out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i], lw = w.toLowerCase();
    if (byName[lw]) out.push(byName[lw]);
    else if (lw === 'on') out.push('على');
    else if (lw === 'and') out.push('و');
    else if (lw === 'or') out.push('أو');
    else if (/^[؀-ۿ]/.test(w)) out.push(w);
    else { const t = /^(Do|Re|Mi|Fa|Sol|La|Si)([♭♯]?)$/i.exec(w); if (!t) return ''; const base = t[1][0].toUpperCase() + t[1].slice(1).toLowerCase();
      out.push(t[2] ? clean(maqamLabel('x on ' + base + t[2]).slice(5)) : TONIC[base]); }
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
function cellsOf(ctx, line, T) {   // a chip's mark alone, as the lesson's chips (no neighbour's name)
  return groupsOf(line.filter((x) => !x.grace)).map((g) => {
    const name = clean(g.ar), o = ornOf(g), kind = o && ORN[o.kind] ? o.kind : null;
    // under the name, as one quiet line: how many picks (×4, ×6 رش), the octave (قرار / جواب), the notes a tremolo touches
    const cnt = g.count > 1 ? xLabel(g) : '', under = [cnt ? '\u2066' + arNotes(cnt) + '\u2069' : '', octaveOf(g), arNotes(clean(touchLabel(g)))].filter(Boolean).join('  ');   // the count held left to right: ×4, never 4×
    const [base, sign] = splitSign(name);
    ctx.font = `600 ${NOTE}px ${T.ar}`; const baseW = ctx.measureText(base).width;
    ctx.font = `600 ${NOTE * SIGN_EM}px ${T.ui}`; const signW = sign ? ctx.measureText(sign).width + NOTE * SIGN_GAP : 0;
    const nameW = baseW + signW;
    ctx.font = `600 ${TAG}px ${T.ui}, ${T.ar}`; const underW = under ? ctx.measureText(under).width : 0;
    const ornW = kind ? drawOrn(ctx, kind, 0, 0, ORN_SIZE, '', true) + 5 : 0;
    return { g, name, base, sign, baseW, cnt, under, kind, nameW, ornW, underW, w: Math.max(nameW + ornW, underW) };
  });
}

// lay out one line into sub-rows (right to left, wrapping), returns rows of cells with x positions
function wrapLine(cells) {
  const right = W - PAD, left = PAD + NUM_W, rows = [];
  let row = [], x = right;
  for (const c of cells) {
    if (row.length && x - c.w < left) { rows.push(row); row = []; x = right; }
    c.x1 = x; c.x0 = x - c.w; row.push(c); x = c.x0 - GAP;
  }
  if (row.length) rows.push(row);
  return rows;
}

function header(ctx, info, T, page, pages, draw) {
  const { song, version, pass, refHz } = info;
  const latin = !/[؀-ۿ]/.test(song.title);
  let y = 40;
  if (page === 0) {
    const big = latin ? 32 : 44;
    y += big;
    draw(song.title, W / 2, y, { size: big, weight: latin ? 650 : 700, family: latin ? T.ui : T.arBig, color: T.text, align: 'center', dir: latin ? 'ltr' : 'rtl' });
    y += 30;
    const who = [song.titleEn && song.titleEn !== song.title && song.titleEn !== 'My song' ? song.titleEn : '', song.artist].filter(Boolean).join(' · ');
    if (who) { draw(who, W / 2, y, { size: 16, weight: 500, family: T.ui, color: T.muted, align: 'center' }); y += 28; }
    const mq = song.id === 'maqamat' ? '' : song.maqam;   // a scale: its version is the maqam (named on the next line)
    if (mq && !/^\d/.test(mq)) {
      const ar = maqamArabic(mq), en = clean(mq), dot = '   ·   ';
      const fEn = { size: 17, weight: 600, family: T.ui, color: T.text, align: 'left', dir: 'ltr' };
      const fAr = { size: 18, weight: 600, family: T.ar, color: T.text, align: 'left', dir: 'rtl' };
      ctx.font = `600 17px ${T.ui}`; const wEn = ctx.measureText(en).width, wDot = ar ? ctx.measureText(dot).width : 0;
      ctx.font = `600 18px ${T.ar}`; const wAr = ar ? ctx.measureText('مقام ' + ar).width : 0;
      let x = W / 2 - (wEn + wDot + wAr) / 2;
      draw(en, x, y, fEn); x += wEn;
      if (ar) { draw(dot, x, y, { ...fEn, color: T.muted }); x += wDot; draw('مقام ' + ar, x, y, fAr); }
      y += 26;
    }
  } else {
    y += 28;
    draw(song.title, W / 2, y, { size: 28, weight: latin ? 650 : 700, family: latin ? T.ui : T.arBig, color: T.text, align: 'center', dir: latin ? 'ltr' : 'rtl' });
    y += 28;
  }
  const bits = [`${version.name}${version.passes.length > 1 ? ' · ' + pass.title : ''}`];
  if (song.part && !/^whole /i.test(song.part) && song.part !== 'Exercise') bits.push(song.part);
  const tu = version.tuning;
  if (tu && Number.isFinite(tu.offset) && Math.abs(tu.offset) >= 0.1) bits.push(`recording ${Math.round(Math.abs(tu.offset) * 100)} cents ${tu.offset < 0 ? 'low' : 'high'}`);
  if (refHz && Math.round(refHz) !== 440) bits.push(`A = ${Math.round(refHz)} Hz`);
  if (pages > 1) bits.push(`Page ${page + 1} of ${pages}`);
  draw(bits.join('  ·  '), W / 2, y, { size: 15, weight: 500, family: `${T.ui}, ${T.ar}`, color: T.muted, align: 'center', bidi: true });
  y += 22;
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
      document.fonts.load(`600 ${NOTE}px ${fam(T.ar)}`, 'دو ري مي فا صول لا سي قرار جواب رش'),
      document.fonts.load(`700 44px ${fam(T.arBig)}`, clean(song.title) || 'عود'),
      document.fonts.load(`600 16px ${fam(T.ui)}`, 'Oud Coach ×0123456789'),
      document.fonts.load(`500 16px ${fam(T.ui)}`, 'Oud Coach'),
    ].map((p) => p.catch(() => null)));
  }
  const probe = document.createElement('canvas').getContext('2d');
  const lines = linesOf(pass.notes).map((ln, k) => {
    const rows = wrapLine(cellsOf(probe, ln, T));
    return { line: k + 1, rows, h: rows.length * ROW_H + LINE_GAP };
  });
  const hasOrn = lines.some((l) => l.rows.some((r) => r.some((c) => c.kind)));
  const LEG_H = hasOrn ? 34 : 0;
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
  const fits = (sp) => sp.every((pl, p) => headH(p, sp.length) + pl.reduce((t, l) => t + l.h, 0) + LEG_H + FOOT_H <= MAX_H || pl.length === 1);
  let split = plan(1);
  for (let k = 2; !fits(split) && k <= lines.length; k++) split = plan(k);
  const debug = { title: song.title, lines: lines.length, minTextPx: MIN_TEXT_PX, pages: [] };
  const pages = split.map((pl, p) => {
    const bodyH = pl.reduce((s, l) => s + l.h, 0), h = Math.ceil(headH(p, split.length) + bodyH + LEG_H + FOOT_H);
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = h * S;
    const ctx = cv.getContext('2d'); ctx.scale(S, S);
    const dbg = { width: cv.width, height: cv.height, rows: [], texts: [] };
    const draw = (s, x, y, o) => {
      const txt = o.raw ? s : o.bidi ? arNotes(s) : clean(s);
      ctx.font = `${o.weight || 500} ${o.size}px ${o.family}`; ctx.fillStyle = o.color; ctx.textAlign = o.align || 'left';
      ctx.direction = o.dir || 'ltr'; ctx.fillText(txt, x, y);
      const m = ctx.measureText(txt);
      dbg.texts.push({ text: clean(s), size: o.size * S, x0: (x - m.actualBoundingBoxLeft) * S, x1: (x + m.actualBoundingBoxRight) * S,
        y0: (y - m.actualBoundingBoxAscent) * S, y1: (y + m.actualBoundingBoxDescent) * S });
    };
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, h);
    let y = header(ctx, info, T, p, split.length, draw);
    pl.forEach((l, li) => {
      if (li > 0) { ctx.fillStyle = T.line; ctx.fillRect(PAD, y - LINE_GAP / 2 - 0.5, W - 2 * PAD, 1); }
      draw(String(l.line), PAD, y + 40, { size: 15, weight: 600, family: T.ui, color: T.faint, align: 'left' });
      dbg.rows.push({ line: l.line, notes: l.rows.flat().map((c) => c.name + (c.cnt ? ' ' + clean(c.cnt) : '')), wraps: l.rows.length });
      l.rows.forEach((row, ri) => {
        const base = y + ri * ROW_H + 40;
        for (const c of row) {
          // right to left inside the cell: [ornament][name][count] read from the right: the mark first, as a grace is written
          let x = c.x1;
          if (c.kind) { const my = base - NOTE * 0.9, mw = drawOrn(ctx, c.kind, x - c.ornW + 5, my, ORN_SIZE, T.muted); x -= c.ornW;
            dbg.texts.push({ text: '(' + c.kind + ')', size: ORN_SIZE * S, x0: (c.x1 - c.ornW + 5) * S, x1: (c.x1 - c.ornW + 5 + mw) * S, y0: my * S, y1: (my + ORN_SIZE) * S }); }
          const nx = x - c.nameW;
          draw(c.base, nx, base, { size: NOTE, weight: 600, family: T.ar, color: T.text, align: 'left', dir: 'rtl' });
          if (c.sign) draw(c.sign, nx + c.baseW + NOTE * SIGN_GAP, base - NOTE * SIGN_UP, { size: NOTE * SIGN_EM, weight: 600, family: T.ui, color: T.text, align: 'left', dir: 'ltr', sign: true });
          if (c.under) draw(c.under, Math.max(c.x0 + c.underW / 2, Math.min(x - c.nameW / 2, c.x1 - c.underW / 2)), base + 24, { size: TAG, weight: 600, family: `${T.ui}, ${T.ar}`, color: T.muted, align: 'center', dir: 'rtl', raw: true });
        }
      });
      y += l.h;
    });
    if (hasOrn) {
      let x = PAD; const ly = h - FOOT_H - 8;
      for (const k of Object.keys(ORN)) {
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

/** make the sheet and save it: the share sheet on a phone that can share files (iPhone: Save Image), else a download */
export async function saveNoteSheet(info) {
  const { pages } = await makeNoteSheet(info);
  const files = [];
  for (const p of pages) files.push(new File([await blobOf(p.canvas)], p.name, { type: 'image/png' }));
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.share && navigator.canShare({ files })) {
    try { await navigator.share({ files, title: clean(info.song.title) }); return { how: 'share', files: files.map((f) => f.name) }; }
    catch (e) { if (e && e.name === 'AbortError') return { how: 'cancel', files: [] }; }   // not allowed here (no tap left): download
  }
  for (const f of files) {
    const url = URL.createObjectURL(f), a = document.createElement('a');
    a.href = url; a.download = f.name; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (files.length > 1) await new Promise((r) => setTimeout(r, 400));
  }
  return { how: 'download', files: files.map((f) => f.name) };
}
