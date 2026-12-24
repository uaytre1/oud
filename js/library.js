// The song library. Add a song: put its file in js/songs/ and list it in SONGS.
import { NOTES, SHOW } from './notes.js';
import { melodyRoles, supportsTremolo } from './melody.js';
import { forPractice } from './quiet-repeats.js';
import hobEih from './songs/hob-eih.js';
import ahibAlLail from './songs/ahib-al-lail.js';
import hobMinTihib from './songs/hob-min-tihib.js';
import motashabiha from './songs/motashabiha.js';
import shakwai from './songs/shakwai.js';
import ahibbakMadri from './songs/ahibbak-madri.js';
import damatHuzn from './songs/damat-huzn.js';
import wahashtini from './songs/wahashtini.js';
import hobMinTihib2 from './songs/hob-min-tihib-2.js';
import yaAhl from './songs/ya-ahl-al-ishq.js';
import warmups from './songs/warmups.js';
import maqamat from './songs/maqamat.js';
import drills from './songs/drills.js';

// SONG_SET (owner, 2026-12-24, order 255: "remove the older songs. They are not good or correct"): the six songs from the finished
// lesson videos take the place of the four older ones. OFF: SONG_SET.NEW = false (the four older songs again, as in build 938).
export const SONG_SET = { NEW: true };
const oldSongs = [hobEih, ahibAlLail, hobMinTihib, motashabiha];
export const EXAMPLE_SONG = hobEih;   // the short listening example on the upload screen; not in the song list
export const SONGS = [...(SONG_SET.NEW ? [shakwai, ahibbakMadri, damatHuzn, wahashtini, hobMinTihib2, yaAhl] : oldSongs), maqamat, drills, warmups];   // أول الألحان removed (owner, 2026-12-11); exercises: maqamat on home (home: true), warm-ups via Daily

// Detect the song's underlying rhythmic pulse period (seconds, ~0.32..0.68 s) from onset times using
// circular beat-comb alignment (fundamental + half-beat subdivision, gently anchored near 2x median IOI).
function detectBeat(notes, levels) {
  if (notes.length < 4) return 0.45;
  const lvMed = levels && levels.length === notes.length ? [...levels].sort((a, b) => a - b)[levels.length >> 1] : 0;
  const iois = [];
  for (let i = 1; i < notes.length; i++) {
    const dt = notes[i][0] - notes[i - 1][0];
    if (dt >= 0.08 && dt <= 1.2) iois.push(dt);
  }
  iois.sort((a, b) => a - b);
  const medIoi = iois.length ? iois[iois.length >> 1] : 0.24;
  const targetB = Math.max(0.36, Math.min(0.64, medIoi < 0.30 ? medIoi * 2 : medIoi));
  const pts = notes.map((n, i) => {
    const dur = i + 1 < notes.length ? notes[i + 1][0] - n[0] : 0.5;
    let w = n[3] === 'g' ? 0.35 : 1.0;
    if (i === 0 || notes[i - 1][1] !== n[1]) w *= 1.25;
    if (dur >= 0.28) w *= 1.25;
    if (levels && levels[i] != null && levels[i] >= lvMed) w *= 1.15;
    return { t: n[0], w };
  });
  const totW = pts.reduce((s, p) => s + p.w, 0) || 1;
  let bestB = targetB, bestScore = -1;
  for (let P = 0.32; P <= 0.68; P += 0.005) {
    let re = 0, im = 0, re2 = 0, im2 = 0;
    const w2 = (2 * Math.PI) / P;
    for (const p of pts) {
      const a = w2 * p.t;
      re += p.w * Math.cos(a); im += p.w * Math.sin(a);
      re2 += p.w * Math.cos(2 * a); im2 += p.w * Math.sin(2 * a);
    }
    const R = Math.hypot(re, im) / totW, R2 = Math.hypot(re2, im2) / totW;
    const prior = Math.exp(-0.5 * ((P - targetB) / (0.35 * targetB)) ** 2);
    const sc = (0.72 * R + 0.28 * R2) * (0.7 + 0.3 * prior);
    if (sc > bestScore) { bestScore = sc; bestB = P; }
  }
  return +bestB.toFixed(3);
}

