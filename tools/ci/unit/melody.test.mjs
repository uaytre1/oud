import { test } from 'node:test';
import assert from 'node:assert/strict';
import { melodyRoles, supportsTremolo } from '../../../js/melody.js';
import { simplified, addSong, removeSong } from '../../../js/library.js';

const asPass = (notes, extra = {}) => ({
  id: 'p1', title: 'Phrase', notes: notes.map(([t,k,l=1,...rest])=>[t,k,l,...rest]),
  end: notes.at(-1)[0] + .5, ...extra,
});
const reducePass = (pass, maqam) => simplified({id:'upload', name:'Test', passes:[pass]}, maqam).passes[0];
const keys = x => x.notes.map(n=>n[1]);
const home = { family:'Bayati', tonic:'re' };

test('a rejected tremolo must not swallow the answer, even near a line break', () => {
  const sp = { key:'re', t0:0, t1:1.7, rate:14, count:25, from:'train', asWritten:74, ratings:{grid:40} };
  const p = asPass([[0,'re'],[.2,'re'],[.4,'re'],[.6,'re'],[.8,'re'],[1,'re'],[1.2,'si',2],
    [1.4,'la',2],[1.6,'sol',2],[1.8,'fa',2],[2,'mi',2],[2.2,'re',2]], { tremolo:[sp] });
  const original=structuredClone(p);
  assert.equal(supportsTremolo(sp,'re'),false);
  assert.equal(supportsTremolo({...sp,way:{mode:'times'}},'re'),true);
  assert.equal(supportsTremolo({...sp,way:{mode:'times'}},'la'),false);
  assert.deepEqual(keys(reducePass(p,home)).slice(-6),['si','la','sol','fa','mi','re']);
  assert.deepEqual(p,original);
  assert.ok(reducePass(p,home).notes.every(([t,k])=>p.notes.some(a=>a[0]===t&&k===a[1])));
});

test('an accepted single-key span collapses only its own strokes', () => {
  const s = { t0:0,t1:1.2,key:'fa',count:14,way:{mode:'grid'} };
  const p=asPass([[0,'fa'],[.08,'fa'],[.16,'fa'],[.24,'fa'],[.35,'sol'],[.68,'fa'],[.8,'fa'],[.98,'re']],{tremolo:[s]});
  assert.deepEqual(keys(reducePass(p)),['fa','sol','fa','re']);
  assert.ok(!supportsTremolo({...s,from:'flow'},'fa'));
  assert.ok(!supportsTremolo({...s,key2:'sol'},'fa'));
});

test('long tremolo stays on real strikes, retaining aligned dynamics and rests', () => {
  const a=Array.from({length:17},(_,i)=>[i*.1,'sol',1]);
  const v=asPass([...a,[3.1,'la',2]],{levels:[...a.map((_,i)=>-i),4],tremolo:[{key:'sol',t0:0,t1:1.6,count:17,way:{mode:'times'}}]});
  const p=reducePass(v);
  assert.ok(p.notes.length>=3&&p.notes.length<8);
  p.notes.forEach(([t,k],i)=>{
    const raw=v.notes.findIndex(x=>Math.abs(x[0]-t)<.0001&&x[1]===k);
    assert.ok(raw>=0);assert.equal(p.levels[i],v.levels[raw]);
  });
  assert.ok(!p.notes.some(x=>x[0]>1.6&&x[0]<3.1));
  assert.deepEqual(p.notes.at(-1),[3.1,'la',2]);
});

test('audible two-pick figures survive but an early pre-touch and a dense chain are thinned', () => {
  const p=asPass([[0,'re'],[.25,'re'],[.55,'mi'],[.62,'mi'],[.83,'fa'],[.92,'fa'],[1.01,'fa'],[1.10,'fa'],[1.19,'fa'],[1.5,'sol']]);
  const s=reducePass(p);
  assert.deepEqual(s.notes.slice(0,2),[[0,'re',1],[.25,'re',1,'r']]);
  assert.ok(!s.notes.some(([t])=>t===.62));
  assert.ok(s.notes.filter(x=>x[1]==='fa').length<=2);
  assert.ok(keys(s).includes('sol'));
});

test('recurring phrase, local turn, microtone and measured cadence are reasons, never pitch overrides', () => {
  const refrain=['re','mi','fa','mi','re'];
  const a=asPass([...refrain.map((k,i)=>[i*.16,k,1]),...refrain.map((k,i)=>[1.6+i*.17,k,2])]);
  const before=JSON.stringify(a);const {roles}=melodyRoles(a,home);
  assert.equal(roles[0].returnAt,1.6);
  assert.ok(roles[1].reasons.includes('inflection'));
  assert.ok(roles[3].reasons.includes('approach'));
  assert.equal(roles[4].landing,'home');
  assert.equal(roles[9].landing,'home');
  assert.equal(melodyRoles(a,{...home,or:{family:'Kurd',tonic:'re'}}).roles[9].landing,'rest');
  assert.equal(JSON.stringify(a),before);
});

test('a voiced short repeated turn is not treated like a one-off grace', () => {
  const p=asPass([[0,'do'],[.3,'reH'],[.4,'miH'],[.7,'solH'],[1.5,'do'],[1.8,'reH'],[1.9,'miH'],[2.2,'solH']]);
  assert.equal(keys(reducePass(p)).filter(k=>k==='reH').length,2);
  assert.deepEqual(keys(reducePass(asPass([[0,'do'],[.3,'reH'],[.38,'miH'],[.8,'solH']]))),['do','miH','solH']);
});

test('disordered measured input is processed chronologically and the original is immutable', () => {
  const p=asPass([[0,'re'],[.52,'sol'],[.49,'fa'],[.8,'la'],[1.1,'reH']]);
  const s=reducePass(p);assert.ok(s.notes.every(([t],i)=>!i||s.notes[i-1][0]<t));
  assert.equal(p.notes[1][0],.52);
});

test('no notes are invented on an unsure-only recording and no change to a saved Full version', () => {
  const pass=asPass([[0,'re',1,'g'],[.31,'mi',1,'g']]);
  assert.equal(reducePass(pass).notes.length,0);
  const p=asPass([[0,'re'],[.25,'mi'],[.4,'fa'],[.95,'sol']]);
  const song={mine:true,id:'local-test-core',maqamRead:home,versions:[{id:'upload',name:'Performance',passes:[p]}]};
  const base=JSON.stringify(song.versions[0]);addSong(song);assert.equal(JSON.stringify(song.versions[0]),base);
  assert.equal(song.versions[1].id,'simple');removeSong(song.id);
});
