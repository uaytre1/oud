// SHADE_RUN (2026-12-23, Claude; on since build 932): a si or mi whose shade changes inside a song. The reader gives each degree one shade for the
// whole song (si flat OR si half flat). Players change it for a phrase: in one real song 5 of 5 si in seconds 16 to 20 sound
// half flat (58.4 to 58.7) while the si before and after are flat, and all were written flat: that passage sounded wrong.
// A run of two or more notes of the degree (at most GAP s apart) that ALL sound toward the other shade gets that shade, only
// while the other degrees around it are in tune (else the tuning drifts and nobody changed a shade). A note's pitch counts
// only when two measures agree: the reader's pYIN track and the comb of the sound (js/unsure-keep.js pitchOff). One note alone
// never changes. Notes are only renamed, to the sister shade, never moved, added or dropped.
// Measured (team folder, exam/shade-run-2026-12-23) on the app's real page, judged by CREPE, which the rule never uses: that song
// 9 si changed (7 sure, 2 unsure), all 9 sound 58.40 to 58.61; three other songs equal note for note. On the saved readings of
// 29 other recordings (6,535 sure notes) nothing changed. So: rare, and seen to act in ONE song so far.
// WRITE: r.melAfter ({t, from, to, last}), made at the very end of a reading (js/my-songs.js finishReading) by js/ear.js applyMelAfter. ON false: analyze() does not call it.
import { pitchOff } from './unsure-keep.js';
export const SHADE_RUN = { ON: true, OFF: 0.3, NEARER: 0.15, AGREE: 0.35, GAP: 4, AROUND: 2, MIN: 3, TUNE: 0.2, CONF: 0.3 };
export const SISTER = { si: 'siQ', siQ: 'si', siL: 'siLQ', siLQ: 'siL', mi: 'miN', miN: 'mi', miH: 'miHQ', miHQ: 'miH' };

const median = (a) => { const b = [...a].sort((p, q) => p - q), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
// y: the reader's 22050 Hz sound; track: its pYIN { t, m, c }; res: the finished reading; appKeys: NOTES. Returns how many sure notes change.
export function shadeRun(y, track, res, appKeys, K = SHADE_RUN) {
  const st = res.start || 0, off = res.offset || 0, mid = (k) => appKeys[k].midi, all = (res.notes || []).filter((n) => appKeys[n[1]]), sure = all.filter((n) => !(n.length > 3 && n[3] === 'g')); if (!track || sure.length < 5) return 0;
  const val = new Map();   // how far a note sits from its written name; null: the two measures disagree or hear nothing
  sure.forEach((n, i) => {
    const t = st + n[0], room = i + 1 < sure.length ? sure[i + 1][0] - n[0] : 0.4, e = Math.max(Math.min(t + room - 0.005, t + 0.25), t + 0.08), v = [];
    for (let j = Math.max(0, Math.floor((t + 0.03) * 22050 / 256) - 2); j < track.t.length && track.t[j] <= e; j++) if (track.t[j] >= t + 0.03 && track.c[j] >= K.CONF && Number.isFinite(track.m[j])) v.push(track.m[j]);
    const p = v.length >= 2 ? median(v) - off - mid(n[1]) : null; if (p == null || Math.abs(p) >= 1.2) return val.set(n, null);
    const c = pitchOff(y, t + 0.03, e, mid(n[1]) + off); val.set(n, Math.abs(p - c) <= K.AGREE ? (p + c) / 2 : null);
  });
  const away = (n) => { const v = val.get(n); return v != null && Math.abs(v) > K.OFF && Math.abs(v) - Math.abs(mid(n[1]) + v - mid(SISTER[n[1]])) >= K.NEARER; };
  const list = res.melAfter = res.melAfter || []; let made = 0;
  for (const k in SISTER) {
    let run = []; const close = () => {
      if (run.length < 2) return; const a = run[0][0], b = run.at(-1)[0], near = sure.filter((n) => !SISTER[n[1]] && val.get(n) != null && n[0] >= a - K.AROUND && n[0] <= b + K.AROUND).map((n) => val.get(n));
      if (near.length < K.MIN || Math.abs(median(near)) >= K.TUNE) return;
      const inside = (t) => t >= a - 0.01 && t <= b + 0.01;
      for (const n of all) if (n[1] === k && inside(n[0]) && (!val.has(n) || val.get(n) == null || away(n)) && !list.some((m) => m.t === n[0])) { list.push({ t: n[0], from: k, to: SISTER[k], last: true }); if (val.has(n)) made++; }
    };
    for (const n of sure.filter((q) => q[1] === k && val.get(q) != null)) { if (away(n) && (!run.length || n[0] - run.at(-1)[0] < K.GAP)) { run.push(n); continue; } close(); run = away(n) ? [n] : []; }
    close();
  }
  return made;
}
