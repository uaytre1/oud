// The oud neck, to scale along the strings (fretless: a note n half steps above its open string is pressed at
// 600 mm x (1 - 2^(-n/12)) from the nut, the same rule as js/app.js neckX with the app's 600 mm string), drawn
// horizontally: the pegbox on the left, the body on the right, course 1 (the thinnest) at the bottom, as the app does.
// Across the neck: an oud's fingerboard is about 44 mm wide at the nut and 56 mm at the body, drawn here 1.2 x so each
// course still reads on a phone; along the strings everything is to scale.

export const W = 1080;
export const H = 1920;
export const SCALE_MM = 600; // nut to bridge
export const OPEN = [60, 55, 50, 45, 43, 41]; // js/notes.js STRINGS, courses 1-6
// TikTok's buttons sit on the right in English and on the left in Arabic: the layout keeps 14 % clear on BOTH sides
export const SAFE_L = 151;
export const SAFE_R = 929;
export const SAFE_W = SAFE_R - SAFE_L;
// the neck and the cards stay clear of both button rails (owner, 2026-12-14/15: TikTok's like / comment rail is on the
// right in English and on the LEFT in Arabic; measured in TikTok's upload preview at x 916-1020 from y 960, so x 60-164
// mirrored): the neck spans x 180-900, the pegbox's string numbers clear of the left rail
export const NECK_L = 180;
export const NECK_R = 900;
export const PEG_X0 = NECK_L;
export const NUT_X = NECK_L + 86; // the nut's playing edge
export const PEG_CX = (PEG_X0 + NUT_X - 6) / 2;
export const MM = 3.0; // px per mm along the strings (3.35 before 2026-12-15; 3.0 keeps 7 half steps up, 200 mm, inside the neck)
export const JOINT_MM = 200; // where the neck meets the body (an oud neck is about 19-21 cm)
export const END_X = NECK_R; // the neck's right end: the strings fade out before it
export let CENTER_Y = 1005;
export const setCenterY = (y: number) => { CENTER_Y = y; };
export const SPACING_NUT = 31; // course to course at the nut, px (44 mm board x 1.2)
export const SPACING_JOINT = 39; // and at the body joint (56 mm x 1.2)
export const PAIR_GAP = 7; // the two strings of a course (x WIDTH_K)

export const xOfMm = (mm: number) => NUT_X + mm * MM;
export const mmOfX = (x: number) => (x - NUT_X) / MM;
export const pressMm = (semis: number) => SCALE_MM * (1 - 2 ** (-semis / 12));
export const semisOf = (midi: number, course: number) => midi - OPEN[course - 1];
// WIDTH_K: how much wider than 1.2 x life a design draws the neck (design D: a close-up); set once per render
export let WIDTH_K = 1;
export const setWidthK = (k: number) => { WIDTH_K = k; };
export const spacingAt = (x: number) => {
  const k = Math.min(1, Math.max(0, mmOfX(x) / JOINT_MM));
  return (SPACING_NUT + (SPACING_JOINT - SPACING_NUT) * k) * WIDTH_K;
};
export const courseY = (course: number, x: number) => CENTER_Y + (3.5 - course) * spacingAt(x);
// the strings of a course: courses 1-5 are pairs, course 6 a single bass string (the usual 11-string oud)
export const stringsOf = (course: number) => (course === 6 ? [0] : [-PAIR_GAP * WIDTH_K / 2, PAIR_GAP * WIDTH_K / 2]);
export const boardTop = (x: number) => courseY(6, x) - spacingAt(x) * 0.8;
export const boardBottom = (x: number) => courseY(1, x) + spacingAt(x) * 0.8;

// the app's colours (style.css): strings, the plucked string in pearl, brass for the finger and the risha
export const STRING = '#e6dccb';
export const ACTIVE = '#F7EDD9';
export const COURSE_COLOR: Record<number, string> = { 1: ACTIVE, 2: ACTIVE, 3: ACTIVE, 4: ACTIVE, 5: ACTIVE, 6: ACTIVE };
export const COURSE_NAME: Record<number, string> = { 1: 'دو', 2: 'صول', 3: 'ري', 4: 'لا', 5: 'صول', 6: 'فا' };
export const FINGER_NAME: Record<number, string> = { 1: 'السبابة', 2: 'الوسطى', 3: 'البنصر', 4: 'الخنصر' };
// the finger pill, in everyday Saudi words (the owner's wording, 2026-12-14, verbatim)
// one line for the string and the finger together (the owner's wording, 2026-12-14, verbatim)
// the cards say it in words, counted (the owner, 2026-12-14: «وتر ٢ فاضي»، «وتر ٣ إصبع اثنين»)
export const FINGER_WORD: Record<number, string> = { 0: 'فاضي', 1: 'إصبع واحد', 2: 'إصبع اثنين', 3: 'إصبع ثلاثة', 4: 'إصبع أربعة' };
export const FINGER_SHORT: Record<number, string> = { 1: 'إصبع أول', 2: 'إصبع ثاني', 3: 'إصبع ثالث', 4: 'إصبع رابع' };
export const FINGER_LABEL: Record<number, string> = { 0: 'وتر مفتوح (٠)', 1: 'الإصبع ١ — الأول', 2: 'الإصبع ٢ — الوسط', 3: 'الإصبع ٣ — الثالث', 4: 'الإصبع ٤ — الصغير' };
export const AD = (x: number | string) => String(x).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[+c]);

// the app's own tokens (style.css :root): pearl = ONLY "now" (the note, the finger dot, the lit string); brass is for buttons
export const BG = '#0f0c0a'; // the website's ebony (owner 2026-12-15: premium; the espresso read as AI)
export const CARD = '#1d1712';
export const CARD2 = '#2a2119';
export const TEXT = '#ede3d0';
export const MUTED = '#a99c87';
export const FAINT = '#988b77';
export const GOLD = '#d9ae62';
export const INK = '#1a1208';
export const PEARL1 = '#F7EDD9'; // warm pale-gold core for "now"
export const PEARL2 = '#F0DCB4'; // soft warm gold
export const PEARL_GLOW = 'rgba(235,203,146,.35)';
export const BRASS_HI = '#EBCB92';
export const CREAM = '#F6EFE4';
export const BOARD = '#0a0807';
export const BOARD_EDGE = '#241c15';
export const PEARL = '#F6EFE4'; // the big note
export const BRASS = PEARL1; // older name: the "now" colour
