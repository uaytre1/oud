// TODAY_PROGRESS (2026-12-06, second builder; the owner: Today should be "more personalized ... analyzing user takes and
// everything and making him actually improve"): the Today screen shows his own week from his saved takes (how many,
// notes right, on time, against the week before), one bar per day, and the notes he misses most. It reads only what is
// already on the phone (js/takes.js and the 'weak' counts js/app.js keeps); nothing is sent anywhere.
import { NOTES, sfHTML } from './notes.js';

export const TODAY_PROGRESS = true;
const DAY = 86400000;
const mean = (a) => (a.length ? Math.round(a.reduce((u, v) => u + v, 0) / a.length) : null);
const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

// takes (newest first, as takes.list() gives them) -> this week's and last week's numbers and the last 7 days
export function weekStats(list, now = Date.now()) {
  const today = dayStart(now), from = today - 6 * DAY, before = from - 7 * DAY;
  const use = (list || []).filter((t) => t && t.score && Number.isFinite(t.at) && t.kind !== 'risha');
  const span = (a, b) => use.filter((t) => t.at >= a && t.at < b);
  const nums = (L) => ({ n: L.length, notes: mean(L.map((t) => t.score.notes).filter(Number.isFinite)), timing: mean(L.map((t) => t.score.timing).filter(Number.isFinite)) });
  const days = Array.from({ length: 7 }, (_, k) => { const a = from + k * DAY, L = span(a, a + DAY); return { at: a, n: L.length, notes: mean(L.map((t) => t.score.notes).filter(Number.isFinite)) }; });
  return { week: nums(span(from, today + DAY)), last: nums(span(before, from)), days };
}

const STYLE = `
#dailyView .tp-card{background:var(--card,#221a12);border-radius:18px;padding:14px 16px;margin:10px 0 14px;animation:tpIn .45s ease-out both}
#dailyView .tp-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:17px}
#dailyView .tp-head small{opacity:.75;font-size:14px}
#dailyView .tp-nums{display:flex;gap:18px;margin:10px 0 6px;flex-wrap:wrap}
#dailyView .tp-num b{display:block;font-size:24px;line-height:1.1}
#dailyView .tp-num small{opacity:.75}
#dailyView .tp-up{color:#7fd19b}#dailyView .tp-down{color:#e6806a}
#dailyView .tp-days{display:flex;align-items:flex-end;gap:6px;height:54px;margin:8px 0 2px}
#dailyView .tp-day{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}
#dailyView .tp-bar{width:100%;max-width:26px;border-radius:6px 6px 3px 3px;background:#e7b24f;transform-origin:bottom;animation:tpGrow .6s ease-out both}
#dailyView .tp-bar.none{background:transparent;border:1px dashed #6a5a44;height:6px;animation:none}
#dailyView .tp-day small{font-size:11px;opacity:.7;margin-top:3px}
#dailyView .tp-weak{margin-top:10px;font-size:15px}
#dailyView .tp-weak bdi{font-size:19px;margin:0 3px}
#dailyView #dailyList li{animation:tpIn .4s ease-out both}
@keyframes tpIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes tpGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@media (prefers-reduced-motion: reduce){#dailyView .tp-card,#dailyView .tp-bar,#dailyView #dailyList li{animation:none}}
`;
function ensureStyle() {
  if (document.getElementById('tpStyle')) return;
  const s = document.createElement('style'); s.id = 'tpStyle'; s.textContent = STYLE; document.head.append(s);
}
const trend = (a, b) => (a == null || b == null || Math.abs(a - b) < 2 ? '' : a > b ? ` <span class="tp-up">↑ ${a - b}</span>` : ` <span class="tp-down">↓ ${b - a}</span>`);

// draws (or redraws) the card into box: stats from weekStats(), weak = { key: count }
export function renderProgress(box, stats, weak = {}) {
  if (!TODAY_PROGRESS || !box) return;
  ensureStyle();
  const { week, last, days } = stats;
  const top = Object.entries(weak || {}).filter(([k]) => NOTES[k]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!week.n && !last.n && !top.length) {
    box.innerHTML = '<div class="tp-card"><div class="tp-head"><b>Your week</b></div><p class="muted">Play today’s lesson and your progress shows here: notes right, on time, and the notes to work on.</p></div>';
    return;
  }
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const bars = days.map((d, k) => `<div class="tp-day">${d.n ? `<div class="tp-bar" style="height:${Math.max(10, d.notes ?? 50)}%;animation-delay:${k * 60}ms" title="${d.n} takes"></div>` : '<div class="tp-bar none"></div>'}<small>${letters[new Date(d.at).getDay()]}</small></div>`).join('');
  box.innerHTML = `<div class="tp-card" aria-label="Your week">
    <div class="tp-head"><b>Your week</b><small>${week.n} ${week.n === 1 ? 'take' : 'takes'}${last.n ? ` · last week ${last.n}` : ''}</small></div>
    <div class="tp-nums">
      <div class="tp-num"><b>${week.notes == null ? '—' : week.notes + '%'}${trend(week.notes, last.notes)}</b><small>notes right</small></div>
      <div class="tp-num"><b>${week.timing == null ? '—' : week.timing + '%'}${trend(week.timing, last.timing)}</b><small>on time</small></div>
    </div>
    <div class="tp-days">${bars}</div>
    ${top.length ? `<div class="tp-weak">Notes to work on: ${top.map(([k]) => `<bdi class="ar">${NOTES[k].ar}</bdi>${sfHTML(NOTES[k], 'sf-in')}`).join(' · ')}</div>` : ''}
  </div>`;
}