// A simplified version for learning (2026-12-13, Priority 4): keeps the song's REAL rhythmic skeleton,
// phrase pauses, melodic turning points, and natural levels while collapsing tremolos into single held
// beats and stripping quick decorative flicks/ornaments so playback stays immediately recognizable as the song.
// SIMPLE_XN (2026-12-19, the owner's step 3: "the main notes ... the flow of the song should be maintained"): in Simple, a run
// of the same note is kept and shown as one chip with its count (×N) at the first stroke's time. Measured (Support/State/
// exam/simple-mode/FINDINGS.md): the teacher's main notes represented 155 of 155 (125 of 161 before), rhythm repeats folded
// into ×N 35 of 42. OFF: SIMPLE_XN.ON = false (repeats of uploads dropped, as before).
export const SIMPLE_XN = { ON: true, GAP: 0.5, MIN: 0.12 };
export function simplified(fromVersion, maqam = null) {
  const p = fromVersion.passes[0];
  const rawLevels = Array.isArray(p.levels) && p.levels.length === p.notes.length ? p.levels : null;
  const trems = Array.isArray(p.tremolo) ? p.tremolo : [];
  const uploaded = (fromVersion.id === 'upload' || fromVersion.measured) && !fromVersion.paced;
  const mainIdx = [];
  p.notes.forEach((n, i) => { if (n[3] !== 'g') mainIdx.push(i); });
  if (!mainIdx.length) return { id: 'simple', name: 'Simple', about: `${fromVersion.name}'s core melody.`, source: `Simplified from ${fromVersion.name}.`, passes: [{ id: 'p1', title: 'First time', end: 1, notes: [] }] };

  // Fallback for paced-only note sheets (no measured audio timing): keep even-pace flow
  if (fromVersion.paced) {
    const out = []; let t = 0;
    mainIdx.forEach((idx, k) => {
      const n = p.notes[idx];
      out.push([+t.toFixed(3), n[1], n[2]]);
      const lastOfLine = k + 1 === mainIdx.length || p.notes[mainIdx[k + 1]][2] !== n[2];
      t += lastOfLine ? 1.4 : 0.7;
    });
    return {
      id: 'simple', name: 'Simple', paced: true,
      about: `${fromVersion.name}'s core melody without extras.`,
      source: `Simplified from ${fromVersion.name}'s notes.`,
      passes: [{ id: 'p1', title: 'First time', end: +t.toFixed(3), notes: out }],
    };
  }

  const beat = detectBeat(p.notes, rawLevels);
  const melody = uploaded ? melodyRoles(p, maqam) : null;
  if (uploaded) mainIdx.sort((a, b) => p.notes[a][0] - p.notes[b][0] || a - b);
  // Keep only real onsets for uploaded songs, even through a long tremolo.
  // Re-entering a pitch after a change of note starts a fresh run.
  let lastSpan = -1;

  // 1. Collapse single-note tremolos into clean held beat pulses while PRESERVING moving-melody 'flow' rash passages
  //    (2026-12-14: a 'flow' span moves across multiple melody notes, e.g. 4-5 s themes played with rash; collapsing the
  //    whole span to one note silenced the melody. Long single-note tremolos >= 1.15 s get gentle beat sustain pulses so
  //    the oud pluck never dies into an awkward silent hole.)
  const usedTrem = new Set();
  const stage1 = [];
  const holdStep = Math.max(0.58, Math.min(0.75, beat * 1.4));
  const isSingleTrem = (sp) => sp && sp.from !== 'flow';
  const inSingleTrem = (t, key) => trems.some((sp) =>
    (uploaded ? supportsTremolo(sp, key) : isSingleTrem(sp)) && t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
  for (const idx of mainIdx) {
    const n = p.notes[idx], t = n[0], lv = rawLevels ? rawLevels[idx] : 0;
    const ti = trems.findIndex((sp) => t >= sp.t0 - 0.03 && t <= sp.t1 + 0.03);
    if (uploaded) {
      const role = melody.roles[idx].role;
      const held = ti >= 0 && supportsTremolo(trems[ti], n[1]);
      const prev = stage1.at(-1);
      if (held && lastSpan === ti && prev && t - prev.t < holdStep) continue;
      lastSpan = held ? ti : -1;
      stage1.push({ t, key: n[1], line: n[2], lv, fromTrem: held,
        protected: role === 'anchor' || role === 'pulse' });
      continue;
    }
    if (ti >= 0) {
      const sp = trems[ti];
      if (sp.from === 'flow') {
        // Keep every melodic pitch change inside a moving-melody 'flow' span; same-note rash strokes collapse in step 2
        stage1.push({ t, key: n[1], line: n[2], lv, fromTrem: false, inFlow: true });
        continue;
      }
      if (usedTrem.has(ti)) continue;
      usedTrem.add(ti);
      const tStart = Math.min(t, sp.t0);
      const key = sp.key || n[1];
      stage1.push({ t: tStart, key, line: n[2], lv, fromTrem: true });
      // Long sustained single-note tremolo (>= 1.05 s): add gentle beat-spaced sustain pulses while held
      const spanDur = (sp.t1 || tStart) - tStart;
      if (spanDur >= 1.05) {
        for (let tp = tStart + holdStep; tp <= sp.t1 - 0.38; tp += holdStep) {
          stage1.push({ t: +tp.toFixed(3), key, line: n[2], lv: Math.max(-12, lv - 2), fromTrem: true });
        }
      }
    } else {
      stage1.push({ t, key: n[1], line: n[2], lv, fromTrem: false });
    }
  }

  // 2. Estimate the song's natural pulse and strip oud-specific clutter while preserving the exact
  //    recognizable melody contour, rhythmic timing, breathing pauses, and iconic hooks:
  //    - rapid same-note oud sustain re-picks (players re-pick held notes because oud strings decay fast)
  //    - phrase-opening & mid-phrase grace flicks (< 110-140 ms)
  //    - quick neighbor mordents [X, Y, X] (< 180 ms)
  const dts = [];
  for (let i = 1; i < stage1.length; i++) {
    const dt = stage1[i].t - stage1[i - 1].t;
    if (dt >= 0.06 && dt <= 1.2) dts.push(dt);
  }
  dts.sort((a, b) => a - b);
  const medDt = dts.length ? dts[dts.length >> 1] : 0.24;
  const fastRepMax = Math.min(0.32, Math.max(0.22, medDt * 1.25));
  const sustainBeat = Math.max(0.48, Math.min(0.66, beat * 1.18));

  const mid = (k) => (NOTES[k] ? NOTES[k].midi : null);
  const kept = [];
  let prevOrigSameT = -9;
  for (let i = 0; i < stage1.length; i++) {
    const cur = stage1[i], prev = kept.length ? kept[kept.length - 1] : null, next = i + 1 < stage1.length ? stage1[i + 1] : null;
    const dur = next ? next.t - cur.t : 0.6;
    const durNext = i + 2 < stage1.length ? stage1[i + 2].t - next.t : 0.6;
    const gapPrev = prev ? cur.t - prev.t : 9;
    const mc = mid(cur.key), mp = prev ? mid(prev.key) : null, mn = next ? mid(next.key) : null;

    if (cur.protected) {
      kept.push(cur); prevOrigSameT = cur.t; continue;
    }

    // Resolve the complete short X–Y–X figure before dropping Y alone.
    // Otherwise the landing protection also counts the return as a new pick.
    if (uploaded && prev && next && prev.key === next.key && cur.key !== prev.key &&
        next.t - prev.t < .25 && prev.line === next.line && Math.abs(mc - mp) <= 2.6 &&
        dur < .11 && durNext >= 2.2 * dur && !cur.fromTrem) {
      i++; continue;
    }

    // (a) Phrase-opening / pre-landing grace flick (< 110 ms stepping straight into a held note)
    if (!cur.fromTrem && next && next.key !== cur.key && dur < 0.11 && mc != null && mn != null && Math.abs(mc - mn) <= 2.6 && durNext >= 2.2 * dur) {
      continue;
    }

    // (b) Same-note oud sustain re-pick: collapse fast same-note strums so the first pluck rings cleanly,
    //     keeping deliberate slow rhythmic repeats (>= fastRepMax apart) and long-hold beat pulses (>= sustainBeat).
    if (!cur.fromTrem && prev && cur.key === prev.key) {
      const sincePrevHit = cur.t - prevOrigSameT;
      prevOrigSameT = cur.t;
      if (uploaded) {   // selected repeat pulses were protected above
        // SIMPLE_XN (build 921, measured on the teacher's دمعة حزن): a repeat of the same note stays, so the lesson shows the
        // run as one chip "×N" (the teacher's own way of writing it); dropped, it lost about 30 of the 155 main notes
        const gx = cur.t - (i > 0 ? stage1[i - 1].t : -9);   // a playable repeat only: measured from the stroke just before; a chain faster than MIN (a flurry, a pre-touch) stays thinned
        if (SIMPLE_XN.ON && gx >= SIMPLE_XN.MIN && gx <= SIMPLE_XN.GAP) { kept.push(cur); }
        continue;
      }
      if (sincePrevHit < 0.17) {
        if (rawLevels && cur.lv >= prev.lv + 5) prev.lv = cur.lv;
        continue;   // rapid double-pick (< 170 ms) collapses even across line markers
      }
      if (cur.line === prev.line) {
        const isFastChain = sincePrevHit <= fastRepMax;
        const isShortTail = dur < 0.16 && next && next.key !== cur.key && gapPrev < sustainBeat;
        if (isFastChain || isShortTail) {
          if (gapPrev >= sustainBeat && dur >= 0.18) { kept.push(cur); continue; }
          continue;
        }
      }
      kept.push(cur); continue;
    }

    const isLineEdge = !prev || !next || prev.line !== cur.line || next.line !== cur.line;
    const isPhraseEdge = gapPrev >= 0.45 || dur >= 0.45;
    if (cur.fromTrem || isLineEdge || isPhraseEdge || dur >= 0.22) {
      kept.push(cur); prevOrigSameT = cur.t; continue;
    }

    // (c) Quick mordent return [X, Y, X] where neighbor Y is < 180 ms and return X continues the beat
    if (prev && next && prev.key === next.key && cur.key !== prev.key && dur < 0.18 && gapPrev < 0.30 && mc != null && mp != null && Math.abs(mc - mp) <= 2.6 && durNext >= 1.2 * dur) {
      if (next.t - prev.t >= 0.25 && (!rawLevels || next.lv >= prev.lv - 1)) continue;   // held beat + accented return: skip passing neighbor Y, keep return X
      prevOrigSameT = next.t;
      i++; continue;   // skip neighbor Y and return X; prev X rings through cleanly!
    }

    // (d) Quick passing/grace flick (< 140 ms) stepping into a longer landing note (>= 1.8x), not a melodic turning point
    const isTurn = mp != null && mc != null && mn != null && ((mc > mp && mc > mn) || (mc < mp && mc < mn));
    if (!isTurn && next && dur < 0.14 && mc != null && mn != null && Math.abs(mc - mn) <= 2.6 && durNext >= 1.8 * dur) continue;

    kept.push(cur); prevOrigSameT = cur.t;
  }

  // 2b. Rhythm-aware bridge rescue (2026-12-13, owner ear check on Hob Min Tihib sec 7 & 11):
  //     Never leave an awkward silent hole where the player was actively playing a melodic bridge (including
  //     multi-note 'g' transitions) or a long held sustain (>= 1.7x beat). Real phrase pauses (0-1 dropped
  //     notes) and compact quick mordents (span < 0.25 s) stay cleanly untouched.
  const step = Math.max(0.36, Math.min(0.52, beat));
  const flowed = [];
  for (let i = 0; i < kept.length; i++) {
    flowed.push(kept[i]);
    if (i + 1 >= kept.length) break;
    const a = kept[i], b = kept[i + 1], gap = b.t - a.t;
    if (gap < Math.max(0.50, 1.32 * step)) continue;
    const cands = [];
    for (let j = 0; j < p.notes.length; j++) {
      const n = p.notes[j], t = n[0];
      if (t <= a.t + 0.12 || t >= b.t - 0.12 || inSingleTrem(t, n[1])) continue;
      const lv = rawLevels ? rawLevels[j] : 0;
      const nDur = j + 1 < p.notes.length ? p.notes[j + 1][0] - t : 0.4;
      cands.push({ t, key: n[1], line: n[2], lv, isG: n[3] === 'g', dur: nDur });
    }
    if (cands.length < 2) continue;
    const spanActive = cands[cands.length - 1].t - cands[0].t;
    if (spanActive < 0.25) continue;   // compact quick mordent/flick cluster stays collapsed
    const hasMelodyBridge = cands.some((c) => c.key !== a.key && c.key !== b.key && (!rawLevels || c.lv > -7.5));
    if (!hasMelodyBridge && gap < Math.max(0.68, 1.70 * step)) continue;

    const kSlots = hasMelodyBridge
      ? Math.max(1, Math.min(3, Math.floor(gap / step)))
      : Math.max(1, Math.min(2, Math.floor(gap / (step * 1.45))));
    let lastKey = a.key, lastT = a.t;
    for (let s = 1; s <= kSlots; s++) {
      const targetT = a.t + (s * gap) / (kSlots + 1);
      const win = Math.max(0.18, 0.48 * (gap / (kSlots + 1)));
      const pool = cands.filter((c) => c.t > lastT + 0.14 && c.t < b.t - 0.12 && Math.abs(c.t - targetT) <= win && (!rawLevels || c.lv > -8.5));
      if (!pool.length) continue;
      pool.sort((u, v) => {
        const sc = (x) => {
          let v0 = -Math.abs(x.t - targetT) * 3.0;
          if (hasMelodyBridge && x.key !== lastKey) v0 += 0.9;
          if (hasMelodyBridge && x.key !== a.key && x.key !== b.key) v0 += 0.4;
          if (!x.isG) v0 += 0.35;
          v0 += Math.min(0.4, x.dur * 1.2);
          if (rawLevels) v0 += Math.max(-0.5, Math.min(0.4, x.lv * 0.05));
          return v0;
        };
        return sc(v) - sc(u);
      });
      const pick = pool[0];
      flowed.push({ t: pick.t, key: pick.key, line: pick.line, lv: pick.lv });
      lastKey = pick.key; lastT = pick.t;
    }
  }

  // Private measured refinements only affect the derived exercise. Re-check
  // all three source positions so an edit or transposition cannot attach a
  // saved decision to a different note. No audio processing during playback.
  if (uploaded && (p.phrasePicks?.length || p.practiceTuning?.length)) {
    const practice = forPractice(p);
    if (p.phrasePicks?.length && rawLevels) {
      const gaps = new Map();
      for (let i = 0; i + 1 < flowed.length; i++)
        gaps.set(Math.round(flowed[i].t * 1000), i);
      const picks = [];
      for (const q of p.phrasePicks) {
        const left = gaps.get(Math.round(q.left * 1000));
        if (left == null) continue;
        const a = flowed[left], b = flowed[left + 1], n = practice.notes[q.index];
        if (!n || n[3] === 'g' || n[4] || n[0] !== q.t || n[1] !== q.key || n[1] !== a.key ||
            Math.abs(a.t-q.left) > .0006 || Math.abs(b.t-q.right) > .0006 ||
            !(q.t >= a.t+.139 && q.t <= b.t-.139) || inSingleTrem(q.t,q.key) ||
            picks.some(x=>x.left === left)) continue;
        picks.push({left, t:n[0], key:n[1], line:n[2], lv:rawLevels[q.index]});
      }
      if (picks.length) {
        flowed.push(...picks);
        flowed.sort((a,b)=>a.t-b.t);
      }
    }
    for (const q of p.practiceTuning || []) {
      const n = practice.notes[q.index];
      if (!n || n[0] !== q.t || n[1] !== q.to || n[3] === 'g') continue;
      const point = flowed.find(x=>x.t === q.t && x.key === q.key);
      if (point) point.key = n[1];
    }
  }

  // An echo should not reappear as a required rhythm in Simple. Keep
  // the original anchor. Re-check its time, pitch and line after edits.
  if (uploaded && p.optionalRepeats?.length) {
    const echoes = new Map();
    for (const event of p.optionalRepeats) {
      if (event.reason !== 'reflection' || !(event.delay > 0)) continue;
      const raw = p.notes[event.index];
      if (raw && raw[0] === event.t && raw[1] === event.key && raw[3] === 'r' && !raw[4])
        echoes.set(raw[0], event);
    }
    if (echoes.size) for (let i = flowed.length - 1; i > 0; --i) {
      const a = flowed[i - 1], b = flowed[i], e = echoes.get(b.t);
      if (!e || b.key !== e.key || b.key !== a.key || b.line !== a.line ||
          Math.abs((b.t - a.t) * 1000 - e.delay) > 15 || inSingleTrem(b.t, b.key)) continue;
      flowed.splice(i, 1);
    }
  }

  // 3. Rebase to t = 0 and ensure contiguous line numbering (1..L)
  const baseT = flowed.length ? flowed[0].t : 0;
  const lineMap = new Map(); let nextLine = 1;
  const out = [], outLevels = [];
  let prevLn = 0;
  flowed.forEach((x, k) => {
    if (!lineMap.has(x.line)) lineMap.set(x.line, nextLine++);
    const ln = lineMap.get(x.line), prev = k > 0 ? flowed[k - 1] : null;
    const flag = prev && prev.key === x.key && ln === prevLn ? 'r' : '';
    const tRel = +(Math.max(0, x.t - baseT)).toFixed(3);
    out.push(flag ? [tRel, x.key, ln, flag] : [tRel, x.key, ln]);
    outLevels.push(x.lv);
    prevLn = ln;
  });
  const end = out.length ? +(Math.max(out[out.length - 1][0] + 0.8, (p.end || 0) - baseT)).toFixed(3) : 1;
  return {
    id: 'simple', name: 'Simple', paced: false,
    about: `${fromVersion.name}'s core melody and real rhythm, without tremolos or quick decorations.`,
    source: `Simplified from ${fromVersion.name}'s measured notes.`,
    passes: [{ id: 'p1', title: 'First time', end, notes: out, ...(rawLevels ? { levels: outLevels } : {}) }],
  };
}
// Versions written only as notes (from note sheets) get an even pace: 0.7 s per note,
// 'key:2' = a long note (twice as long), and the last note of each line is held a little longer.
// They are marked paced: timing is not judged unless the player turns it on.
const BEAT = 0.7;
function pacedPass(v, id = 'p1') {
  const notes = []; let t = 0;
  // 'key:beats' (default 1 beat = 0.7 s; 0.5 = half a beat); '-:beats' is a rest (silence, no note).
  // v.beat sets the beat length in seconds for that version (tunes written with real rhythm).
  const beat = v.beat || BEAT;
  v.lines.forEach((line, li) => line.forEach((tok, k) => {
    const [key, mult] = tok.split(':');
    const prev = k > 0 ? line[k - 1].split(':')[0] : null;
    if (key !== '-') notes.push(prev === key ? [+t.toFixed(3), key, li + 1, 'r'] : [+t.toFixed(3), key, li + 1]);   // same note again = ×n
    t += beat * (mult === undefined ? 1 : +mult) + (k === line.length - 1 ? beat : 0);
  }));
  return { id, title: 'Whole part', end: +t.toFixed(3), notes };
}
// حب إيه "Main" is now its own version in js/songs/hob-eih.js (one recording, Mirror standard, 2026-11-26).
// The old hand-edited Main (Player 4 with the hole closed) failed the gate and was removed.
// SONG_MEND (2026-12-24, order 255: "so that they are perfect"): a song file may carry `mends`, the notes its own recording contradicts, each
// found by two measurements that do not use the app's reading (pitch in time and in overtones). [time, was, now]: another name;
// [time, was, null]: not played, left out; [time, null, now]: played but not written, put in. The notes above stay as they were read.
// A mend whose note is not there any more does nothing. OFF: SONG_MEND.ON = false (the reading as it was, build 939).
export const SONG_MEND = { ON: true };
export function mendPass(p) {
  if (!Array.isArray(p.mends) || !p.mends.length) return p;
  const lv = Array.isArray(p.levels) && p.levels.length === p.notes.length ? p.levels : null, mid = lv ? [...lv].sort((a, b) => a - b)[lv.length >> 1] : 0;
  let rows = p.notes.map((n, i) => ({ n: [...n], v: lv && lv[i] }));
  for (const [t, was, now] of p.mends) {
    if (now && !NOTES[now]) continue;
    const k = was ? rows.findIndex((r) => Math.abs(r.n[0] - t) < 0.002 && r.n[1] === was) : -1;
    if (was && k < 0) continue;
    if (!was) { const j = rows.findIndex((r) => r.n[0] > t), at = j < 0 ? rows.length : j; rows.splice(at, 0, { n: [t, now, (rows[at - 1] || rows[at]).n[2]], v: mid }); }
    else if (now) rows[k].n[1] = now;
    else rows.splice(k, 1);
  }
  let prev = null;   // the repeat mark again, from the names as they are now
  for (const { n } of rows) { const g = n[3] === 'g', same = prev && prev[1] === n[1] && prev[2] === n[2]; if (!g) { if (same) n[3] = 'r'; else if (n[3] === 'r') { if (n.length > 4) n[3] = ''; else n.length = 3; } } prev = n; }
  return { ...p, mends: undefined, notes: rows.map((r) => r.n), ...(lv ? { levels: rows.map((r) => r.v) } : {}) };
}
// PHRASE_LINES (2026-12-24, the owner: "so that they are perfect, so that anyone can ... go one by one"): the six songs of SONG_SET came
// with the reader's page breaks as lines, one every 3 seconds or so: 60 of 117 cuts fell in the middle of a run and most rests lay inside
// a line. Here a line ends where the music does. For every place between two groups of notes a value: the pause after the group (against
// the song's usual step), a held or repeated home note, and the start of a turn of notes that comes back in the song (so the same tune
// gives the same line each time). The best set of cuts wins; a line holds 3 to 12 notes and at most MAX groups (LINE_MAX, below), and a cut in a run
// that goes straight on costs most. Notes, names and times never change. Only for a version that asks for it (phrases: true).
// OFF: PHRASE_LINES.ON = false (the lines as written in the file, build 939).
export const PHRASE_LINES = { ON: true, MAX: 8 };
// kept: the times (ms) of the notes Simple keeps; a line then holds 3 notes or more in Simple too, so both versions share their line numbers.
export function phraseLines(notes, home = null, kept = null) {
  const main = notes.filter((n) => n[3] !== 'g' && NOTES[n[1]]); if (main.length < 6) return notes;
  const gaps = main.slice(1).map((n, i) => n[0] - main[i][0]).sort((a, b) => a - b), step = gaps[gaps.length >> 1];
  const G = [];   // groups: the same note again within two steps
  for (const n of main) { const g = G[G.length - 1]; const k = !kept || kept.has(Math.round(n[0] * 1000)) ? 1 : 0; if (g && g.key === n[1] && n[0] - g.last < 2 * step && g.n < 12) { g.last = n[0]; g.n++; g.k += k; } else G.push({ key: n[1], t: n[0], last: n[0], n: 1, k }); }
  const N = G.length, tone = NOTES[home] ? NOTES[home].midi : null, atHome = (g) => tone != null && Math.abs((((NOTES[g.key].midi - tone) % 12) + 18) % 12 - 6) < 0.3;
  const four = new Map(), turn = (i) => (i >= 0 && i + 4 <= N ? G.slice(i, i + 4).map((g) => g.key).join(' ') : '');
  for (let i = 0; i + 4 <= N; i++) four.set(turn(i), (four.get(turn(i)) || 0) + 1);
  const times = (i) => four.get(turn(i)) || 0;
  const worth = G.map((g, i) => {   // of a cut BEFORE group i
    if (!i) return 0;
    const a = G[i - 1], pause = (g.t - a.last) / step;
    let v = pause < 1.25 ? -1.2 : Math.min(2.4, 1.6 * (pause - 1.25));
    if (a.key === g.key && pause < 2) v -= 1.2;
    if (atHome(a) && (a.n > 1 || pause >= 1.4)) v += 0.8;
    if (times(i) > 1 && times(i) > times(i - 1)) v += 1;
    return v;
  });
  const best = Array(N + 1).fill(-Infinity), from = Array(N + 1).fill(0); best[0] = 0;
  for (let b = 1; b <= N; b++) {
    let n = 0, k = 0, inside = 0;
    for (let a = b - 1; a >= 0 && b - a <= PHRASE_LINES.MAX; a--) {
      n += G[a].n; k += G[a].k; if (a < b - 1) inside += Math.max(0, worth[a + 1] - 0.8);
      if (n > 12 && b - a > 1) break;
      const small = n < 3 || k < 3 ? 6 : n < 5 ? 0.7 : 0, v = best[a] + (a ? worth[a] : 0) - small - 0.6 * inside - 0.5;
      if (v > best[b]) { best[b] = v; from[b] = a; }
    }
  }
  const starts = []; for (let b = N; b > 0; b = from[b]) starts.unshift(G[from[b]].t);
  let prev = null, k = 0;
  return notes.map((n) => {
    while (k < starts.length && n[0] >= starts[k] - 1e-6) k++;
    const line = Math.max(1, k), out = [n[0], n[1], line, ...n.slice(3)];
    if (n[3] === 'r' && prev && prev[2] !== line) out.splice(3, 1, ...(n.length > 4 ? [''] : []));
    else if (!n[3] && prev && prev[1] === n[1] && prev[2] === line && prev[3] !== 'g') out[3] = 'r';
    prev = out; return out;
  });
}
// The lines of a version that asks for them: cut on Main, and once more when Simple is left with a line of one or two notes.
const linedAs = new WeakMap();   // pass -> { file, cut }: its notes with both line numberings, for the saved ticks (phraseMove)
function phraseCut(p, s, v) {
  const maqam = s.maqamRead, home = maqam && maqam.tonic, cut = phraseLines(p.notes, home);
  const simple = simplified({ ...v, passes: [{ ...p, notes: cut }] }, maqam).passes[0].notes, size = new Map();
  for (const n of cut) size.set(n[2], 0); for (const n of simple) size.set(n[2], size.get(n[2]) + 1);
  return [...size.values()].every((k) => k >= 3) ? cut : phraseLines(p.notes, home, new Set(simple.map((n) => Math.round(n[0] * 1000))));
}
// Ticks are saved by line number, so other lines would show ticks nobody earned (js/app.js moves them once, and back when the
// switch is turned off). For one version of a song: { pass, lines: { new line: [the old lines its notes stood in] }, same: [new lines that are
// exactly an old line, as [new, old]] }, or null for a song without phrase lines. A note only one of the two shows counts to the old line it falls in.
export function phraseMove(s, vid, on = PHRASE_LINES.ON) {
  const v = (s.versions || []).find((x) => x.phrases), p = v && v.passes[0], rows = p && linedAs.get(p); if (!rows || (vid !== v.id && vid !== 'simple')) return null;
  const built = (notes) => { const m = { ...v, passes: [{ ...p, notes }] }; return buildPass((vid === v.id ? m : simplified(m, s.maqamRead)).passes[0], true).notes; };
  const ms = (n) => Math.round(n.t * 1000), was = built(on ? rows.file : rows.cut), now = built(on ? rows.cut : rows.file), old = new Map(was.map((n) => [ms(n), n.line])), lines = {}, size = {}, count = {};
  for (const n of was) size[n.line] = (size[n.line] || 0) + 1;
  for (const n of now) { const o = old.get(ms(n)) ?? ((was.filter((x) => x.t <= n.t).pop() || was[0]).line), l = (lines[n.line] ||= []); if (!l.includes(o)) l.push(o); count[n.line] = (count[n.line] || 0) + 1; }
  // into: each old line -> the new line where most of its notes stand now (a tie: the earlier one)
  const at = new Map(now.map((n) => [ms(n), n.line])), share = {}, into = {};
  for (const n of was) { const l = at.get(ms(n)) ?? ((now.filter((x) => x.t <= n.t).pop() || now[0]).line), c = (share[n.line] ||= {}); c[l] = (c[l] || 0) + 1; }
  for (const [o, c] of Object.entries(share)) into[o] = +Object.keys(c).sort((x, y) => c[y] - c[x] || x - y)[0];
  return { pass: p.id, into, lines, same: Object.keys(lines).filter((n) => lines[n].length === 1 && size[lines[n][0]] === count[n]).map((n) => [+n, lines[n][0]]) };
}
// TICKS_FOLLOW (2026-12-25): "Update the notes" of an upload can cut its lines in other places, and the ticks stayed at the old numbers:
// a line he never played looked learned. ON: they go with the notes (js/app.js moveByLine), found by their time in the recording. ON false: as in 955.
export const TICKS_FOLLOW = { ON: true };
const TICK_NEAR = 0.06;   // s: a new reading writes the same stroke at most this much earlier or later
/** was, now: the same upload before and after (both prepared by addSong); shown: how the screen builds a pass (with or without the unsure notes). As phraseMove, or null when every line kept its number and notes. */
export function readMove(was, now, vid, shown = (s, p) => buildPass(p, true)) {
  if (!TICKS_FOLLOW.ON || !was || !now || was === now || !was.mine || !now.mine) return null;
  const of = (s) => { const v = (s.versions || []).find((x) => x.id === vid), p = v && v.passes && v.passes[0]; if (!p) return null; const t0 = s.versions[0].media?.starts?.p1 ?? 0; return { p, notes: shown(s, p).notes.filter((n) => !n.grace).map((n) => ({ t: n.t + t0, key: n.key, line: n.line })) }; };
  const A = of(was), B = of(now); if (!A || !B || !A.notes.length || !B.notes.length) return null;
  const near = (L, n) => { let b = null, d = TICK_NEAR + 1e-9; for (const x of L) if (Math.abs(x.t - n.t) < d) { b = x; d = Math.abs(x.t - n.t); } return b; };
  const lineIn = (L, n) => (near(L, n) || L.filter((x) => x.t <= n.t).pop() || L[0]).line;
  const lines = {}, into = {}, share = {}, size = {}, count = {}, kept = {};
  for (const n of A.notes) { size[n.line] = (size[n.line] || 0) + 1; const l = lineIn(B.notes, n), c = (share[n.line] ||= {}); c[l] = (c[l] || 0) + 1; }
  for (const n of B.notes) { const o = lineIn(A.notes, n), l = (lines[n.line] ||= []); if (!l.includes(o)) l.push(o); count[n.line] = (count[n.line] || 0) + 1; if (near(A.notes, n)) kept[n.line] = (kept[n.line] || 0) + 1; }
  for (const [o, c] of Object.entries(share)) into[o] = +Object.keys(c).sort((x, y) => c[y] - c[x] || x - y)[0];
  const same = Object.keys(lines).filter((n) => lines[n].length === 1 && size[lines[n][0]] === count[n] && kept[n] === count[n]).map((n) => [+n, lines[n][0]]);
  if (Object.entries(lines).every(([n, o]) => o.length === 1 && o[0] === +n) && Object.entries(into).every(([o, n]) => +o === n)) return null;
  return { pass: B.p.id, into, lines, same };
}
// The saved ticks (key -> record) under their new line numbers. A new line keeps a tick only when EVERY old line it takes notes from
// had it, and then the weakest of them; joins of two lines go (they were other joins). Keys of other songs stay as they are.
// Nothing he practised disappears (2026-12-25: 153 of 335 lines practised alone lost everything): the new line that holds most of an old
// line's notes is at least BEGUN (heard, or one clean run where the old line had one or more). Never finished: that is earned on all its notes.
const lineRight = (t) => (t.pass ?? t.score >= 70 ? 1e6 : 0) + (t.speed || 0) * 1e3 + (t.score || 0);
export function moveTicks(all, s, move) {
  const pre = `${s.id}/${move.pass}/`, out = {};
  for (const [k, r] of Object.entries(all)) if (!(k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length))) && !(k.startsWith(s.id + '/') && /\/join-\d+$/.test(k))) out[k] = r;
  for (const [n, olds] of Object.entries(move.lines)) {
    const R = olds.map((o) => all[pre + o]); if (!R.every(Boolean)) continue;
    const rec = {}; for (const f of Object.keys(R[0])) if (R.every((r) => r[f] != null)) rec[f] = f === 'time' ? R.map((r) => r.time).sort((a, b) => lineRight(a) - lineRight(b))[0] : R.map((r) => r[f]).sort((a, b) => a - b)[0];
    if (Object.keys(rec).length) out[pre + n] = rec;
  }
  for (const [o, n] of Object.entries(move.into || {})) {
    const r = all[pre + o]; if (!r || !Object.keys(r).length) continue;
    const rec = { ...(out[pre + n] || {}) };
    if (r.heard && !rec.heard) rec.heard = r.heard;
    if (!rec.slow && !rec.time && !rec.slowRun) { if (r.slowRun || r.slow || r.time) rec.slowRun = 1; else if (r.slowRun != null) rec.slowRun ??= 0; }
    if (Object.keys(rec).length) out[pre + n] = rec;
  }
  return out;
}
// The way back. kept: { was, gave } of the move before this one: the records as they were under the numbers that come back now, and what
// that move made of them. A line nobody touched since is exactly as it was; practice done in between goes on top where it is better.
const sameRec = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isLine = (pre, k) => k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length));
function betterOf(a, b) {
  if (!a || !b) return a || b;
  const r = { ...a };
  for (const [f, x] of Object.entries(b)) r[f] = r[f] == null ? x : f === 'time' ? (lineRight(x) > lineRight(r.time) ? x : r.time) : typeof x === 'number' && typeof r[f] === 'number' ? Math.max(x, r[f]) : r[f];
  return r;
}
export function carryTicks(all, s, move, kept) {
  const out = moveTicks(all, s, move); if (!kept || !kept.was || !kept.gave) return out;
  const { was, gave } = kept, pre = `${s.id}/${move.pass}/`, from = {};
  for (const [n, olds] of Object.entries(move.lines)) from[n] = new Set(olds.map(String));
  for (const [o, n] of Object.entries(move.into || {})) (from[n] ||= new Set()).add(o);
  for (const k of Object.keys(was)) if (k.startsWith(s.id + '/') && (/\/join-\d+$/.test(k) || (isLine(pre, k) && !from[k.slice(pre.length)]))) out[k] = was[k];
  for (const [n, olds] of Object.entries(from)) {
    const k = pre + n, r = [...olds].some((o) => !sameRec(all[pre + o], gave[pre + o])) ? betterOf(was[k], out[k]) : was[k];
    if (r) out[k] = r; else delete out[k];
  }
  return out;
}
// By ear keeps its lines per version ("song/version/pass/line", "/every" for all notes): only a line that is still the same line keeps its place.
export function moveEar(all, s, vid, move) {
  const pre = `${s.id}/${vid}/${move.pass}/`, to = new Map(move.same.map(([n, o]) => [String(o), n])), out = {};
  for (const [k, r] of Object.entries(all)) {
    const m = k.startsWith(pre) && /^(\d+|join-\d+)(\/every)?$/.exec(k.slice(pre.length));
    if (!m) out[k] = r; else if (to.has(m[1])) out[pre + to.get(m[1]) + (m[2] || '')] = r;
  }
  return out;
}
export function carryEar(all, s, vid, move, kept) {
  const out = moveEar(all, s, vid, move); if (!kept || !kept.was || !kept.gave) return out;
  const pre = `${s.id}/${vid}/${move.pass}/`, from = new Map(move.same.map(([n, o]) => [String(n), o]));
  for (const [k, r] of Object.entries(kept.was)) {
    const m = k.startsWith(pre) && /^(\d+|join-\d+)(\/every)?$/.exec(k.slice(pre.length)); if (!m) continue;
    const src = from.has(m[1]) ? pre + from.get(m[1]) + (m[2] || '') : null;
    if (!src || sameRec(all[src], kept.gave[src])) out[k] = r;
  }
  return out;
}
function prepare(s) {
  if (SONG_MEND.ON) for (const v of s.versions) if (v.passes && v.passes.some((p) => p.mends)) v.passes = v.passes.map(mendPass);
  for (const v of s.versions) if (v.phrases) for (const p of v.passes) { const file = p.notes, cut = phraseCut(p, s, v); linedAs.set(p, { file, cut }); if (PHRASE_LINES.ON) p.notes = cut; }
  // exercises: each version is its own exercise, so its pass id is the version id (progress is kept per pass)
  for (const v of s.versions) if (v.lines && !v.passes) v.passes = [pacedPass(v, s.exercise ? v.id : 'p1')];
  if (!s.exercise && !s.versions.some((v) => v.id === 'simple')) {
    const simple = simplified(s.versions[0], s.maqamRead);
    s.versions.splice(1, 0, simple);
  }
  return s;
}
for (const s of SONGS) prepare(s);
// My songs (js/my-songs.js): a song made on the phone from a recording, prepared like the built-in ones
export function addSong(s) {
  prepare(s);
  const k = SONGS.findIndex((x) => x.id === s.id); if (k >= 0) SONGS[k] = s; else SONGS.push(s);
  clearBuilt(); return s;
}
export function removeSong(id) { const k = SONGS.findIndex((x) => x.id === id); if (k >= 0) SONGS.splice(k, 1); clearBuilt(); }

