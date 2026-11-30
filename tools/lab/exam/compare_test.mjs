// Regression checks for compare() in score.mjs: notes are paired one to one (found by Codex, 2026-11-30: two true
// strokes with one written note between them scored 2/2, and one stroke written twice scored 1/1 with nothing added).
// usage: node tools/lab/exam/compare_test.mjs   (prints PASS or the first case that fails; exit 1 on a failure)
import { compare } from './score.mjs';
const la = 57, si = 58;
const cases = [
  ['two strokes 80 ms apart, one written between', [[1.000, la], [1.080, la]], [[1.040, la]], { right: 1, missed: 1, added: 0 }],
  ['one stroke written twice', [[1.000, la]], [[0.980, la], [1.020, la]], { right: 1, missed: 0, added: 1 }],
  ['a double played right', [[1.000, la], [1.080, la]], [[1.005, la], [1.085, la]], { right: 2, missed: 0, added: 0 }],
  ['a wrong pitch makes no second stroke', [[1.000, la], [1.080, la]], [[1.040, si]], { right: 0, other: 1, missed: 1, added: 0 }],
  ['the nearer written note wins', [[1.000, la]], [[0.950, si], [1.010, la]], { right: 1, other: 0, missed: 0, added: 1 }],
];
let bad = 0;
for (const [name, want, got, exp] of cases) {
  const c = compare(want.map(([t, midi]) => ({ t, midi })), got.map(([t, midi]) => ({ t, midi })), { added: true });
  const wrong = Object.entries(exp).filter(([k, v]) => c[k] !== v);
  if (wrong.length) { bad++; console.log(`FAIL ${name}: ` + wrong.map(([k, v]) => `${k} ${c[k]} (want ${v})`).join(', ')); }
}
console.log(bad ? `${bad} of ${cases.length} cases failed` : `PASS: ${cases.length} cases`);
process.exit(bad ? 1 : 0);
