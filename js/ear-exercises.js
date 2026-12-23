// Private ear studio. Keep recognition, self-assessed recall and live grading distinct.
import { noteHTML, NOTES, maqamLabel } from './notes.js';
import { contourSVG } from './by-ear-core.js';
import { maqamOf } from './learn-mode.js';
import scales from './songs/maqamat.js';

const modes = { phrase:'Learn a phrase', close:'Find the قفلة', change:'Spot the difference', finish:'Complete the melody' };
const labels = { first:'Give me the first note', maqam:'Show the maqam', graph:'Show the pitch graph' };
const key = 'earStudio.v3.';
const patterns = [[2,3,2,1],[3,4,3,2,1],[1,3,2,1],[4,2,3,2,1],[3,1,2,1],[2,4,3,1]];
const pitch = n => noteHTML(n) + (n.low ? ' قرار' : '');
const asScale = v => v.lines.slice(0,2).flat().map(k=>NOTES[k]);
export function studyScale(song) {
  if (!song?.maqam || song.maqamSure === false) return null;
  const family=maqamOf(song);
  const tonic=/\bon (Do|Re|Mi|Fa|Sol|La|Si)(?![a-zA-Z♭♯#])/.exec(song.maqam)?.[1];
  return scales.versions.find(v=>v.id.split('-')[0]===family && asScale(v)[0].name.split(' ')[0]===tonic) || null;
}

// Purpose-built landing examples. Neither version is presented as the written ending of a song.
export function cadence(scale, index, answer) {
  const degrees=patterns[index%patterns.length], notes=asScale(scale);
  const prefix=degrees.map(i=>notes[i]);
  const home=notes[0], open=notes[index%2 ? 3 : 2];
  const original=[...prefix,home], alternative=[...prefix,open];
  return {home, original, answer, options:answer===0?[original,alternative]:[alternative,original]};
}
export function changedNote(phrase, scale, index, lower) {
  if (index<=0 || index>=phrase.length) throw Error('Keep the starting pitch');
  const target=phrase[index], a=target.midi;
  const pool=scale ? asScale(scale).flatMap(n=>[-12,0,12].map(o=>({...n,midi:n.midi+o}))) : Object.values(NOTES);
  const valid=pool.filter(n=>n.midi>=36 && n.midi<=69 && Math.abs(n.midi-a)>=.8 && Math.abs(n.midi-a)<=4);
  const chosen=valid.sort((n,m)=>Math.abs(n.midi-a)-Math.abs(m.midi-a)).find(n=>lower?n.midi<a:n.midi>a) || valid[0];
  if (!chosen) return null;
  const alternative=phrase.map((n,i)=>i===index?{...n, midi:chosen.midi, ar:chosen.ar}:n);
  return {original:phrase, answer:index, options:[phrase,alternative]};
}

export function installEarExercises({root,store,playNote,stopAll,audioCtx,refresh}) {
  const screen=root.closest('#echoView'), top=screen.querySelector('.ec-top');
  const bar=document.createElement('div');
  bar.className='ex-bar';
  bar.innerHTML='<select aria-label="Exercise"></select><button type="button" aria-haspopup="dialog">Hints</button>';
  top.before(bar);
  const menu=bar.querySelector('select');
  for(const [id,name] of Object.entries(modes)) menu.add(new Option(name,id));
  const entry=new URLSearchParams(location.search).get('exercise');
  const saved=store.get(key+'mode','phrase');
  let mode=Object.hasOwn(modes,entry)?entry:Object.hasOwn(modes,saved)?saved:'phrase';
  const panel=document.createElement('section');
  panel.className='ex-panel';panel.hidden=true;bar.after(panel);
  const hint=document.createElement('div');
  hint.className='ex-context';top.after(hint);
  const sheet=document.createElement('dialog');
  sheet.className='ex-sheet';
  sheet.innerHTML='<header><b>Practice hints</b><button type="button">Done</button></header><p></p>';
  screen.append(sheet);
  const form={};
  for(const [id,caption] of Object.entries(labels)){
    const label=document.createElement('label');
    label.textContent=caption;
    const input=form[id]=document.createElement('input');
    input.type='checkbox';label.append(input);sheet.append(label);
  }
  const lengthRow=document.createElement('label');
  lengthRow.innerHTML='Notes to finish <select aria-label="Notes to finish"><option value="1">One</option><option value="2">Two</option></select>';
  sheet.append(lengthRow);
  const lengthSelect=lengthRow.querySelector('select');
  const note=document.createElement('small');sheet.append(note);
  const prefs=()=>({missing:1,first:true,maqam:true,graph:mode==='phrase'?store.get('earTrial.contour.v2',true):true,...store.get(key+mode,{})});
  let phrase=[], song, sourceId, round=0, session, active=false, done=false, busy=false, serial=0, seen=[], chosen=-1;
  const within=s=>panel.querySelector(s);
  function stop(){
    ++serial;busy=false;stopAll();
    panel.querySelectorAll('.sounding').forEach(b=>b.classList.remove('sounding'));
    panel.querySelectorAll('.ex-slots .playing').forEach(b=>b.classList.remove('playing'));
    if(sheet.open)sheet.close();
  }
  function sound(seq,tag,after) {
    stop();
    const token=serial, ac=audioCtx();
    const setBusy=(v)=>{
      busy=v;
      panel.querySelectorAll('[data-sound]').forEach(b=>b.classList.toggle('sounding',v&&b.dataset.sound===tag));
      panel.querySelectorAll('[data-answer]').forEach(b=>b.disabled=v||done||seen.length<2);
    };
    setBusy(true);
    ac.resume().then(()=>{
      if(token!==serial)return;
      const onset=ac.currentTime+.08, times=[];
      let length=0;
      seq.forEach((n,i)=>{
        const next=seq[i+1];
        const gap=next && Number.isFinite(next.t-n.t)?Math.min(1.1,Math.max(.36,(next.t-n.t)/.7)):.57;
        times.push(length);
        playNote(n.midi,onset+length,Math.min(.85,gap*.94));
        length+=gap;
      });
      let prev=-2;
      function tick(){
        if(token!==serial)return;
        const t=ac.currentTime-onset;
        const i=t>=length?-1:times.filter(v=>v<=t).length-1;
        if(prev!==i){
          prev=i;
          const at = tag==='ending'?i+session.original.length-session.cut:i;
          panel.querySelectorAll('.ex-slots>span').forEach((slot,j)=>slot.classList.toggle('playing',i>=0 && tag!=='home' && at===j));
          const show=tag==='A' && (mode!=='close'||session.answer===0) || tag==='B'&&mode==='close'&&session.answer===1 || ['full','gap','ending'].includes(tag);
          panel.querySelectorAll('.bc-dot').forEach((p,j)=>p.classList.toggle('now',show&&i>=0&&j===at));
        }
        if(t>=length){setBusy(false);after?.();}
        else if(ac.state==='running')requestAnimationFrame(tick);
        else setBusy(false);
      }
      tick();
    }).catch(()=>{if(token===serial){setBusy(false);const message=within('[role=status]');if(message)message.textContent='Tap again to hear it.';}});
  }
  function contextFor(first, label) {
    const el=document.createElement('div');el.className='ex-context';
    if(prefs().first && first) {
      const b=document.createElement('button');b.type='button';b.dataset.sound='start';
      b.innerHTML='First note <strong>'+pitch(first)+'</strong>';
      b.onclick=()=>{if(!active)sound([first],'start')};
      b.disabled=active;el.append(b);
    }
    if (prefs().maqam && label){
      const text=document.createElement('bdi');text.textContent=label;el.append(text);
    }
    el.hidden=!el.children.length;
    return el;
  }
  function refreshHints(){
    const p=prefs();
    const ctx=contextFor(phrase[0],song?.maqamSure===false?'':maqamLabel(song?.maqam));
    hint.replaceChildren(...ctx.childNodes);
    hint.hidden=!phrase.length || mode!=='phrase' || !hint.children.length;
    const first=root.firstElementChild;
    if(first && !active && phrase.length>1)first.innerHTML=p.first?pitch(phrase[0]):'?';
  }
  const pickActivity=()=>{
    stop();done=false;seen=[];chosen=-1;
    const scale=studyScale(song);
    if(mode==='close') session=cadence(scale||scales.versions.find(v=>v.id==='bayati'),round,Math.random()<.5?0:1);
    if(mode==='change')session=changedNote(phrase,scale,1+Math.floor(Math.random()*(phrase.length-1)),Math.random()<.5);
    if(mode==='finish')session={original:phrase,cut:Math.min(phrase.length-1,prefs().missing)};
  };
  function render(){
    menu.value=mode;
    bar.hidden=phrase.length<2;
    screen.classList.toggle('ex-enabled',!bar.hidden);
    menu.disabled=active;
    bar.querySelector('button').disabled=active;
    const special=mode!=='phrase'&&!bar.hidden&&!active;
    screen.classList.toggle('ex-active',special);
    panel.hidden=!special;
    refreshHints();
    if(!special)return;
    const closing=mode==='close', moving=mode==='change', prefsNow=prefs();
    if(!session){panel.innerHTML='<p>Try another phrase.</p>';return;}
    const seq=session.original;
    const family=closing&&!studyScale(song)?'Bayati on ري':song?.maqamSure===false?'':maqamLabel(song?.maqam);
    const playable=seen.length===2;
    panel.replaceChildren(contextFor(seq[0],family));
    const heading=document.createElement('h2');
    heading.textContent=closing?'Which ending lands?':moving?'Which note changed?':'Can you finish the phrase?';
    panel.append(heading);
    const question=document.createElement('p');question.className='ex-tip';
    question.textContent=closing?'Listen for the return to the home note.':moving?'The first note stays the same. Listen for one change.':'Listen once, then fill the gap on your oud.';
    if(done)question.textContent=closing?'Play the highlighted ending on your oud.':moving?'Compare A with B at the highlighted note.':'Play it again with the whole phrase.';
    panel.append(question);
    const score=document.createElement('div');score.className='ex-score';
    const graph=done&&prefsNow.graph;
    if(graph){
      const w=seq.length*56;
      score.innerHTML=contourSVG(seq.map(n=>n.midi),seq.map(()=> 'shown'),{w,h:64,xs:seq.map((_,i)=>w-28-i*56)});
    }
    const slots=document.createElement('div');slots.className='ex-slots';
    seq.forEach((n,i)=>{
      const b=document.createElement('span');
      if(done||(!i&&prefsNow.first))b.innerHTML=pitch(n);
      else if(moving)b.textContent=String(i+1);
      else b.textContent='·';
      if(done && (closing&&i===seq.length-1 || moving&&i===session.answer || mode==='finish'&&i>=seq.length-session.cut)) b.className='ex-answer';
      slots.append(b);
    });
    score.append(slots);panel.append(score);
    const status=document.createElement('div');status.setAttribute('role','status');status.className='ex-status';
    const row=()=>{const d=document.createElement('div');d.className='ex-actions';panel.append(d);return d;};
    const button=(parent,title,fn,tag)=>{
      const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;
      if(tag)b.dataset.sound=tag;
      parent.append(b);return b;
    };
    if(closing||moving){
      const pair=row();
      ['A','B'].forEach((tag,i)=>{
        const play=button(pair,'Hear '+tag,()=>{
          if(!done)status.textContent='Listening to '+tag+'…';
          sound(session.options[i],tag,()=>{
            if(!seen.includes(i))seen.push(i);
            play.classList.add('heard');
            if(done)return;
            status.textContent=seen.length<2?'Now hear '+(i?'A':'B')+'.':closing?'Choose the ending.':'Count from the right.';
            panel.querySelectorAll('[data-answer]').forEach(b=>b.disabled=seen.length<2);
          });
        },tag);
        if(seen.includes(i))play.classList.add('heard');
      });
      if(!done){
        const choices=row();choices.classList.add('ex-answers');
        (closing?[0,1]:seq.slice(1).map((_,i)=>i+1).reverse()).forEach(i=>{
          const b=button(choices,closing?'Choose '+(i?'B':'A'):'Note '+(i+1),()=>{
            if(busy||seen.length!==2||done)return;
            chosen=i;done=true;render();
          });
          b.dataset.answer=i;b.disabled=!playable;
        });
        status.textContent=playable?'Choose your answer.':seen.length?'Hear the other version.':'Hear both versions, then choose.';
      } else {
        const correct=chosen===session.answer;
        status.textContent=(correct?'Right. ':'Listen again. ')+(closing?
          (session.answer?'B':'A')+' returns to '+session.home.ar+'.':
          'Note '+(session.answer+1)+' changed. A is the original.');
      }
      if(closing)button(row(),'Hear home note',()=>sound([session.home],'home'),'home');
    }else{
      const cut=seq.length-session.cut;
      const controls=row();
      button(controls,'Hear full phrase',()=>sound(seq,'full',()=>{if(!seen.includes(0))seen.push(0);if(!done){within('[data-sound="gap"]').disabled=false;status.textContent='Now try the gap.';}}),'full');
      const gap=button(controls,'Leave a gap',()=>sound(seq.slice(0,cut),'gap',()=>{if(!seen.includes(1))seen.push(1);if(!done){status.textContent='Your turn. Play the last '+(session.cut===1?'note.':'two notes.');within('[data-reveal]').disabled=false;}}),'gap');
      gap.disabled=!seen.includes(0);
      if(!done){
        const reveal=button(row(),'Check the ending',()=>{if(busy||!seen.includes(1))return;done=true;render();sound(seq.slice(cut),'ending')});
        reveal.dataset.reveal='';reveal.disabled=!seen.includes(1);
        status.textContent=seen.includes(1)?'Play the missing ending.':'Missing '+(session.cut===1?'one note.':'two notes.');
      }else{
        status.textContent='Compare your ending with the highlighted notes.';
        button(row(),'Replay ending',()=>sound(seq.slice(cut),'ending'),'ending');
      }
    }
    panel.append(status);
    panel.classList.toggle('answered',done);
    const next=button(panel,closing?'Another ending':moving?'Next comparison':'Next phrase',()=>{
      if(closing){round++;pickActivity();render()}else screen.querySelector('#ecSkip').click();
    });
    next.className='ex-next';
  }

  menu.onchange=()=>{
    mode=menu.value;store.set(key+'mode',mode);round=0;
    pickActivity();refresh(prefs().graph);render();
  };
  bar.querySelector('button').onclick=()=>{
    stop();sheet.querySelector('p').textContent=modes[mode];
    for(const [id,input] of Object.entries(form))input.checked=prefs()[id];
    lengthRow.hidden=mode!=='finish';
    lengthSelect.options[1].disabled=phrase.length<3;
    lengthSelect.value=String(Math.min(phrase.length-1,prefs().missing));
    note.textContent=mode==='phrase'?'Saved for this exercise on this device.':'The graph appears after you answer. Settings are saved for this exercise.';
    sheet.showModal();
  };
  sheet.querySelector('button').onclick=()=>sheet.close();
  sheet.onclose=()=>{
    const value=Object.fromEntries(Object.entries(form).map(([k,input])=>[k,input.checked]));
    value.missing=Number(lengthSelect.value)===2?2:1;
    const changedGap = mode==='finish' && value.missing!==prefs().missing;
    store.set(key+mode,value);
    if(changedGap)pickActivity();
    refresh(value.graph);render();
  };
  return {
    first:()=>mode==='phrase'&&prefs().first,
    setGraph(graph){store.set(key+'phrase',{...prefs(),graph})},
    graph:()=>prefs().graph,
    update(notes,ctx,identity,canPlay){
      const changed=identity!==sourceId;
      if(changed&&sourceId)round++;
      sourceId=identity;phrase=notes;song=ctx.song;active=!canPlay;
      if(changed&&notes.length>=2&&!active)pickActivity();
      render();
    },
    stop(){stop();sourceId=null;}
  };
}