// Songs the owner asked for that still need a video to transcribe (shown in the song list).
export const WANTED = [
  { title: 'نساي', titleEn: 'Nassay', artist: 'Abadi Al Johar' },
  { title: 'سكة طويلة', titleEn: 'Sikka Tawila', artist: 'Abadi Al Johar' },
  { title: 'يوم كنتي', titleEn: 'Yom Kenti', artist: 'Khaled Abdulrahman' },
];

// Expand a pass into note objects the app uses. mainOnly drops decorations ('g') only;
// each kept note then lasts until the next kept note.
let built = new WeakMap(), builtMain = new WeakMap();
// when the oud's strings change (Settings), notes are placed again: forget built passes
export function clearBuilt() { built = new WeakMap(); builtMain = new WeakMap(); }
// A practice song made by the app (Your hard notes, 2026-11-27): prepared like the built-in ones, then listed in SONGS
// (replacing an older copy with the same id).
export function useSong(s) {
  for (const v of s.versions) if (v.lines) v.passes = [pacedPass(v, s.exercise ? v.id : 'p1')];
  const k = SONGS.findIndex((x) => x.id === s.id); if (k >= 0) SONGS[k] = s; else SONGS.push(s);
  clearBuilt(); return s;
}
export const TREM_GROUP = true;
// TREM_SHOW (2026-12-05, the owner: "It shows the same string, how many plucked, how many numbers of times, and tremolos.
// I don't think they should be treated as one."): only a span the app PLAYS as a tremolo (The Ear gave it a way: js/plucks.js
// plays a span only by its way) is shown as a tremolo, and its chip counts the STROKES the app plays, not the written notes.
// A passage from 'flow' (several notes, each stroke with its own key) is shown as one chip per run of one note; a touch of
// another note under TOUCH_MAX strokes is folded into the run around it and named under its chip ("+ سي"). A run whose
// written notes are all heard-only still gets its chip (its notes are shown as main: the player plays them the same way).
// TREM_SHOW = false: as TREM_GROUP alone (every span grouped, written notes counted, flow passages as written).
export const TREM_SHOW = true;
const TOUCH_MAX = 3;
const pcOf = (m) => (((Math.round(m * 2) / 2) % 12) + 12) % 12;
function strokeTimes(sp, mine) {   // the strokes js/plucks.js tremoloNotes plays for a span, by its way
  const w = sp.way || {};
  if ((w.mode === 'flow' || w.mode === 'times') && sp.times && sp.times.length) return sp.times.slice();
  if (w.mode === 'own') return [...(sp.times || []), ...mine.map((n) => n.t).filter((t) => !(sp.times || []).some((u) => Math.abs(u - t) < 0.04))].sort((a, b) => a - b);
  const k = Math.max(1, sp.count || Math.floor((sp.t1 - sp.t0) * sp.rate + 0.5) + 1), t0 = sp.start ?? sp.t0;
  return Array.from({ length: k }, (_, i) => t0 + i / sp.rate);
}
function showTremolo(sp, k, list) {
  const inWin = (n) => n.t >= sp.t0 - 0.03 && n.t <= sp.t1 + 0.03;
  let segs;
  if (sp.alternating && sp.way?.mode === 'flow' && sp.times?.length && NOTES[sp.key] && NOTES[sp.key2]) {
    // One alternating gesture. The ordinary flow logic would fold every
    // single stroke into a short touch and could lose the starting key.
    const mine = list.filter(n => inWin(n) && (n.key === sp.key || n.key === sp.key2));
    segs = [{ key: sp.key, times: sp.times.slice(), touches: new Set([sp.key2]), mine, alternating: true }];
  } else if (sp.from === 'flow' && sp.keys && sp.times && sp.keys.length === sp.times.length) {
    const runs = [];   // runs of one key, then touches (TOUCH_MAX strokes or fewer) folded into the run before (or after, at the start)
    sp.keys.forEach((key, i) => { const r = runs[runs.length - 1]; if (r && r.key === key) r.times.push(sp.times[i]); else runs.push({ key, times: [sp.times[i]], touches: new Set() }); });
    segs = [];
    runs.forEach((r, i) => {
      const last = segs[segs.length - 1], touch = r.times.length <= TOUCH_MAX && runs.length > 1;
      if (last && (last.key === r.key || touch)) { last.times.push(...r.times); if (last.key !== r.key) last.touches.add(r.key); r.touches.forEach((x) => last.touches.add(x)); }
      else if (!last && touch && runs[i + 1]) { runs[i + 1].times.unshift(...r.times); runs[i + 1].touches.add(r.key); }
      else segs.push(r);
    });
    const pcs = new Set(sp.keys.map((x) => NOTES[x] && pcOf(NOTES[x].midi)));
    segs.forEach((g) => { g.mine = []; });
    list.filter((n) => inWin(n) && pcs.has(pcOf(n.midi))).forEach((n) => { const g = [...segs].reverse().find((x) => x.times[0] <= n.t + 0.03) || segs[0]; g.mine.push(n); });
  } else {
    const mine = list.filter((n) => inWin(n) && Math.abs(n.midi - sp.midi) < 0.3);
    segs = [{ key: (mine[0] && mine[0].key) || sp.key, times: strokeTimes(sp, mine), touches: new Set(), mine }];
  }
  segs.forEach((g, j) => {
    if (!g.mine.length || !NOTES[g.key]) return;
    const seg = { span: k + 1, id: `${k + 1}.${j}`, key: g.key, times: g.times.sort((a, b) => a - b), touches: [...g.touches].filter((x) => NOTES[x]), noteTimes: [] };
    const allGrace = g.mine.every((n) => n.grace);
    if (g.alternating) seg.alternating = true;
    seg.allGrace = allGrace;
    seg.noteTimes = g.mine.filter((n) => allGrace || !n.grace).map((n) => n.t).sort((a, b) => a - b);   // its MAIN notes: every view shows them
    g.mine.forEach((n) => { n.tremSpan = k + 1; n.tremSeg = seg; if (allGrace) n.grace = false; });
  });
}
export const LEVEL_SOFT = true, LEVEL_SPAN = 4;
export const ORN_KINDS = ['grace', 'mordent', 'trill'];
export function buildPass(p0, mainOnly = false) {
  const cache = mainOnly ? builtMain : built;
  if (cache.has(p0)) return cache.get(p0);
  // "Main notes only" hides decorations ('g') but keeps repeated picks ('r'): repeats are the rhythm of the
  // song (فا ×4), and removing them made every song sound wrong and off-time (owner, 2026-11-22).
  // levels (made songs since 2026-12-01): each note's strength in dB, one per note, played as its gain; a song without
  // levels plays every note at one strength, as before
  // TREM_SHOW: a tremolo the app plays whose written notes are all heard-only is kept in "main notes only" too (shown, practised
  // and played as in the whole pass: else practice drops a tremolo Listen plays and leaves a gap there)
  const keepTrem = mainOnly && TREM_GROUP && TREM_SHOW && p0.tremolo && p0.tremolo.some((sp) => sp.way) ? new Set(buildPass(p0).notes.filter((n) => n.tremSeg && n.tremSeg.allGrace).map((n) => n.i)) : null;
  const lv = p0.levels, keepNote = (n, i) => !mainOnly || n[3] !== 'g' || (keepTrem && keepTrem.has(i));
  const p = mainOnly ? { ...p0, notes: p0.notes.filter(keepNote), levels: lv && lv.filter((_, i) => keepNote(p0.notes[i], i)) } : p0;
  // LEVEL_SOFT (2026-12-11, a review of the playback: a phone mic's per-note levels jump -12..+8 dB, so playback whispered
  // one note and blasted the next): each level is taken from the pass's median and soft-compressed into +-LEVEL_SPAN dB
  // (4 * tanh(d / 4): small steps stay as measured, big ones are tamed smoothly, never clipped flat)
  let lvMed = 0;
  if (LEVEL_SOFT && p.levels) { const v = p.levels.filter((x) => x != null).sort((a, b) => a - b); lvMed = v.length ? v[v.length >> 1] : 0; }
  const levelDb = (x) => (LEVEL_SOFT ? LEVEL_SPAN * Math.tanh((x - lvMed) / LEVEL_SPAN) : Math.max(-12, Math.min(8, x)));
  // ORN_CARRY (2026-12-13, ornaments phase 4): an upload's main note may carry its ornament as its fifth field
  // ({kind, midi, len, way, ...}, js/upload-analyze.js ornPass); it rides on the note object as `orn` (full and main-notes
  // passes alike). A note without one gets no `orn` key at all, so built-in songs build exactly as before.
  const list = p.notes.map(([t, key, line, flag, orn], i) => {
    const next = i + 1 < p.notes.length ? p.notes[i + 1][0] : p.end;
    if (!NOTES[key]) throw new Error(`Unknown note key "${key}"`);
    const dur = +(next - t).toFixed(3);
    // quick: a real note, but so short that a phone mic may not catch it cleanly
    return { i, t, dur, key, line, grace: flag === 'g', rep: flag === 'r', quick: flag !== 'g' && dur < 0.16, ...NOTES[key],
      ...(flag === 'u' ? { unsure: true } : {}),   // UNSURE_SEEN (js/notes.js): an unsure note practised with "All notes" on (js/app.js practisePass)
      ...(orn && typeof orn === 'object' && ORN_KINDS.includes(orn.kind) && Number.isFinite(orn.midi) ? { orn } : {}),
      // held within -12..+8 dB here too (as js/upload-analyze.js writes them since .15): a song saved while .14 was live
      // can hold unbounded levels, and the player must stay safe whatever a saved song holds
      ...(p.levels && p.levels[i] != null ? { gain: +(0.9 * 10 ** (levelDb(p.levels[i]) / 20)).toFixed(4) } : {}) };
  });
  // the song as loud as with one strength (lead, 2026-12-01): with levels, every gain is scaled so that their power mean is
  // the one strength (0.9) every note had before; the steps between notes stay as measured
  if (p.levels) {
    const g = list.map((n) => n.gain ?? 0.9), k = 0.9 / Math.sqrt(g.reduce((s, x) => s + x * x, 0) / (g.length || 1));
    list.forEach((n, i) => { n.gain = +(g[i] * k).toFixed(4); });
  }
  // TREM_GROUP (2026-12-03, the owner: a tremolo shown as one group "xN tremolo"): a note inside a made song's tremolo
  // span (p.tremolo, song time, the span's own note) carries the span's number, so groupsOf keeps the span's strokes in
  // one group however close they are. A span from 'flow' (TREM_FLOW, js/upload-analyze.js: a passage that moves between
  // notes, its strokes each with their own key) marks no note: its written notes are shown and practised as written.
  if (TREM_GROUP && !TREM_SHOW && p.tremolo && p.tremolo.length) {
    p.tremolo.forEach((sp, k) => list.forEach((n) => { if (sp.from !== 'flow' && n.t >= sp.t0 - 0.03 && n.t <= sp.t1 + 0.03 && Math.abs(n.midi - sp.midi) < 0.3) n.tremSpan = k + 1; }));
  }
  if (TREM_GROUP && TREM_SHOW && p.tremolo && p.tremolo.length) p.tremolo.forEach((sp, k) => { if (sp.way) showTremolo(sp, k, list); });
  const lineMap = LINE_SPLIT ? splitLines(list) : null;
  const out = { id: p.id, title: p.title, end: p.end, notes: list, mainOnly, ...(lineMap ? { lineMap } : {}) };
  cache.set(p0, out);
  return out;
}

