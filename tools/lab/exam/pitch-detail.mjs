// The main exam tolerates 30 cents. Report exact chart pitches on the same
// one-to-one onset pairing, to expose flat/half-flat confusions at its margin.
// A pitch spelling or fingering alias with identical MIDI is not a pitch error.
import { pairNotes } from './score.mjs';

export function chartPitches(want, got, bass = []) {
  const { of, left } = pairNotes(want, got, bass);
  const out = { expected:0, exact:0, exact30ms:0, near:0, missed:0, octave:0, other:0, unmatched:left.length, conflicts:[] };
  want.forEach((w,i)=>{
    if(w.open)return;
    out.expected++;
    const g=of.get(i);
    if(!g){out.missed++;return;}
    const d=Math.abs(w.midi-g.midi);
    if(d<.001){
      out.exact++;
      if(Math.abs(g.t-w.t)<=.03)out.exact30ms++;
    }else if(Math.abs(d-12)<=.30)out.octave++;
    else if(d<=.30+1e-7){
      out.near++;
      out.conflicts.push({ t:g.t, expected:w.midi, detected:g.midi, cents:Math.round(100*d) });
    }else out.other++;
  });
  return out;
}
