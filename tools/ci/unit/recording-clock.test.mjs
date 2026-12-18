import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alignReading, moveOrigin } from '../../../js/align-reading.js';
import { alternatingRolls } from '../../../js/alternating-rolls.js';
import { NOTES } from '../../../js/notes.js';
import { _debug, PREF, SOLFA } from '../../../js/upload-analyze.js';
import { buildPass, groupsOf, touchLabel } from '../../../js/library.js';
import { moveSong } from '../../../js/my-songs.js';
import { tremoloNotes } from '../../../js/plucks.js';

test('removing a lead-in moves both parts of a suggestion onto the same clock', () => {
  const r = {
    start: .2, end: 4.8, notes: [[1.6, 'do', 1], [2.3, 're', 1]],
    suggestions: [{kind:'ADD', t:.3, note:[.3,'mi',1]}, {kind:'ADD', t:2, note:[2,'fa',1,'g']}, {kind:'REMOVE', t:2.3}],
    restrikeAfter:[{t:2}], demoteAfter:[{t:2.3}], melAfter:[{t:1.6}],
    tremolo:[{ start:2.2, t0:2.2, t1:2.4, times:[2.2,2.3,2.4] }],
  };
  moveOrigin(r, 1.6);
  alignReading(r);
  assert.equal(r.start, 1.8);
  assert.equal(r.end, 3.2);
  assert.deepEqual(r.notes, [[0,'do',1],[.7,'re',1]]);
  assert.deepEqual(r.suggestions,[{kind:'ADD',t:.4,note:[.4,'fa',1,'g']},{kind:'REMOVE',t:.7}]);
  assert.deepEqual(r.tremolo, [{start:.6,t0:.6,t1:.8,times:[.6,.7,.8]}]);
  assert.deepEqual([r.restrikeAfter[0].t,r.demoteAfter[0].t,r.melAfter[0].t], [.4,.7,0]);
  const stable=structuredClone(r);
  alignReading(r);
  assert.deepEqual(r,stable);
});

test('restore an early measured note, preserve levels, simultaneous notes and evidence', () => {
  const r = {start: 3, notes:[[0,'do',1],[-2,'re',1],[-2,'mi',1]], levels:[6,1,4], witnesses:['c','d','e'],
    suggestions:[{kind:'ADD', t:-1, note:[1.4,'si',1]}]};
  alignReading(r);
  assert.equal(r.start,1);
  assert.deepEqual(r.notes,[[0,'re',1],[0,'mi',1],[2,'do',1]]);
  assert.deepEqual(r.levels,[1,4,6]);
  assert.deepEqual(r.witnesses,['d','e','c']);
  assert.deepEqual(r.suggestions,[{kind:'ADD',t:1,note:[1,'si',1]}]);
});

test('an early measured tremolo keeps its absolute recording times', () => {
  const r = { start:.18, notes:[[0,'do',1]], tremolo:[{start:-.02,t0:-.02,t1:.21,times:[-.02,.08,.21]}] };
  alignReading(r);
  assert.equal(r.start,.16);
  assert.equal(r.notes[0][0],.02);
  assert.deepEqual(r.tremolo[0].times,[0,.1,.23]);
});

function shortRoll(kind) {
  const sr=22050, y=new Float32Array(sr*2), offset = -.35;
  const keys=Array.from({length:24},(_,i)=>i%2?'do':'sol');
  const notes=keys.map((key,i)=>[.25+i/19,key,1]);
  let state=91;
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)-.5;
  for (const [i,[at,key]] of notes.entries()) {
    const origin=Math.round(sr*at);
    const hz=440*2**((NOTES[kind==='one'?'sol':key].midi+offset-69)/12);
    for (let j=0;j<.22*sr;j++) {
      const t=j/sr;
      let v=0;
      if (kind!=='click') for(let h=1;h<=9;h++) v+=Math.sin(2*Math.PI*t*h*hz)*Math.exp(-(21+3*h)*t)/h**.7;
      y[origin+j]+=(.68+.17*Math.sin(i*3))*(.29*v+.28*random()*Math.exp(-220*t));
    }
  }
  // Available pitch hints omit one in three strokes, even in the negative controls.
  const r={start:0,offset,notes:notes.filter((_,i)=>i%3!==1),tremolo:[]};
  return {r,y,keys,notes};
}

test('alternation requires independent pitched attacks, free space and a supported pair', () => {
  for(const kind of ['click','one']) {
    const {r,y}=shortRoll(kind);
    assert.deepEqual(alternatingRolls(y,r,NOTES,_debug.rfft),[]);
  }
  const {r,y}=shortRoll('pair');
  assert.deepEqual(alternatingRolls(new Float32Array(y.length),r,NOTES,_debug.rfft),[]);
  assert.deepEqual(alternatingRolls(y,{...r,tremolo:[{t0:.24,t1:1.5}]},NOTES,_debug.rfft),[]);
  assert.deepEqual(alternatingRolls(y,{...r,notes:r.notes.slice(0,4)},NOTES,_debug.rfft),[]);
});

test('a checked alternating span keeps each onset, renders both courses and shows one gesture', () => {
  const {r,y,keys,notes}=shortRoll('pair'), before=structuredClone(r.notes);
  const spans=alternatingRolls(y,r,NOTES,_debug.rfft);
  assert.deepEqual(r.notes,before);
  assert.equal(spans.length,1);
  const span=spans[0];
  assert.equal(span.count,24);
  assert.deepEqual(span.keys,keys);
  assert.ok(Math.abs(span.rate-19)<1);
  assert.ok(span.times.every((t,i)=>Math.abs(t-notes[i][0])<.016));
  const p={id:'p1',end:2,notes:r.notes,tremolo:spans};
  const raw=buildPass(p).notes;
  assert.equal(tremoloNotes(raw,spans).length,r.notes.length);
  span.way={mode:'flow',gains:true};
  const checked=buildPass({...p}).notes, groups=groupsOf(checked);
  assert.equal(groups.length,1);
  assert.equal(groups[0].count,24);
  assert.equal(groups[0].key,'sol');
  assert.equal(touchLabel(groups[0]),'↔ دو');
  const played=tremoloNotes(checked,spans);
  assert.deepEqual(played.map(q=>q.t),span.times);
  assert.deepEqual(played.map(q=>q.string),keys.map(x=>NOTES[x].string));
  assert.deepEqual(played.map(q=>q.midi),keys.map(x=>NOTES[x].midi));
  const moved=moveSong({versions:[{id:'upload',passes:[p]}]},2,NOTES,PREF,SOLFA);
  const q=moved.versions[0].passes[0].tremolo[0];
  assert.equal(q.key2,q.keys[1]);
  assert.deepEqual(q.midis,q.keys.map(x=>NOTES[x].midi));
  assert.deepEqual(q.strings,q.keys.map(x=>NOTES[x].string));
  assert.deepEqual(q.times,span.times);
  assert.deepEqual(span.keys,keys);
});
