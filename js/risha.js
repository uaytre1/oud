// Optional playback planner for the owner's approved isolated plucks.
// Called only on a fresh natural-playback plan, never on Ear, V3 or Dry plans.
// Times and note metadata, including measured levels, are immutable.
const bound = (x, a, b) => Math.max(a, Math.min(b, x));
const amp = (db) => 10 ** (db / 20);
const db = (x) => 20 * Math.log10(Math.max(1e-10, x));
const mid = (a) => {
  const b = a.slice().sort((x, y) => x - y);
  return (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2;
};
const flip = (s) => (s === 'down' ? 'up' : 'down');
const same = (a, b) => Math.abs(a.n.midi - b.n.midi) < 0.02;
const cache = new WeakMap();

// Measure residual drift of strong partials by spectral reassignment. The
// derivative of a 200 ms Hann window gives the local phase slope at each
// nominal harmonic. Discard implausible shifts. No pitch-class inference.
function drift(x, sr, hz) {
  const stride = Math.max(1, Math.floor(sr / 11025));
  const N = Math.round((0.2 * sr) / stride),
    a = Math.round(0.04 * sr);
  if (a + N * stride > x.length) return 0;
  let total = 0,
    sum = 0,
    count = 0;
  const wh = (2 * Math.PI) / N,
    ch = Math.cos(wh),
    sh = Math.sin(wh);
  for (let k = 1; k <= 6 && hz * k < 1000; k++) {
    const w = (2 * Math.PI * hz * k * stride) / sr,
      c = Math.cos(w),
      s = Math.sin(w);
    let u = 1,
      v = 0,
      h = 1,
      l = 0,
      r = 0,
      i = 0,
      p = 0,
      q = 0;
    for (let n = 0; n < N; n++) {
      const sample = x[a + n * stride],
        y = sample * (1 - h),
        z = sample * l;
      r += y * u;
      i -= y * v;
      p += z * u;
      q -= z * v;
      const un = u * c - v * s;
      v = v * c + u * s;
      u = un;
      const hn = h * ch - l * sh;
      l = l * ch + h * sh;
      h = hn;
    }
    const amp2 = r * r + i * i;
    if (amp2 < (0.002 * N) ** 2) continue;
    const off = (-wh * (q * r - p * i)) / (w * amp2);
    const cents = 1200 * Math.log2(1 + off);
    if (Math.abs(cents) < 18) {
      const weight = Math.sqrt(amp2 * k) / N;
      sum += weight * cents;
      total += weight;
      count++;
    }
  }
  return count >= 2 && total > 0.005 ? sum / total : 0;
}

// Two cascaded highpasses approximate the 2 kHz-and-up fraction of the
// first 45 ms. No FFT, narrow-band gate, or filtering of the stored samples.
function attackTilt(x, sr, N) {
  const w = Math.tan((Math.PI * 2000) / sr),
    b = 1 / (1 + Math.SQRT2 * w + w * w);
  const a1 = 2 * (w * w - 1) * b,
    a2 = (1 - Math.SQRT2 * w + w * w) * b;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0,
    z1 = 0,
    z2 = 0,
    e = 0,
    h = 0;
  for (let i = 0; i < N; i++) {
    const v = x[i],
      y = b * (v - 2 * x1 + x2) - a1 * y1 - a2 * y2;
    const z = b * (y - 2 * y1 + y2) - a1 * z1 - a2 * z2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    z2 = z1;
    z1 = z;
    e += v * v;
    h += z * z;
  }
  return { color: db(Math.sqrt(h / Math.max(1e-10, e - h))), rms: Math.sqrt(e / N) };
}
// The second harmonic can carry a soft note through another ringing pitch.
// Estimate its attack directly, independently of the broadband strength.
function partial(x, sr, hz) {
  const N = Math.round(sr * 0.07),
    start = Math.round(sr * 0.02);
  const w = (2 * Math.PI * hz) / sr,
    c = Math.cos(w),
    s = Math.sin(w);
  let a = 1,
    b = 0,
    r = 0,
    i = 0;
  for (let k = 0; k < N; k++) {
    const z = x[start + k] * (1 - Math.cos((2 * Math.PI * k) / N));
    r += a * z;
    i += b * z;
    const y = a * c - b * s;
    b = b * c + a * s;
    a = y;
  }
  return db((2 * Math.hypot(r, i)) / N);
}
function feature(s, sr) {
  const x = s.data,
    N = Math.min(x.length, Math.round(sr * 0.045));
  const hz = 440 * 2 ** ((s.pitch - 69) / 12);
  const { color, rms } = attackTilt(x, sr, N);
  const level = db(rms * (s.bodyGain || 1));
  const body = db((s.bodyRms || 0.1) * (s.bodyGain || 1));
  const error = drift(x, sr, hz);
  return { s, color, level, body, error, second: partial(x, sr, 2 * hz) + db(s.bodyGain || 1) };
}
function identical(s, t, sr) {
  if (s.pitch !== t.pitch || s.course !== t.course) return false;
  let a = 0,
    b = 0,
    z = 0;
  const n = Math.min(s.data.length, t.data.length, Math.round(sr * 0.24));
  for (let i = 0; i < n; i += 5) {
    const x = s.data[i],
      y = t.data[i];
    a += x * x;
    b += y * y;
    z += x * y;
  }
  return z * z > 0.9998 * a * b && a * b > 0;
}

export function analyseBank(bank) {
  if (cache.has(bank)) return cache.get(bank);
  const takes = [];
  for (const s of bank.S) {
    if (s.made || s.choked || !(s.bodyRms > 1e-4)) continue;
    const f = feature(s, bank.sr);
    f.identity = takes.find((t) => identical(t.s, s, bank.sr))?.identity || s;
    takes.push(f);
  }
  const courses = new Map();
  for (const t of takes) {
    if (!courses.has(t.s.course)) courses.set(t.s.course, []);
    courses.get(t.s.course).push(t);
  }
  for (const v of courses.values()) {
    const center = mid(v.map((f) => f.color)),
      level = mid(v.map((f) => f.level));
    const body = mid(v.map((f) => f.body));
    for (const f of v) Object.assign(f, { center, target: level, bodyTarget: body });
  }
  const model = { takes, courses };
  cache.set(bank, model);
  return model;
}

// The recent use count is for actual waveforms, shared by both directions.
// An unavailable downstroke may use a healthy up take. Do not substitute a
// neighboring color just to fill a round robin with a dark or choked note.
function choose(pool, o, last, usage, step) {
  const m = o.n.midi,
    near = Math.min(...pool.map((f) => Math.abs(f.s.pitch - m)));
  if (near > 2.001) return null;
  const covered = pool.some((f) => Math.abs(f.s.pitch - m) <= near + 0.05 && f.s.stroke === o.stroke);
  const preferred = pool.filter(
    (f) => Math.abs(f.s.pitch - m) <= near + 0.05 && f.s.stroke === o.stroke,
  );
  const sparse =
    preferred.length === 1 && pool.filter((f) => f.identity === preferred[0].identity).length === 1;
  const quiet = !!o.contact;
  let pick = null,
    cost = Infinity;
  for (const f of pool) {
    const s = f.s,
      d = Math.abs(s.pitch - m);
    if (d > Math.min(2.001, near + 1.001)) continue;
    const neighbor = d > near + 0.05;
    if (covered && (s.stroke !== o.stroke || (neighbor && !(quiet && sparse)))) continue;
    if (neighbor && (s.stroke !== o.stroke || Math.abs(f.color - f.center) > 7 || d > 1.05)) continue;
    const age = step - (usage.get(f.identity) ?? -1e6);
    const repeat = last?.identity === f.identity ? 2.8 : age < 3 ? 1.05 : age < 7 ? 0.5 : 0;
    const direction = s.stroke === o.stroke ? 0 : 2.3;
    const color = 0.095 * Math.abs(f.color - f.center);
    const weak = 0.15 * Math.max(0, f.level - f.body - 6) + 0.03 * Math.abs(f.error);
    const clash = last ? Math.max(0, Math.abs(last.color - f.color) - 6) * 0.16 : 0;
    const harmonic = quiet ? 0.32 * bound(-21 - f.second, 0, 14) : 0;
    const c = repeat + direction + color + weak + clash + harmonic + (neighbor ? 1.45 : 0);
    if (c < cost) {
      pick = f;
      cost = c;
    }
  }
  return pick;
}

// Paired courses have a voice in each direction. A new pitch cancels both,
// after the attack. Other open courses keep their own recorded decay.
function join(held, o) {
  const t = o.t,
    course = o.n.string,
    prior = held.get(course) || [],
    keep = [];
  if (!o.n.trem)
    for (const [c, group] of held)
      if (c !== course) {
        for (const p of group)
          if (!p.settled && !p.n.trem && p.n.finger) {
            p.stops.push([t + 0.035, 0.2, amp(-3)]);
            p.settled = true;
          }
      }
  const before = prior.at(-1);
  const close = before && t - before.t < 0.46 && Math.abs(before.n.midi - o.n.midi) < 2.1;
  if (close && !o.n.trem && !o.n.ornSoft && t - before.t > 0.06) {
    const fall = db((before.n.gain ?? 0.9) / (o.n.gain ?? 0.9));
    // Only intervene for a substantial accent change. Small differences
    // already carry natural alternation in the recorded takes.
    if (fall > 2.5) o.contact = bound(0.5 * fall, 0.3, 2.5);
  }
  for (const p of prior) {
    if (o.contact) p.stops.push([t - 0.018, 0.018, amp(-o.contact)]);
    if (!same(o, p)) {
      const dt = t - p.t,
        fast = o.n.trem || dt < 0.18;
      p.stops.push([t + 0.006, fast ? 0.058 : 0.105]);
    } else if (o.stroke === p.stroke || course === 6) {
      p.stops.push([t, 0.015]);
    } else {
      if (p.n.trem && o.n.trem) {
        const dt = t - p.t;
        // A modest contact dip is shallower for tighter strokes. Never mute the other direction.
        const depth = bound(5 + dt * 15, 5, 8),
          contact = bound(0.14 * dt, 0.004, 0.015);
        p.stops.push([Math.max(p.t, t - contact), contact, amp(-depth)]);
      }
      keep.push(p);
    }
  }
  keep.push(o);
  held.set(course, keep);
}

// Estimate constructive overlap on the first active part of a re-pick. Read
// the two isolated waveforms only. Partially compensate interference, up to
// 0.9 dB. Never move a pick or put a free-running effect on the whole bus.
function overlap(o, prev, sr) {
  if (
    !prev?.risha ||
    !o.n.trem ||
    !prev.n.trem ||
    prev.n.string !== o.n.string ||
    prev.stroke === o.stroke ||
    !same(o, prev)
  )
    return 0;
  const old = prev.s.data,
    next = o.s.data,
    dt = o.t - prev.t;
  if (dt < 0.035 || dt > 0.22 || dt + 0.05 > old.length / (prev.rate * sr)) return 0;
  let energy = 0,
    cross = 0;
  for (let j = 0; j < 96; j++) {
    const t = 0.013 + j * 0.00029;
    const a = old[Math.floor((dt + t) * prev.rate * sr)];
    const b = next[Math.floor(t * o.rate * sr)];
    energy += b * b;
    cross += a * b;
  }
  const correction = bound(
    (amp(-bound(5 + dt * 15, 5, 8)) * cross) / Math.max(energy, 0.0001),
    -0.5,
    0.5,
  );
  return bound(-4 * correction, -0.9, 0.9);
}

function wristPlan(plan, bank, refSemitones = 0) {
  if (!plan.length) return plan;
  const { courses } = analyseBank(bank),
    used = new Map(),
    held = new Map(),
    lastTake = new Map();
  const measured = plan.some((o) => !o.n.trem && o.n.gain != null && Math.abs(o.n.gain - 0.9) > 0.015);
  let prev = null,
    previousColor = 0,
    run = 0;
  for (let k = 0; k < plan.length; k++) {
    const o = plan[k],
      c = o.n.string,
      gap = prev ? o.t - prev.t : Infinity;
    const flow = o.n.trem && prev?.n.trem && gap < 0.26;
    const fast = gap > 0.009 && (flow || gap < 0.18 || (gap < 0.24 && prev.n.string === c));
    if (c !== 6 && fast) o.stroke = flip(prev.stroke);
    else o.stroke = 'down';
    if (o.n.ornSoft && prev) o.stroke = prev.stroke;
    if (c !== 6 && (o.n.stroke === 'down' || o.n.stroke === 'up')) o.stroke = o.n.stroke;
    run = fast ? run + 1 : 0;
    o.stops = [];
    o.settled = false;
    join(held, o);
    const pool = courses.get(c);
    const f =
      pool && !o.synth && !o.s?.made && !o.n.ornSoft ? choose(pool, o, lastTake.get(c), used, k) : null;
    if (f) {
      used.set(f.identity, k);
      lastTake.set(c, f);
      o.s = f.s;
      const corrected = bound(0.7 * f.error, -8, 8);
      o.rate = 2 ** ((o.n.midi + refSemitones - o.s.pitch - corrected / 100) / 12);
      // Use actual measured gain. Remove the stock independent random pitch and level scatter.
      const strength = db((o.n.gain ?? 0.9) / 0.9);
      const weighted = bound(0.67 * (f.target - f.level) + 0.2 * (f.bodyTarget - f.body), -2.1, 2.1);
      // Audio-derived accents already contain the up/down difference. Do not
      // apply the player's default 0.85 multiplier to a measured accent too.
      const delta =
        measured && !o.n.trem ? 0.2 * weighted - (o.stroke === 'up' ? db(0.85) : 0) : weighted;
      const light = o.stroke === 'up' && o.n.trem;
      const speed = o.n.trem && fast ? bound((0.17 - gap) / 0.1, 0, 1) : 0;
      const wrist = (light ? -0.65 : 0) + overlap(o, prev, bank.sr);
      o.vary = amp(delta + wrist);
      o.soft = false;
      const touch = prev && o.n.string === prev.n.string && same(prev, o) && o.s === prev.s ? -0.6 : 0;
      const colorTarget = bound(0.64 * (f.center - f.color) + 0.28 * strength + touch, -3.9, 2);
      const previous = fast && prev.n.string === c ? 0.24 * previousColor : 0;
      const color = bound(colorTarget + previous - (light ? 0.7 : 0) - speed * 0.7, -3.9, 2);
      previousColor = color;
      // Preserve the real risha transient. Ease the first milliseconds of fast contact
      // continuously instead of skipping 8 ms at a single tempo threshold.
      const contact = bound((f.level - f.body - 5) * 0.36, 0, 1.8);
      const soften = fast ? bound(speed * 2.3 + contact + (light ? 0.45 : 0), 0, 4) : 0;
      o.risha = { color, soften, corrected, delta, wrist, run, contact: o.contact || 0 };
    } else previousColor = 0;
    prev = o;
  }
  return plan;
}

export function shapeAttack(ctx, head, o, when) {
  if (!o.risha) return head;
  const { color, soften, contact } = o.risha;
  if (Math.abs(color) > 0.15) {
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 2250;
    shelf.gain.setValueAtTime(color, when);
    shelf.gain.setValueAtTime(color, when + 0.025);
    shelf.gain.linearRampToValueAtTime(0, when + 0.11);
    head.connect(shelf);
    head = shelf;
  }
  if (contact) {
    const a = ctx.createGain();
    a.gain.setValueAtTime(amp(0.5 * contact), when);
    a.gain.setValueAtTime(amp(0.5 * contact), when + 0.045);
    a.gain.linearRampToValueAtTime(1, when + 0.11);
    head.connect(a);
    head = a;
  }
  if (soften > 0.15) {
    const v = ctx.createGain();
    v.gain.setValueAtTime(amp(-soften), when);
    v.gain.setValueAtTime(amp(-soften), when + 0.003);
    v.gain.linearRampToValueAtTime(1, when + 0.018);
    head.connect(v);
    head = v;
  }
  return head;
}

// Compare actual takes, including identical recordings stored under two
// names. A neighboring course is never an acceptable substitute. Keep
// every note's measured time, pitch, weight, and requested stroke.
function freshAttack(pool, current, earlier, o, dt) {
  if (!earlier || !current || earlier.identity !== current.identity || !(dt >= 0.075 && dt < 0.58))
    return current;
  let picked = current,
    best = Infinity;
  for (const f of pool || []) {
    if (
      f.identity === earlier.identity ||
      Math.abs(f.s.pitch - current.s.pitch) > 0.01 ||
      f.s.course !== o.n.string ||
      f.s.course !== current.s.course ||
      Math.abs(f.error) > 16 ||
      Math.abs(f.body - current.body) > 4 ||
      Math.abs(f.color - current.color) > 10 ||
      Math.abs(f.level - current.level) > 5
    )
      continue;
    const other = f.s.stroke !== o.stroke;
    if ((o.n.stroke === 'down' || o.n.stroke === 'up') && f.s.stroke !== o.n.stroke) continue;
    if (other && dt < 0.13 && current.s.stroke === o.stroke) continue;
    const d =
      (other ? 1.6 : 0) +
      0.15 * Math.abs(f.color - current.color) +
      0.23 * Math.abs(f.level - current.level) +
      0.2 * Math.abs(f.body - current.body) +
      0.07 * Math.abs(f.error);
    if (d < best) {
      best = d;
      picked = f;
    }
  }
  return picked;
}

// A single pluck and a continuous tremolo require different right-hand
// motion. Avoid a repeated recording while retaining the accent for ordinary
// notes. In a roll use the dedicated alternating wrist plan above.
export function refinePlucks(plan, bank, refSemitones = 0) {
  const { takes, courses } = analyseBank(bank);
  const info = new Map(takes.map((f) => [f.s, f]));
  const prepared = plan.some((o) => o.n.trem)
    ? wristPlan(
        plan.map((o) => ({ ...o, stops: [] })),
        bank,
        refSemitones,
      )
    : null;
  const prior = new Map();
  for (let i = 0; i < plan.length; i++) {
    const o = plan[i],
      q = o.n,
      c = q.string;
    if (q.trem) {
      const candidate = prepared[i];
      if (!plan[i + 1]?.n.trem) candidate.stops = o.stops;
      plan[i] = candidate;
      prior.delete(c);
      continue;
    }
    let f = info.get(o.s);
    if (!f || o.synth || o.soft || o.s.made || q.ornSoft) continue;
    const prev = prior.get(c),
      dt = prev ? o.t - prev.t : Infinity;

    const sameNote = prev && same(prev, o);
    const assigned = f;
    if (sameNote && prev === plan[i - 1] && !q.grace && !o.quick && !prev.soft && !prev.synth) {
      f = freshAttack(courses.get(c), f, info.get(prev.s), o, dt);
      if (f !== assigned) o.s = f.s;
    }
    const held = dt >= 0.065 && dt < 0.6;
    const difference = held ? db((prev.n.gain ?? 0.9) / (q.gain ?? 0.9)) : 0;
    // Risha contact on a pair of strings. Soften only the same course.
    if (held && !prev.n.trem) {
      const step = Math.abs(prev.n.midi - q.midi);
      const depth = bound((sameNote ? 10 : step < 1.5 ? 6 : 2.5) + 0.7 * difference, 2, 14);
      const width = bound(0.3 * dt, 0.012, 0.06);
      const lead = bound(0.9 * width, 0.018, 0.055);
      const recent = plan.slice(Math.max(0, i - 6), i).reverse();
      for (const p of recent) {
        if (p.n.string !== q.string || p.n.trem || o.t - p.t > 0.6) continue;
        if (p !== prev && !same(p, prev)) break;
        p.stops.push([Math.max(p.t, o.t - width - lead * 0.3), width, amp(-depth)]);
        if (!sameNote) break;
      }
    }
    // A deterministic measured intonation correction keeps the in-tune
    // interval and the instrument's natural attack-to-release inflection.
    const corrected = bound(0.55 * f.error, -6.5, 6.5);
    o.rate = 2 ** ((q.midi + refSemitones - o.s.pitch - corrected / 100) / 12);
    const level = (q.gain ?? 0.9) / 0.9;
    const delta = bound(0.19 * (f.bodyTarget - f.body), -0.85, 0.85);
    // Accents encoded in the recording already include pick direction.
    const lift = o.stroke === 'up' && q.gain != null ? 0.68 : 0;
    const accent = bound(0.23 * difference, 0, 1.45);
    const alternate = f !== assigned;
    const match =
      alternate && dt >= 0.17
        ? bound(0.4 * (assigned.level - f.level) + 0.2 * (assigned.body - f.body), -1.25, 1.25)
        : 0;
    o.vary = amp(delta + accent + lift + match);
    const color = bound(0.3 * (f.center - f.color) + 0.16 * db(level), -2.6, 1.35);
    const soften = held && sameNote && dt < 0.14 ? 0.42 : 0;
    const contact = held ? bound(0.23 * difference, 0, 1.45) : 0;
    o.risha = { color, soften, corrected, delta, wrist: lift, run: 0, contact, alternate };
    prior.set(c, o);
  }
  return plan;
}
