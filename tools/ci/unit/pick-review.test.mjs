import {test} from 'node:test';
import assert from 'node:assert/strict';
import { NOTES } from '../../../js/notes.js';
import { PREF, SOLFA } from '../../../js/upload-analyze.js';
import {moveSong} from '../../../js/my-songs.js';
import {simplified} from '../../../js/library.js';
import {forPractice} from '../../../js/quiet-repeats.js';
import {mixLevels,remainingLevel,attackEvidence,measuredInflections,supportedPulses,reviewPicks,optionalRebounds} from '../../../js/pick-review.js';

const sr=22050;
function tone(y,t,m,{hit=true,startPhase=0,duration=.27,level=.083}={}){
 const f=440*2**((m-69)/12);
 for(let i=0;i<duration*sr;i++){
   const at=i/sr;let v=0;
   for(let n=1;n<9;n++)v+=Math.sin(at*Math.PI*2*f*n+startPhase*n)/Math.sqrt(n);
   if(hit&&i<120)v+=Math.sin(i*2.19)*3*(1-i/121);
   y[Math.round(t*sr)+i]+=v*level*Math.exp(-6*at);
 }
}
function reading(groups,tuning=0){
 const notes=groups.map(([t,key,flag])=>[t,key,1,flag||'']);
 const r={notes,levels:notes.map(()=>0),start:.2,offset:tuning,end:groups.at(-1)[0]+.5};
 const y=new Float32Array(Math.ceil(sr*(r.start+r.end+1)));
 for(const [t,key,,shift] of groups)tone(y,r.start+t,NOTES[key].midi+tuning+(shift||0));
 return {y,r};
}
function phrase(){
 const q=reading([[0,'re'],[.24,'fa'],[.48,'sol'],[.73,'sol','r'],[.98,'sol','r'],[1.23,'la'],[1.48,'si'],[1.73,'do']]);
 const simple={notes:q.r.notes.filter((_,i)=>i!==4)};return {...q,simple}
}
test('measure stem loss on the original time axis with bounded mono and stereo storage',()=>{
 for(const rate of [16000,22050,44100,48000]){
   const a=new Float32Array(rate*2).fill(.12),y=new Float32Array(sr*2).fill(.006);
   const levels=mixLevels(a,a,rate,a.length);
   assert.equal(levels.length,400);assert.equal(remainingLevel(levels,y,.52),-26);
   assert.equal(remainingLevel(levels,y,1.99),null);
   assert.equal(remainingLevel(levels,y.subarray(3000),.3),null);
   assert.equal(remainingLevel(mixLevels(a,null,rate,a.length),y,.52),-26);
 }
 assert.equal(mixLevels(null,null,44100,4),null);
 assert.equal(mixLevels(new Float32Array(1),null,0,5),null);
 assert.equal(remainingLevel(null,new Float32Array(3),0),null);
});
test('timed repeats require two matching measured presses and a genuine attack',()=>{
 const {r,y,simple}=phrase(),original=structuredClone(r);
 const marks=supportedPulses(r,y,simple,null);
 assert.equal(marks.length,1);assert.equal(marks[0].index,4);
 assert.deepEqual(supportedPulses(r,y,simple,null,[{index:4}]),[]);
 assert.deepEqual(supportedPulses(r,new Float32Array(y.length),simple,null),[]);
 assert.deepEqual(supportedPulses({...r,start:.5},y,simple,null),[]);
 assert.deepEqual(supportedPulses({...r,scene:{speech:true}},y,simple,null),[]);
 assert.deepEqual(supportedPulses({...r,scene:{metrics:{vocalGlide:.08}}},y,simple,null),[]);
 assert.deepEqual(supportedPulses({...r,tremolo:[{t0:.7,t1:1.02,way:{mode:'own'}}]},y,simple,null),[]);
 const mix=mixLevels(y,null,sr,y.length);
 assert.equal(supportedPulses(r,y,simple,mix).length,1);
 const stem=y.slice();for(let i=Math.round(1.16*sr);i<Math.round(1.38*sr);i++)stem[i]*=.01;
 assert.deepEqual(supportedPulses(r,stem,simple,mix),[]);
 const wrong=y.slice();wrong.fill(0,Math.round(1.17*sr),Math.round(1.43*sr));tone(wrong,1.18,57);
 assert.deepEqual(supportedPulses(r,wrong,simple,null),[]);
 assert.deepEqual(r,original);
});
test('a measured half-flat needs two returns in one register, independent of the maqam guess',()=>{
 const performance=(delta)=>{
 const parts=[[0,'fa'],[.27,'miB','',delta],[.54,'re'],[.81,'re','r'],[1.08,'fa'],[1.35,'miB','',delta],[1.62,'re'],[1.89,'re','r']];
 return reading(parts,.37)
 };
 const {r,y}=performance(.30);const saved=structuredClone(r);
 const z=measuredInflections(r,y,null);assert.equal(z.length,2);assert.ok(z.every(q=>q.to==='mi'&&q.key==='miB'));
 assert.deepEqual(z,measuredInflections({...r,maqamFamily:'Rast',tonic:'do'},y,null));
 const b=performance(0);
 assert.deepEqual(measuredInflections(b.r,b.y,null),[]);
 assert.deepEqual(measuredInflections({...r,tremolo:[{t0:1.31,t1:1.56,way:{mode:'own'}}]},y,null),[]);
 assert.deepEqual(measuredInflections({...r,notes:r.notes.slice(0,4),levels:r.levels.slice(0,4)},y,null),[]);
 const mixed=new Float32Array(y.length).fill(.9);
 assert.deepEqual(measuredInflections(r,Float32Array.from(y,v=>v*.06),mixLevels(mixed,null,sr,y.length)),[]);
 assert.deepEqual(r,saved);
 const raw={...r,practiceTuning:z};
 const main=forPractice(raw);
 assert.equal(main.notes[1][1],'mi');assert.equal(raw.notes[1][1],'miB');
 assert.equal(main.notes[5][1],'mi');assert.equal(raw.notes[5][1],'miB');
 assert.deepEqual(main.notes.map(n=>n[0]),r.notes.map(n=>n[0]));
});
test('a ringing string at a false repeat can be optional, new pick and tremolo stay',()=>{
 const live=[[0,'re'],[.25,'fa'],[.5,'sol'],[.68,'sol','r'],[.87,'la'],[1.13,'si'],[1.55,'do']];
 const {r,y}=reading(live);
 assert.deepEqual(optionalRebounds(r,y,null),[]);
 const ring=y.slice();ring.fill(0,Math.round(.69*sr),Math.round(1.07*sr));
 tone(ring,.7,55,{duration:.36});
 const out=optionalRebounds(r,ring,null);
 assert.equal(out.length,1);assert.equal(out[0].index,3);
 const marked={...r,tremolo:[{t0:.46,t1:.71,way:{mode:'grid'}}]};
 assert.deepEqual(optionalRebounds(marked,ring,null),[]);
 const clean=reviewPicks(r,ring,{notes:r.notes},null,[],false);
 assert.deepEqual(clean.extra,[]);
 assert.equal(attackEvidence(y,0,55),null);
});
test('saved practice data is conditional on the exact source row and transposition',()=>{
 const {r}=phrase();const x={index:4,key:'sol',t:.98};
 const p={...r,optionalRepeats:[x]};const v={id:'upload',name:'Trial',passes:[p]};
 assert.equal(forPractice(p).notes[4][3],'g');
 assert.equal(p.notes[4][3],'r');
 assert.deepEqual(forPractice({...p,optionalRepeats:[{...x,t:1}]}).notes,p.notes);
 const q=moveSong({versions:[v]},2,NOTES,PREF,SOLFA);
 assert.equal(forPractice(q.versions[0].passes[0]).notes[4][3],'g');
 assert.equal(q.versions[0].passes[0].notes[4][1],'la');
 const old=simplified(v);
 const wrong={...v,passes:[{...r,phrasePicks:[{...x,t:.99,left:.73,right:1.23}]}]};
 assert.deepEqual(simplified(wrong),old);
 assert.deepEqual(p.notes,r.notes);
});

