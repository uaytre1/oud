// The oud neck, to scale along the strings (fretless: a note n half steps above its open string is pressed at
// 600 mm x (1 - 2^(-n/12)) from the nut, the same rule as js/app.js neckX with the app's 600 mm string), drawn
// horizontally: the pegbox on the left, the body on the right, course 1 (the thinnest) at the bottom, as the app does.
// Across the neck the spacing is drawn larger than life so each course reads on a phone.

export const W = 1080;
export const H = 1920;
export const SCALE_MM = 600; // nut to bridge
export const OPEN = [60, 55, 50, 45, 43, 41]; // js/notes.js STRINGS, courses 1-6
export const NUT_X = 176; // the nut's playing edge
export const MM = 3.15; // px per mm along the strings
export const JOINT_MM = 200; // where the neck meets the body (an oud neck is about 19-21 cm)
export const END_X = 900; // the right safe edge (TikTok's buttons beyond): the strings fade out before it
export const CENTER_Y = 1012;
export const SPACING_NUT = 60; // course to course at the nut, px
export const SPACING_JOINT = 70; // and at the body joint
export const PAIR_GAP = 11; // the two strings of a course

export const xOfMm = (mm: number) => NUT_X + mm * MM;
export const mmOfX = (x: number) => (x - NUT_X) / MM;
export const pressMm = (semis: number) => SCALE_MM * (1 - 2 ** (-semis / 12));
export const semisOf = (midi: number, course: number) => midi - OPEN[course - 1];
export const spacingAt = (x: number) => {
  const k = Math.min(1, Math.max(0, mmOfX(x) / JOINT_MM));
  return SPACING_NUT + (SPACING_JOINT - SPACING_NUT) * k;
};
export const courseY = (course: number, x: number) => CENTER_Y + (3.5 - course) * spacingAt(x);
// the strings of a course: courses 1-5 are pairs, course 6 a single bass string (the usual 11-string oud)
export const stringsOf = (course: number) => (course === 6 ? [0] : [-PAIR_GAP / 2, PAIR_GAP / 2]);
export const boardTop = (x: number) => courseY(6, x) - spacingAt(x) * 0.72;
export const boardBottom = (x: number) => courseY(1, x) + spacingAt(x) * 0.72;

// one colour per course, so the viewer can tell the strings apart (light enough for espresso wood, distinct by hue)
export const COURSE_COLOR: Record<number, string> = {
  1: '#ff8f7e', // coral
  2: '#ffd36b', // sun
  3: '#7fe3a6', // mint
  4: '#66c7ff', // sky
  5: '#b9a2ff', // violet
  6: '#ff9fd2', // rose
};
export const COURSE_NAME: Record<number, string> = { 1: 'دو', 2: 'صول', 3: 'ري', 4: 'لا', 5: 'صول', 6: 'فا' };
export const FINGER_NAME: Record<number, string> = { 1: 'السبابة', 2: 'الوسطى', 3: 'البنصر', 4: 'الخنصر' };
export const AD = (x: number | string) => String(x).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[+c]);

export const BRASS = '#f2b24c';
export const PEARL = '#f6e7cf';
export const BG = '#120a05';
