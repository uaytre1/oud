import test from 'node:test';
import assert from 'node:assert/strict';
import { studyScale, cadence, changedNote } from '../../../js/ear-exercises.js';
import { NOTES } from '../../../js/notes.js';
import scales from '../../../js/songs/maqamat.js';

test('Known tonic is respected, doubtful labels cannot become a trusted scale',()=>{
  assert.equal(studyScale({maqam:'Bayati on Re'}).id,'bayati');
  assert.equal(studyScale({maqam:'Bayati on Sol'}).id,'bayati-sol');
  assert.equal(studyScale({maqam:'Bayati on Re',maqamSure:false}),null);
  assert.equal(studyScale({maqam:'Bayati on La'}),null);
});
test('In every cadence only the ending changes and only one answer lands on the root',()=>{
  for(const scale of scales.versions)for(const answer of [0,1])for(let index=0;index<6;index++){
    const {original,options,home}=cadence(scale,index,answer);
    assert.equal(options[answer],original);
    assert.deepEqual(options[0].slice(0,-1),options[1].slice(0,-1));
    assert.equal(original.at(-1).midi,NOTES[scale.lines[0][0]].midi);
    assert.notEqual(options[1-answer].at(-1).midi,home.midi);
    assert.ok(options.every(list=>list.every(n=>Number.isFinite(n.midi))));
  }
});
test('Spot the difference changes exactly one pitch without moving the beat or the starting clue',()=>{
  for(const scale of scales.versions){
    const line=scale.lines.slice(0,2).flat().map((k,i)=>({...NOTES[k],t:i*.55}));
    const before=JSON.stringify(line);
    for(let index=1;index<line.length;index++)for(const lower of [false,true]){
      const {options}=changedNote(line,scale,index,lower);
      assert.equal(options[1][0],line[0]);
      assert.deepEqual(options[1].map(n=>n.t),line.map(n=>n.t));
      assert.deepEqual(line.flatMap((n,i)=>n.midi!==options[1][i].midi?[i]:[]),[index]);
      assert.equal(JSON.stringify(line),before);
    }
  }
});
