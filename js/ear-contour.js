import { installEarExercises } from './ear-exercises.js';
// Private practice aid. Pitch height, distance in the scale, and a live intonation verdict
// are three separate concepts. This helper never grades a microphone response.
import { contourSVG, scaleSteps } from './by-ear-core.js';
import { maqamOf } from './learn-mode.js';
import scales from './songs/maqamat.js';
import { NOTES } from './notes.js';

export function movement(from, to, song) {
  const delta = to - from, amount = Math.abs(delta);
  if (amount < .05) return { name: 'Same', distance: 'Repeat' };
  const name = delta > 0 ? 'Up' : 'Down';
  const family = maqamOf(song);
  const tonic = /\bon (Do|Re|Mi|Fa|Sol|La|Si)(?![a-zA-Z♭♯#])/.exec(song?.maqam || '')?.[1];
  const v = family && tonic && song.maqamSure !== false && scales.versions.find(s =>
    s.id.split('-')[0] === family && NOTES[s.lines[0][0]]?.name.split(' ')[0] === tonic);
  if (v) {
    const path = (delta > 0 ? v.lines.slice(0, 2) : v.lines.slice(2)).flat().map(k => NOTES[k].midi);
    const steps = Math.abs(scaleSteps(path, from, to, .08) ?? 0);
    if (steps) return { name, distance: steps + (steps === 1 ? ' step' : ' steps') };
  }
  // Preserve quarter tones when no reliable scale path can be established.
  const tones = Math.round(amount * 2) / 4;
  const distance = tones === .25 ? '¼ tone' : tones === .5 ? '½ tone' : tones === .75 ? '¾ tone'
    : tones === 1 ? '1 tone' : tones > 0 ? tones + ' tones' : 'Slightly';
  return { name, distance: Math.abs(2 * tones - amount) > .04 ? '≈ ' + distance : distance };
}

export function makeContour({ root, store, audioCtx, playNote, stopAll }) {
  const box = document.createElement('section');
  box.className = 'hear-steps'; box.hidden = true;
  box.innerHTML = '<div class="hs-controls"><button type="button">Hear phrase</button><button type="button" aria-expanded="false">Show shape</button></div>' +
    '<div class="hs-line" hidden></div><p class="hs-help" aria-live="polite"></p><div class="hs-extra"><button type="button" hidden>How far?</button><button type="button" hidden>Hide hints</button></div>';
  root.after(box);
  const quiz = document.createElement('div');
  quiz.className = 'hs-quiz';
  quiz.innerHTML = '<button type="button" class="hs-test">Test my ear</button><div class="hs-choices" hidden><button type="button">Up</button><button type="button">Same</button><button type="button">Down</button></div>';
  box.append(quiz);
  const test = quiz.querySelector('.hs-test'), choices = quiz.querySelector('.hs-choices');
  const listenOnly = !navigator.mediaDevices?.getUserMedia;
  const screen = root.closest('#echoView');
  const setListenOnly = active => {
    screen.classList.toggle('ear-listen-only',listenOnly && active);
    if (listenOnly && active) screen.querySelector('#ecSkip').textContent='Next phrase ›';
  };
  const [hear, shape, far, hide] = box.querySelectorAll('button');
  const line = box.querySelector('.hs-line'), help = box.querySelector('.hs-help');
  // T81. The By ear graph belongs directly above the same note centres.
  // One horizontal baseline. No vertical scale or direction cards.
  root.before(line);
  const graphKey = 'earTrial.contour.v2';
  let phrase = [], song, id, level = 1, idle = true, selected = null, generation = 0;
  let current = -1, dots = [], targets = [];
  const paint = () => {
    if (line.hidden || !line.clientWidth || phrase.length < 2) return;
    const w = line.clientWidth, h = line.clientHeight;
    const bounds = line.getBoundingClientRect();
    const xs = Array.from(root.children, item => {
      const r = item.getBoundingClientRect();
      return r.left + r.width / 2 - bounds.left;
    });
    if (xs.length !== phrase.length) return;
    const states = phrase.map((_,i) => i === current ? 'now' : i === selected ? 'shown' : '');
    const drawing = document.createElement('div');
    drawing.innerHTML = contourSVG(phrase.map(n => n.midi), states, { w, h, rtl:true, xs });
    const svg = drawing.firstElementChild;
    dots = [...svg.querySelectorAll('.bc-dot')];
    line.querySelector('svg')?.remove();
    line.prepend(svg);
    targets.forEach((b,i) => { b.style.left = xs[i]+'px'; b.style.width = (w/phrase.length)+'px'; });
  };
  const resize = new ResizeObserver(paint);
  resize.observe(line);
  resize.observe(root);

  const highlight = (i) => {
    if (current === i) return;
    current = i;
    dots.forEach((dot, j) => {
      dot.classList.toggle('now', j===i);
      dot.setAttribute('r', j===i ? 7 : 5);
    });
  };
  function sample(start, end) {
    if (!idle || !phrase.length) return;
    const ac = audioCtx(); ac.resume(); stopAll();
    const token = ++generation;
    const t0 = ac.currentTime + .10;
    let length = 0;
    const times = [];
    for (let i = start; i < end; i++) {
      const gap = i + 1 < end ? (phrase[i+1].t - phrase[i].t) : .65;
      const span = end - start === 2 ? .80 : Math.max(.42, Math.min(1.15, gap / .65));
      times.push(length);
      playNote(phrase[i].midi, t0 + length, Math.min(.86, span * .93));
      length += span;
    }
    const tick = () => {
      if (token !== generation || !idle || box.hidden || ac.state === 'closed') return;
      const t = ac.currentTime - t0;
      if (t >= length || ac.state !== 'running' && t >= 0) { highlight(-1); return; }
      highlight(t < 0 ? -1 : start + times.filter(x => x <= t).length - 1);
      if (ac.state === 'running' || t >= 0) requestAnimationFrame(tick);
    };
    ac.resume().then(tick).catch(() => { help.textContent = 'Tap Hear phrase again to start the sound.'; });
  }
  function draw() {
    quiz.hidden = !idle;
    choices.hidden = true;
    test.textContent = selected == null ? 'Test my ear' : 'Test this change';
    line.replaceChildren();
    dots=[];targets=[];
    line.hidden = !level || box.hidden;
    root.classList.toggle('hs-linked', !line.hidden);
    if (!box.hidden) line.style.setProperty('--count',phrase.length);
    shape.setAttribute('aria-expanded',String(!!level));
    shape.textContent = level ? 'Replay change' : 'Show shape';
    shape.hidden = !!level && (!idle || selected == null);
    far.hidden = !level;
    far.textContent = level === 2 ? 'Hide distances' : 'How far?';
    hide.hidden = !level;
    hear.disabled = !idle;
    help.textContent = !level ? 'Listen, then hum it before looking.' : idle
      ? selected == null ? 'Start on the right. Tap a dot to hear the change.' :
        'Notes '+selected+' and '+(selected+1)+' · '+movement(phrase[selected-1].midi,phrase[selected].midi,song).distance
      : 'Follow the pitch. Up means higher in sound.';
    if(line.hidden) return;
    for (let i = 0; i < phrase.length; i++) {
      const m = i ? movement(phrase[i-1].midi,phrase[i].midi,song) : null;
      const b = document.createElement('button'); b.type='button'; b.disabled=!idle;
      b.className='hs-point';
      if(i && level===2){
        const gap=document.createElement('span');
        gap.className='hs-gap';
        gap.textContent=m.distance;
        b.append(gap);
      }
      b.setAttribute('aria-label',i ? 'Notes '+i+' and '+(i+1)+', '+m.name+(level===2?', '+m.distance:'') : 'First note');
      b.setAttribute('aria-pressed',String(i===selected));
      b.onclick=()=>{
        if(i){selected=i;store.set('earTrial.pair.'+id,i);draw();targets[i].focus({preventScroll:true});}
        sample(Math.max(0,i-1),i+1);
      };
      targets.push(b);
      line.append(b);
    }
    line.classList.toggle('with-distance',level===2);
    paint();
  }
  const activities=installEarExercises({ root,store,audioCtx,playNote,stopAll,
    refresh(graph) {
      ++generation;current=-1;
      level=graph?1:0;draw();
    }
  });
  let pair = 1;
  test.onclick = () => {
    if (!idle || phrase.length < 2) return;
    if (!choices.hidden) { sample(pair-1,pair+1); return; }
    level = 0;
    draw();
    const progress = store.get('earTrial.progress.'+id, {});
    const strength = i => Math.max(-4,Math.min(4,Number(progress[i]) || 0));
    pair = selected ?? phrase.slice(1).map((_,i)=>i+1).sort((a,b)=>strength(a)-strength(b))[0];
    test.textContent='Hear the pair again';
    choices.hidden=false;
    help.textContent='Where does the second note go?';
    sample(pair-1,pair+1);
  };
  for (const b of choices.children) b.onclick=()=>{
    if (!idle || choices.hidden) return;
    const m=movement(phrase[pair-1].midi,phrase[pair].midi,song);
    const correct = b.textContent === m.name;
    const key='earTrial.progress.'+id, progress=store.get(key,{});
    progress[pair] = Math.max(-4,Math.min(4,(Number(progress[pair])||0) + (correct ? 1 : -1)));
    store.set(key,progress);
    selected=correct?null:pair;
    store.set('earTrial.pair.'+id,selected);
    draw();
    help.textContent=(correct?'Right. ':'Listen for this change. ')+m.name+(m.name==='Same'?' · same pitch':' · '+m.distance)+'.';
    sample(pair-1,pair+1);
  };
  hear.onclick=()=>sample(0,phrase.length);
  shape.onclick=()=>{if(!level){level=1;store.set(graphKey,true);activities.setGraph(true);draw();}else if(selected!=null)sample(selected-1,selected+1);};
  far.onclick=()=>{level=level===2?1:2;draw();};
  hide.onclick=()=>{level=0;store.set(graphKey,false);activities.setGraph(false);draw();};
  return {
    first:()=>activities.first(),
    update(P,context,k,state) {
      const nextId=[context.song.id,context.version?.id,context.pass?.id,k,P.map(n=>n.midi).join('_')].join('.');
      const canPlay=state==='idle';
      activities.update(P,context,nextId,canPlay);
      if (nextId===id && canPlay===idle && !box.hidden) return;
      ++generation;current=-1;
      if (nextId!==id) {
        level=activities.graph()?1:0;
        const saved=store.get('earTrial.pair.'+nextId,null);
        selected=Number.isInteger(saved)&&saved>0&&saved<P.length?saved:null;
      }
      id=nextId;phrase=P;song=context.song;idle=canPlay;box.hidden=P.length<2;
      setListenOnly(!box.hidden);
      draw();
    },
    stop(){activities.stop();++generation;highlight(-1);choices.hidden=true;id=null;}
  };
}
