import test from 'node:test';
import assert from 'node:assert/strict';
import { chartPitches } from '../../lab/exam/pitch-detail.mjs';

test('half-flat margin does not count as the exact chart pitch',()=>{
  const want=[{t:0,midi:51.3},{t:.4,midi:55},{t:.9,midi:57}];
  const got=[{t:.01,midi:51},{t:.41,midi:55},{t:.68,midi:55},{t:.91,midi:69}];
  const r=chartPitches(want,got);
  assert.deepEqual([r.expected,r.exact,r.near,r.octave,r.other,r.unmatched],[3,1,1,1,0,1]);
  assert.equal(r.conflicts[0].cents,30);
});
test('one onset cannot satisfy two targets; an open label is not an error',()=>{
  const r=chartPitches([{t:1,midi:57},{t:1.08,midi:57},{t:1.5,midi:55,open:true}],[{t:1.04,midi:57},{t:1.5,midi:55}]);
  assert.deepEqual([r.expected,r.exact,r.exact30ms,r.missed,r.unmatched],[2,1,0,1,0]);
});
