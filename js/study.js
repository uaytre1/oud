// The preview is local to this tab. The production design stays the default.
const options = ['inlay', 'folio', 'recital'];
export function initStudy() {
  const q = new URLSearchParams(location.search);
  const requested = q.get('studio');
  let saved;
  try {
    saved = sessionStorage.getItem('oud.study');
  } catch {
    /* optional */
  }
  const current = requested || saved;
  if ((!options.includes(current) && current !== 'original') || q.has('tiktok')) return;
  document.documentElement.dataset.preview = 'local';
  if (current !== 'original') document.documentElement.dataset.study = current;
  try {
    sessionStorage.setItem('oud.study', current);
  } catch {
    /* private tab */
  }
  const choices = document.querySelector('#studyChoices');
  if (!choices) return;
  choices.hidden = false;
  for (const button of choices.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.value === current ? 'true' : 'false');
    button.addEventListener('click', () => {
      if (button.value === (document.documentElement.dataset.study || 'original')) return;
      const value = options.includes(button.value) ? button.value : 'original';
      const url = new URL(location.href);
      url.searchParams.set('studio', value);
      history.replaceState(history.state, '', url);
      try {
        sessionStorage.setItem('oud.study', value);
      } catch {
        /* private tab */
      }
      if (value === 'original') delete document.documentElement.dataset.study;
      else document.documentElement.dataset.study = value;
      for (const b of choices.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b.value === value));
    });
  }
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
