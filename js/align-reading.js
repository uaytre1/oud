// All scheduled events share a single origin in seconds. A trim can move it
// forward, and a genuine early stroke can move it back again. Never move an
// event in the recording just to make its relative time nonnegative.
const seconds = t => Math.round(t * 1000) / 1000;

export function moveOrigin(r, delta) {
  if (!Number.isFinite(delta)) throw new TypeError('Invalid recording origin');
  if (delta) {
    r.start = seconds((r.start || 0) + delta);
    r.notes = r.notes.map(([t, ...rest]) => [seconds(t - delta), ...rest]);
    for (const sp of r.tremolo || []) {
      sp.t0 = seconds(sp.t0 - delta);
      sp.t1 = seconds(sp.t1 - delta);
      if (sp.start != null) sp.start = seconds(sp.start - delta);
      if (sp.times) sp.times = sp.times.map(t => seconds(t - delta));
    }
    if (r.end != null) r.end = seconds(r.end - delta);
  }
  for (const list of [r.suggestions, r.restrikeAfter, r.demoteAfter, r.melAfter, r.promoteAfter]) {
    for (const proposal of list || []) {
      if (proposal?.t == null) continue;
      if (delta) proposal.t = seconds(proposal.t - delta);
      // The reviewer scores proposal.t and then inserts proposal.note. If
      // these disagree, the saved note can land *after* its next neighbour.
      if (proposal.kind === 'ADD' && Array.isArray(proposal.note)) {
        proposal.note = [proposal.t, ...proposal.note.slice(1)];
      }
    }
  }
}

export function alignReading(r) {
  if (!r.notes?.length) return r;
  if (r.notes.some((n, i) => i && n[0] < r.notes[i - 1][0])) {
    const order = r.notes.map((_, i) => i).sort((a, b) => r.notes[a][0] - r.notes[b][0]);
    for (const k of ['notes', 'levels', 'witnesses']) {
      if (r[k]?.length === order.length) r[k] = order.map(i => r[k][i]);
    }
  }
  // An observed early attack, including the start of a roll, belongs to
  // the recording. An unverified proposal before the retained passage does not.
  let first = Math.min(0, r.notes[0][0]);
  for (const sp of r.tremolo || []) {
    for (const t of [sp.t0, sp.start, sp.times?.[0]]) if (Number.isFinite(t)) first = Math.min(first, t);
  }
  moveOrigin(r, Math.max(-(r.start || 0), first));
  for (const key of ['suggestions', 'restrikeAfter', 'demoteAfter', 'melAfter', 'promoteAfter']) {
    if (Array.isArray(r[key])) r[key] = r[key].filter(x => Number.isFinite(x?.t) && x.t >= 0);
  }
  return r;
}
