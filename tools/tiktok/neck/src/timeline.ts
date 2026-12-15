// Which note sounds at a frame, and how long ago each course was plucked. Every event is tied to its note's onset
// frame: round(t_on x fps), the same rule as tools/tiktok/notes_export.mjs frame_on.
export type Note = {
  i: number; t_on: number; t_off: number; name_ar: string; string: number; finger: number; midi: number;
  risha: 'down' | 'up'; octave: string; repeat: number; group_count: number; grace?: boolean; line: number; group: number;
  card?: number; card_count?: number; card_pick?: number; page?: number; page_size?: number; // tools/tiktok/notes_export.mjs (phrase pages)
};

export const onsetFrame = (n: Note, fps: number) => Math.round(n.t_on * fps);

// the opening and the loop (owner, 2026-12-15, after the critique): 0 = the opening look (the song name biggest, the big
// note smaller), 1 = settled. 0-1.2 s opening, settles by 1.75 s; in the last LOOP_S of the video it grows back to the
// opening look, so the last frame looks like frame 0 and the loop does not jump.
export const LOOP_S = 0.5;
const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
export const settleOf = (t: number, durS: number) => Math.min(smooth((t - 1.2) / 0.55), smooth((durS - LOOP_S + 0.35 - t) / 0.35));
export const inTail = (frame: number, fps: number, durationInFrames: number) => frame >= durationInFrames - Math.round(LOOP_S * fps);

export function currentIndex(notes: Note[], frame: number, fps: number) {
  let i = -1;
  for (let k = 0; k < notes.length; k++) if (onsetFrame(notes[k], fps) <= frame) i = k; else break;
  return i;
}

// the last pluck of each course at or before this frame, and when the next note on another course came (the hand
// moved on: that course is then damped faster, as a player's fingers mute it)
export function ringing(notes: Note[], frame: number, fps: number) {
  const out: Record<number, { note: Note; age: number; movedAge: number | null }> = {};
  const cur = currentIndex(notes, frame, fps);
  for (let k = 0; k <= cur; k++) {
    const n = notes[k];
    out[n.string] = { note: n, age: (frame - onsetFrame(n, fps)) / fps, movedAge: null };
  }
  for (const c of Object.keys(out)) {
    const r = out[+c];
    const next = notes.find((m) => m.t_on > r.note.t_on && onsetFrame(m, fps) <= frame);
    if (next) r.movedAge = (frame - onsetFrame(next, fps)) / fps;
  }
  return out;
}
