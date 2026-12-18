import test from 'node:test';
import assert from 'node:assert/strict';
import { comparisons, contrastPair, pitchPlan, scheduleContrast } from '../../../js/two-notes.js';
import { SONGS } from '../../../js/library.js';

const scale = SONGS.find(s=>s.id==='maqamat');
test('each pair comes from the existing four-note exercise with a single physical change',()=>{
  const original=JSON.stringify(scale),intervals=[];
  for(let i=0;i<comparisons.length;i++){
    const p=contrastPair(scale,i);intervals.push(p.cents);
    assert.ok(p.pivot>0);
    assert.equal(p.notes[0].filter((a,k)=>a.midi!==p.notes[1][k].midi).length,1);
    const full=pitchPlan(p,[0,1]);
    assert.equal(full.length,8);assert.equal(pitchPlan(p,[0],true).length,1);
    for(let k=0;k<4;k++){
      assert.deepEqual(full[k].reference,full[k+4].reference);
      assert.ok(Math.abs(full[k+4].t-full[k].t-2.8)<1e-9);
      assert.ok(Math.abs(full[k+4].stop-full[k].stop-2.8)<1e-9);
    }
  }
  assert.deepEqual(intervals,[30,-100,-70,100,-100]);
  assert.equal(JSON.stringify(scale),original);
});

test('two identical or incompletely defined phrases never leak a false comparison',()=>{
  const same=structuredClone(scale);
  const target=same.versions.find(x=>x.id==='bayati');
  const other=same.versions.find(x=>x.id==='kurd');
  target.lines[3]=other.lines[3].slice();
  assert.throws(()=>contrastPair(same,0),/one change/);
  target.lines[3]=[];
  assert.throws(()=>contrastPair(same,0),/review/);
});

test('a missing or truncated recording stops the pair instead of dropping a note',()=>{
  const pair=contrastPair(scale,0),plan=pitchPlan(pair,[0,1]);
  const clips=new Map([[plan[0].reference.key,{offset:0,end:.015,base:plan[0].midi}]]);
  assert.throws(()=>scheduleContrast({},plan,clips,0),/too short/);
});
