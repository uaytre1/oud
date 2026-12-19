// The two trial appearances share a private preference, scoped to Studio.
// A normal app visit never opts into a preview just because of a saved theme.
const options = ['folio', 'recital', 'original'];
// LOOKS (build 919, the owner, 2026-12-19: "apply them , make it a choice the user chooses what he likes"): Recital (dark)
// and Songbook (light) are a normal choice in Settings for everyone, saved on the device; Recital is the default (his
// favourite). The private trials of Astra's Studio stay behind the preview link (?studio=...), which alone sets
// data-preview. OFF: LOOKS.ON = false (the looks only through the preview link, as before).
export const LOOKS = { ON: true, DEFAULT: 'recital' };
// ASTRA_FEATURES (build 920, the owner: "see hidden files or stuff astra already worked on ... see if u can apply before step 3"):
// four of Astra's Studio features for everyone, each its own switch; the rest of her trials stay behind the preview link
// (list: the team folder's HANDOVER/20). SEARCH: song search on Songs; SPEEDS: 50/60/75/100 on a song's real recording
// and 0.6 in lessons; PHRASE_LOOP: loop one phrase from a lesson or Practice; CONTRAST: "One note apart" ear training.
// END_CUE (build 921): skip the TikTok end sound of an uploaded video (Astra's trial). Measured through the real page: on the
// دمعة حزن TikTok recording it removes the 2 false notes the end sound wrote after the song's last note (low فا, high صول,
// after the truth's last stroke at 45.99 s), no real note lost; on حب من تحب Player 1 nothing changes.
// EXPRESSIVE (build 922): Astra's expressive pluck sound ("sound C": each pluck's attack and level vary, so repeats do not
// sound alike) for everyone. The owner heard A (today) against B (expressive) on دمعة حزن: "astra is better apply it".
export const ASTRA = { SEARCH: true, SPEEDS: true, PHRASE_LOOP: true, CONTRAST: true, END_CUE: true, EXPRESSIVE: true };
export const astraOn = (k) => !!document.documentElement.dataset.preview || !!ASTRA[k];
export function initStudy() {
  const q = new URLSearchParams(location.search);
  let previous, choice;
  try {
    previous = sessionStorage.getItem('oud.study');
  } catch { /* temporary tab */ }
  const requested = q.get('studio') || previous;
  if (q.has('tiktok')) return;
  if (Object.values(ASTRA).some(Boolean)) document.documentElement.dataset.astra = 'on';   // ASTRA_FEATURES: their styles
  try {
    choice = localStorage.getItem('oud.studio.appearance');
  } catch { /* explicit URL still works */ }
  const fallback = options.includes(choice) ? choice : (LOOKS.ON ? LOOKS.DEFAULT : 'recital');
  if (!requested && !LOOKS.ON) return;
  const current = !requested || requested === 'preferred' || requested === 'inlay' ? fallback : requested;
  if (!options.includes(current)) return;

  const root = document.documentElement;
  if (requested) root.dataset.preview = 'local';
  const choices = document.querySelector('#studyChoices');
  const buttons = Array.from(choices?.querySelectorAll('button') || []);
  const apply = value => {
    if (value === 'original') delete root.dataset.study;
    else root.dataset.study = value;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.value === value));
    if (root.dataset.preview) { try { sessionStorage.setItem('oud.study', value); } catch { /* optional */ } }
  };
  apply(current);
  if (!choices) return;
  choices.hidden = false;
  for (const button of buttons) button.addEventListener('click', () => {
    const value = button.value;
    if (!options.includes(value)) return;
    apply(value);
    try { localStorage.setItem('oud.studio.appearance', value); } catch { /* tab preference only */ }
    if (root.dataset.preview) try {
      const url = new URL(location.href);
      url.searchParams.set('studio', value);
      history.replaceState(history.state, '', url);
    } catch { /* file and native WebViews can restrict history */ }
  });
}

export function woodPlate({ W, nut, top, bottom }) {
  if (!document.documentElement.dataset.study) return '';
  // Stretch only the grain, leaving the teaching coordinates untouched.
  return (
    '<image class="study-wood" href="studio-neck.svg" x="' +
    (nut + 1) +
    '" y="' +
    (top - 9) +
    '" width="' +
    (W - nut - 3) +
    '" height="' +
    (bottom - top + 18) +
    '" preserveAspectRatio="none"/>'
  );
}
export function doubleCourse(n, k, y, nut, W, courses) {
  if (!document.documentElement.dataset.study || k === 6 || k > courses) return '';
  const on = n && n.string === k;
  return (
    '<line class="study-pair' +
    (on ? ' matched' : '') +
    '" x1="' +
    nut +
    '" x2="' +
    W +
    '" y1="' +
    (y - 2.65) +
    '" y2="' +
    (y - 2.65) +
    '"/>'
  );
}