// LINE_SPLIT (2026-12-06, the owner: "for the songs in the app its complicated and not smooth to use and learn on, because
// some lines are really long some are short, long lines are harder to memorize and learn all at once they should be
// splitted"): a line holding more than LINE_MAX groups of notes (as Slowly asks them: a repeat or a tremolo is one group)
// is cut in two at its longest pause between groups, each piece LINE_MIN groups or more, again until every piece holds
// LINE_MAX or fewer. Notes, their times and how they are played or judged never change: only which line a note is in
// (the song standard's lesson layer: "lines split at long notes"). Measured on the built-in songs: 356 lines, median 5
// groups, the longest 16 (Ahib al-Lail Simple); 18 lines hold more than 8. A heard-only note goes with the piece its time
// falls in. lineMap: the old line -> its new lines (js/app.js moves saved progress once). LINE_SPLIT = false: as before.
export const LINE_SPLIT = true, LINE_MAX = 8, LINE_MIN = 3;
function splitLines(list) {
  const byLine = new Map(); for (const n of list) { if (!byLine.has(n.line)) byLine.set(n.line, []); byLine.get(n.line).push(n); }
  const olds = [...byLine.keys()].sort((a, b) => a - b), map = {}; let next = 0;
  for (const old of olds) {
    const notes = byLine.get(old), G = groupsOf(notes.filter((n) => !n.grace));
    const cuts = [];   // the start times of the groups that begin a new piece
    const cut = (a, b) => {   // groups a..b-1
      if (b - a <= LINE_MAX) return;
      let best = -1, bv = -1;
      for (let k = a + LINE_MIN; k <= b - LINE_MIN; k++) {
        const prev = G[k - 1], gap = G[k].t - prev.notes[prev.notes.length - 1].t, mid = Math.abs((k - a) / (b - a) - 0.5);
        const v = gap * (1 - mid);   // the longest pause, the middle of the line preferred
        if (v > bv) { bv = v; best = k; }
      }
      if (best < 0) return;
      cuts.push(G[best].t); cut(a, best); cut(best, b);
    };
    cut(0, G.length); cuts.sort((x, y) => x - y);
    map[old] = [];
    for (let k = 0; k <= cuts.length; k++) map[old].push(++next);
    for (const n of notes) { let k = 0; while (k < cuts.length && n.t >= cuts[k] - 1e-6) k++; n.line = map[old][k]; }
  }
  return map;
}
// SAME_LINES (2026-12-22): Listen plays every written note (full), the lesson shows the pass he practises (shown), and each
// counted its own lines. A line of unsure notes only has no line in the lesson, so from there on Listen played another line
// than the one on the screen. Here each played note takes the line it has in the lesson; a note the lesson does not show
// goes with the next shown note of its own written line, else with the shown note before it. Same lines already: unchanged.
const SAME_LINES = true;   // off: Listen counts its own lines again (build 927)
const likeOf = new WeakMap();
export function linesLike(full, shown, raw) {
  if (!SAME_LINES) return full;
  const was = likeOf.get(shown); if (was && was.full === full) return was.out;
  const ms = (n) => Math.round(n.t * 1000), at = new Map(shown.notes.map((n) => [ms(n), n.line]));
  let out = full;
  if (full.notes.some((n) => at.has(ms(n)) && at.get(ms(n)) !== n.line)) {
    const N = full.notes, line = N.map((n) => at.get(ms(n)) ?? 0), own = (i) => raw.notes[i][2];
    for (let i = N.length - 2; i >= 0; i--) if (!line[i] && line[i + 1] && own(i) === own(i + 1)) line[i] = line[i + 1];
    for (let i = 1; i < N.length; i++) if (!line[i]) line[i] = line[i - 1];
    for (let i = N.length - 2; i >= 0; i--) if (!line[i]) line[i] = line[i + 1];
    out = { ...full, notes: N.map((n, i) => ({ ...n, line: line[i] })) };
  }
  likeOf.set(shown, { full, out });
  return out;
}
export function linesOf(notes) {
  const out = [];
  for (const n of notes) (out[n.line - 1] ||= []).push(n);
  return out.filter(Boolean);
}

