import test from 'node:test';
import assert from 'node:assert/strict';
import {rate} from '../../../js/ear-rate.js';

// Values produced by the original full-frame implementation. This test checks
// the projected results, not just whether a new rating is near the threshold.
const song=(k,n)=>Float32Array.from({length:n},(_,i)=>{
  const m=i%2449,t=(i-m)/2449;
  return Math.sin((.062+(t%3)*.0061+k*.0015)*m)*Math.exp(-m/1910)*(.56-.1*(t%2))+.0017*Math.cos(.017*i);
});
test('frame-wise scoring preserves pitch, rhythm and loudness across rate and edge cases',()=>{
  for (const [n,s,d,want] of [
    [1023,.02,.5,[0,5.261594615449901,0,1.7538648718166339]],
    [4153,.097,0,[99.79560304315935,75.54509155484033,99.93891905019257,91.75987121606408]],
    [24051,.48,-.75,[98.74800467055799,63.06675844673751,99.97665883202106,87.26380731643887]],
    [44100,1,.25,[55.868995692555636,0,99.88141304638445,51.916802912980025]],
  ]){
    const y=song(0,n), z=song(1,n);
    const r=rate(y,z,s,d);
    const got=[r.rhythm,r.melody,r.loudness,r.rating];
    got.forEach((v,i)=>assert.ok(Math.abs(v-want[i])<1e-7,'rating change for '+n+' sample input'));
  }
});
test('silence has no false musical match and scratch data never leak to the next score',()=>{
  const x=song(0,6144), y=song(1,6144);
  const a=rate(x,y,.084,-.25);
  const zero=new Float32Array(2117);
  assert.deepEqual(rate(zero,zero),{rhythm:0,melody:0,loudness:0,rating:0});
  assert.deepEqual(rate(x,y,.084,-.25),a);
});
