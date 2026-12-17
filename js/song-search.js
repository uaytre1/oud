// Local search only. Do not send a query, song title or library off the phone.
const families = {
  bayati: 'بياتي بيات',
  hijaz: 'حجاز',
  rast: 'راست',
  nahawand: 'نهاوند nahawand nahawend',
  ajam: 'عجم',
  kurd: 'كرد',
  saba: 'صبا',
  sikah: 'سيكاه سيكا',
};
export function words(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\p{M}\u0640\u200c-\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
export function songTerms(s) {
  const mode = s.maqamRead;
  const name = mode?.family || s.maqam?.split(' ')[0];
  const alt = mode?.or?.family;
  return words(
    [s.title, s.titleEn, s.artist, s.maqam, name, families[words(name)], alt, families[words(alt)]]
      .filter(Boolean)
      .join(' '),
  );
}
export function matchesSong(index, query) {
  return words(query)
    .split(' ')
    .every((q) => index.includes(q));
}

export function songSearch(box, rows, panel, mine, make) {
  const bar = document.createElement('label');
  bar.className = 'song-search';
  bar.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.75"/><path d="m15 15 6 6"/></svg>';
  const input = document.createElement('input');
  input.type = 'search';
  input.dir = 'auto';
  input.placeholder = 'Find a song, artist or maqam';
  input.setAttribute('aria-label', 'Search your songs by title, artist or maqam');
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 112;
  const message = document.createElement('p');
  message.className = 'song-count';
  message.setAttribute('role', 'status');
  bar.append(input);
  box.prepend(bar, message);
  const head = panel.previousElementSibling,
    personal = mine.previousElementSibling;
  const counter = head?.lastElementChild;
  const learning = box.querySelector('#songsNow');
  const download = mine.querySelector('.up-export-row');
  function update() {
    const query = words(input.value);
    let publicCount = 0,
      privateCount = 0;
    for (const { row, key, owned } of rows) {
      row.hidden = !matchesSong(key, query);
      if (!row.hidden) owned ? privateCount++ : publicCount++;
    }
    if (learning) learning.hidden = !!query;
    if (download) download.hidden = !!query;
    panel.hidden = !publicCount;
    if (head) head.hidden = !publicCount;
    if (counter) counter.textContent = publicCount;
    const matches = publicCount + privateCount;
    mine.hidden = !!query && !!matches && !privateCount;
    personal.hidden = mine.hidden || (!!query && !matches);
    make.hidden = !!query && !!matches;
    message.textContent = !query
      ? ''
      : matches
        ? matches === 1
          ? '1 song'
          : matches + ' songs'
        : 'No match in your library. Have a recording?';
  }
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      input.value = '';
      update();
    }
    if (e.key === 'Enter') input.blur();
  });
  update();
}