// Group a note with the repeated picks that follow it: فا فا فا فا -> one group of 4; a tremolo's strokes -> one group
// (TREM_GROUP), shown as "×N رش" (xLabel; TREM_LABEL 2026-12-12, tremolo critic round 2: رش, the word the lessons and the
// how-to use, not "tremolo"; the label sits inside the chip, style-tremolo.css).
export const xLabel = (g) => `×${g.count}${g.tremSpan && g.count > 2 ? ' رش' : ''}`;   // two strokes are just "×2" (lead, 2026-12-03)
export const touchLabel = (g) => (g.tremSeg && g.tremSeg.touches.length ? (g.tremSeg.alternating ? '↔ ' : '+ ') + g.tremSeg.touches.map((x) => NOTES[x].ar).join(' ') : '');   // TREM_SHOW: the other notes a flow tremolo touches
export function groupsOf(notes, { splitRepeats = false } = {}) {   // splitRepeats: In time (SPLIT_REPEATS), each repeated pick its own chip
  const g = [];
  for (const n of notes) {
    const last = g[g.length - 1];
    if (last && n.tremSeg && last.tremSeg === n.tremSeg) { last.notes.push(n); last.count++; last.dur += n.dur; }   // TREM_SHOW: one chip per run of a tremolo, whatever was written in it
    else if (last && !n.tremSeg && !last.tremSeg && last.key === n.key && ((n.rep && !splitRepeats) || (n.tremSpan && last.tremSpan === n.tremSpan))) { last.notes.push(n); last.count++; last.dur += n.dur; }
    else if (n.tremSeg) { const N = NOTES[n.tremSeg.key]; g.push({ ...n, ...N, key: n.tremSeg.key, notes: [n], count: 1 }); }
    else g.push({ ...n, notes: [n], count: 1 });
  }
  for (const x of g) if (x.count > 1) {   // UNSURE_STROKE (js/notes.js): one unsure stroke marks the group; unsureOf says how many when not all
    const u = x.notes.filter((n) => n.unsure).length;
    if (u === x.count || (u && SHOW.UNSURE_STROKE)) x.unsure = true; else delete x.unsure;
    if (x.unsure && u < x.count) x.unsureOf = u;
  }
  // TREM_SHOW: a tremolo chip counts the strokes the app plays from its first note to the next piece of the same run (a run
  // cut by a line or another note is shown in pieces, the strokes shared out by time, never counted twice)
  for (const x of g) {
    const sg = x.tremSeg; if (!sg) continue;
    const main = x.notes.filter((n) => !n.grace); if (!main.length) continue;   // a piece of heard-only notes alone (all-notes view): counts as written
    const first = main[0].t, lastT = main[main.length - 1].t, nextT = sg.noteTimes.find((t) => t > lastT + 1e-6);
    const from = first <= sg.noteTimes[0] + 1e-6 ? -Infinity : first, to = nextT ?? Infinity;
    x.written = x.count; x.count = Math.max(1, sg.times.filter((t) => t >= from - 1e-6 && t < to - 1e-6).length);
  }
  return g;
}
