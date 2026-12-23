// The same live lesson data powers two private layouts. This view never marks a take complete.
import { neck } from './lab-neck.js';
import { noteHTML } from './note-name.js';

const icons = {
  back:'M15 5l-7 7 7 7', left:'M15 6l-6 6 6 6', right:'M9 6l6 6-6 6',
  prev:'M5 5v14m14-14L8 12l11 7Z', next:'M19 5v14M5 5l11 7-11 7Z',
  play:'M7 4l13 8-13 8Z', pause:'M7 5h3v14H7ZM14 5h3v14h-3Z',
  loop:'M3 11V9q0-4 4-4h12m-3-3 3 3-3 3m5 5v2q0 4-4 4H5m3 3-3-3 3-3',
  lab:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  camera:'M2 8h5l2-3h6l2 3h5v12H2ZM16 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  x:'M6 6l12 12M18 6 6 18', up:'M12 21V3M5 10l7-7 7 7', down:'M12 3v18m-7-7 7 7 7-7'
};
const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[id]+'"/></svg>';
const btn = (id,label,d=id) => '<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(d)+'</button>';
const pref = 'oudcoach.lesson-study.v5';
const defaults = {layout:'moves', cues:'short', speed:.6, theme:'paper', type:'engraved', grouping:'group', neck:'show', size:'normal', pick:'suggest', motion:'auto'};
export function createLessonLab(api) {
  let p = {...defaults};
  try { Object.assign(p, JSON.parse(localStorage.getItem(pref)||'{}')); } catch {}
  const entry = new URLSearchParams(location.search).get('view');
  if(entry==='moves'||entry==='focus')p.layout=entry;
  const save = () => { try { localStorage.setItem(pref, JSON.stringify(p)); } catch {} };
  const shell = document.createElement('div');
  document.body.append(shell);
  const root = shell.attachShadow({mode:'open'});
  const $ = sel => root.querySelector(sel);
  const menu = document.createElement('button');
  menu.type='button'; menu.textContent='Try Moves / Focus'; menu.className='loop-btn';
  const lesson = document.querySelector('#lesson');
  document.querySelector('#stepHint').after(menu);
  menu.hidden=true;
  root.innerHTML = `
    <link rel="stylesheet" href="style-lesson-lab.css">
    <dialog id="trial" aria-label="Lesson studio">
    <main>
      <header>${btn('back','Song page')}<h1 tabindex="-1" dir="auto"></h1>
        ${btn('clean','Pause for screenshot','camera')}<button id="lab">${icon('lab')}Test</button>
      </header>
      <nav aria-label="Lesson design"><button id="moves">Moves</button><button id="focus">Focus</button></nav>
      <div id="line">${btn('before','Previous line','left')}<button id="choose"></button>${btn('after','Next line','right')}</div>
      <div id="score" aria-label="Phrase"></div>
      <section id="target">
        <div id="name"></div>
        <div class="cue course-cue" dir="ltr" role="group"><span>String</span><strong id="course"></strong></div>
        <span class="cue-divider" aria-hidden="true">·</span>
        <div class="cue finger-cue" dir="ltr" role="group"><span>Finger</span><strong id="finger"></strong></div>
      </section>
      <div id="pick"></div>
      <div id="wood">${neck(0)}</div>
      <div id="count"><span id="at"></span><span id="hint"></span></div>
      <footer><button id="speed" aria-label="Change playback speed"></button>${btn('prev','Previous note')}${btn('play','Play')}${btn('next','Next note')}${btn('loop','Repeat line')}</footer>
      <button id="original">Standard lesson</button>
      <span id="cleanHint" hidden>Tap anywhere to return</span><button id="restore" hidden aria-label="Return to controls"></button>
    </main>
    <dialog id="settings" aria-label="Test lesson designs">
      <header><h2>Test the lesson</h2>${btn('done','Close settings','x')}</header>
      <label>Song<select id="songs"></select></label><label>Line<select id="lines"></select></label>
      <fieldset><legend>Repeat a passage</legend><div id="range">
        <label>From<select id="from"></select></label>
        <label>To<select id="to"></select></label></div>
        <div id="rangeActions"><button id="whole">Whole line</button><button id="repeat">Repeat selection</button></div></fieldset>
      <div id="prefs"></div>
      <p>Try the same passage both ways. Arrows suggest alternating strokes. They’re not measured from the recording.</p>
      <button id="bookmark">Save this comparison</button>
      <div id="saved"></div><button id="reset">Reset test settings</button>
    </dialog>
    </dialog>`;
  const box=$('#trial'), settings=$('#settings'), score=$('#score');
  const options = [
    ['cues','Focus labels',['short','S · F'],['full','String · Finger']],
    ['theme','Appearance',['paper','Paper'],['ebony','Ebony']],
    ['type','Numerals',['engraved','Serif'],['plain','Plain']],
    ['size','Text',['normal','Regular'],['large','Larger']],
    ['grouping','Repeats',['group','Together'],['split','Separate']],
    ['neck','Oud neck',['show','Show'],['hide','Hide']],
    ['pick','Pick guide',['suggest','Alternate'],['off','Off']],
    ['motion','Motion',['auto','System'],['still','Still']]
  ];
  for (const [key,label,...opts] of options) {
    const row=document.createElement('label');
    row.append(label);
    const sel=document.createElement('select'); sel.id='pref-'+key;
    for(const [v,name] of opts) sel.add(new Option(name,v));
    sel.onchange=()=>{p[key]=sel.value;save();layout()};
    row.append(sel);$('#prefs').append(row);
  }
  let data, notes, groups, lookup, idx=0, page=-1, size=7, running=false, held=false, loop=false, standard=false;
  const play = api.player;
  let range=null;
  const setPressed=(el,flag)=>el.setAttribute('aria-pressed',String(flag));
  const low = n => (n.low || n.midi < 48) && !n.ar.includes('قرار');
  const symbol = n => '<span class="symbol">'+noteHTML(n)+(low(n)?'<small lang="ar">قرار</small>':'')+'</span>';
  const finger = n => n.finger ? String(n.finger) : 'Open';
  const num = n => Number.isInteger(n) ? '<b>'+n+'</b>' : '–';
  function reading(){
    groups=[]; lookup=[];
    notes.forEach((n,i)=>{
      let g=groups.at(-1);
      if(p.grouping==='split'||!g||g.note.midi!==n.midi||g.note.string!==n.string||g.note.finger!==n.finger||n.line!==g.note.line){
        g={first:i,note:n,len:0};groups.push(g);
      }
      ++g.len;lookup[i]=groups.length-1;
    });
  }
  function renderPage(){
    const start=page*size;
    score.replaceChildren();
    for (const g of groups.slice(start,start+size)){
      const n=g.note, b=document.createElement('button');
      b.className='event';b.dataset.pos=score.children.length;
      b.setAttribute('aria-label',n.ar+', string '+n.string+', '+(n.finger?'finger '+n.finger:'open')+', '+g.len+' notes');
      const arrow = p.pick==='suggest'?icon(g.first%2?'up':'down'):'';
      b.innerHTML='<span class="attack">'+arrow+(g.len>1?'<small>×'+g.len+'</small>':'')+'</span>'+
        '<span class="where">String '+num(n.string)+'</span><span class="where">'+(n.finger?'Finger '+num(n.finger):'Open')+'</span>'+symbol(n);
      b.onclick=()=>seek(g.first);
      score.append(b);
    }
    $('#choose').textContent='Line '+data.lineNo+(groups.length>size?'   ·   Part '+(page+1)+' of '+Math.ceil(groups.length/size):' of '+data.count);
    $('#before').disabled=page===0&&!(+data.lineNo>1);
    $('#after').disabled=(page+1)*size>=groups.length&&!(+data.lineNo<data.count);
  }
  function paint(i,force=false){
    if(!force && i===idx)return;
    idx=i;
    const n=notes[i], pos=lookup[i], g=groups[pos], sub=i-g.first;
    if(page!==Math.floor(pos/size)){page=Math.floor(pos/size);renderPage()}
    for(const b of score.children){
      const on=b===score.children[pos%size];
      const group=groups[page*size+Number(b.dataset.pos)];
      b.classList.toggle('outside',!!range && (group.first>range[1] || group.first+group.len<=range[0]));
      b.setAttribute('aria-current',String(on));
      const a=b.querySelector('.attack svg');
      if(a) a.style.transform=on&&sub%2?'rotate(180deg)':'';
    }
    $('#name').innerHTML=symbol(n);
    $('#course').textContent=n.string??'–';
    $('#finger').textContent=finger(n);
    $('#finger').className=n.finger?'':'open';
    $('.course-cue').setAttribute('aria-label','String '+(n.string??'unknown'));
    $('.finger-cue').setAttribute('aria-label',n.finger?'Finger '+n.finger:'Open string');
    $('.finger-cue span').textContent=p.cues==='short'?(n.finger?'F':''):'Finger';
    $('#pick').innerHTML=p.pick==='suggest'?icon(i%2?'up':'down')+(i%2?'Upstroke':'Downstroke'):'';
    $('#at').textContent='Note '+(i+1)+' of '+notes.length+(g.len>1?'  ·  '+(sub+1)+'/'+g.len:'');
    $('#hint').textContent=range?'Loop '+(range[0]+1)+'–'+(range[1]+1):loop?'Repeating line':running?'Playing':held?'Paused':'Tap a note to start there';
    const c=n.string, open=data.strings[c-1]?.midi;
    const x=40+1250*(1-2**(-((n.finger?n.midi:open)-open)/12));
    const y=72+(3.5-c)*(18.7+(x-42)*3.3/333);
    const usable=Number.isFinite(x)&&x>=35&&x<369&&c<=data.courses;
    const mark=$('.finger');mark.style.visibility=usable?'visible':'hidden';
    if(usable) mark.setAttribute('transform','translate('+x+' '+y+')');
    root.querySelectorAll('[data-c]').forEach(w=>{
      w.classList.toggle('lit',+w.dataset.c===c);
      w.style.visibility=+w.dataset.c>data.courses?'hidden':'';
    });
    if(running&&p.motion==='auto'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('.lit .lightWire')?.animate([{transform:'translateY(1.8px)'},{transform:'translateY(-1px)'},{transform:'none'}],{duration:145,easing:'ease-out'});
    }
    $('#prev').disabled=i===0;$('#next').disabled=i===notes.length-1;
  }
  function layout(){
    for(const key of ['layout','cues','theme','type','size','neck','pick','motion']) box.dataset[key]=p[key];
    $('.course-cue span').textContent=p.cues==='short'?'S':'String';
    for(const [key] of options) $('#pref-'+key).value=p[key];
    for(const mode of ['focus','moves'])setPressed($('#'+mode),mode===p.layout);
    $('#speed').textContent=Math.round(p.speed*100)+'%';
    size=Math.min(7,Math.max(3,Math.floor((innerWidth-30)/44)),Math.max(3,Math.floor((innerHeight-255-(p.neck==='show'?(innerHeight<=590?0:innerHeight<=710?96:Math.min(innerHeight*.16,144)):0))/(p.size==='large'?52:44))));
    reading();page=-1;paint(idx,true);
  }
  function state(){
    $('#speed').setAttribute('aria-label','Playback speed '+Math.round(100*p.speed)+' percent. Tap to change');
    $('#play').innerHTML=icon(running?'pause':'play')+(running?'Pause':held?'Resume':'Play');
    $('#play').setAttribute('aria-label',running?'Pause':held?'Resume':'Play');
    setPressed($('#loop'),loop);paint(idx,true);
  }
  function stop(){
    play.studyFrame=null;
    if(running||held)play.stop();
    if(held)api.audioCtx().resume().catch(()=>{});
    running=held=false;
  }
  function begin(){
    const start=idx;
    running=true;play.studyFrame=ci=>{if(running)paint(start+ci)};
    const end=range?range[1]+1:notes.length;
    const bound=notes[end]?.t??Infinity;
    const sound=data.sound.filter(n=>(start===0||n.t>=notes[start].t-.0001)&&n.t<bound-.0001);
    play.play(notes.slice(start,end),p.speed,()=>{
      play.studyFrame=null;running=held=false;idx=range?range[0]:0;state();
      if(loop&&box.open)begin();
    },sound.length?sound:notes.slice(start,end));
    state();
  }
  function pause(){
    if(!running)return;
    running=false;held=true;
    api.audioCtx().suspend().catch(()=>{stop();state()});state();
  }
  function seek(i){
    if(range&&(i<range[0]||i>range[1])){range=null;loop=false}
    const resume=running;stop();idx=Math.min(notes.length-1,Math.max(0,i));
    if(resume)begin();else state();
  }
  function exit(){
    if(!box.open)return;
    stop();if(settings.open)settings.close();box.close();
    document.documentElement.style.overflow=previousOverflow;
  }
  function open(){
    if(box.open)return;
    api.stopEverything();
    data=api.get();notes=data.notes;
    if(!notes.length)return;
    previousOverflow=document.documentElement.style.overflow;
    document.documentElement.style.overflow='hidden';
    standard=false;idx=0;range=null;loop=false;clean(false);
    $('h1').textContent=data.song.title;
    layout();state();box.showModal();$('h1').focus({preventScroll:true});
  }
  let previousOverflow='';
  let hintTimer;
  function clean(on){
    clearTimeout(hintTimer);
    $('#cleanHint').hidden=!on;
    if(on)hintTimer=setTimeout(()=>{$('#cleanHint').hidden=true},1050);
    if(on)pause();
    score.inert=on;$('#choose').disabled=on;
    box.classList.toggle('clean',on);$('#restore').hidden=!on;
  }
  function change(s,line){
    exit(); standard=false;api.open(s,line);
  }
  function turn(delta){
    if(page+delta>=0&&(page+delta)*size<groups.length){
      stop();seek(groups[(page+delta)*size].first);
    }else change(data.song,Number(data.lineNo)+delta);
  }
  $('#before').onclick=()=>turn(-1); $('#after').onclick=()=>turn(1);
  $('#moves').onclick=$('#focus').onclick=e=>{p.layout=e.currentTarget.id;save();layout()};
  $('#clean').onclick=()=>clean(true);$('#restore').onclick=()=>clean(false);
  $('#prev').onclick=()=>seek(idx-1);$('#next').onclick=()=>seek(idx+1);
  $('#loop').onclick=()=>{
    if(range){range=null;loop=false;seek(idx);return}
    loop=!loop;state()
  };
  $('#speed').onclick=()=>{
    const rates=[.5,.6,.75,1];p.speed=rates[(rates.indexOf(p.speed)+1)%rates.length];save();
    $('#speed').textContent=Math.round(100*p.speed)+'%';seek(idx);
  };
  $('#play').onclick=()=>{
    if(running)return pause();
    if(!held)return begin();
    api.audioCtx().resume().catch(()=>{stop();state()});held=false;running=true;state();
  };
  $('#back').onclick=()=>{exit();api.closeLine()};
  function original(){standard=true;exit();menu.focus({preventScroll:true})}
  $('#original').onclick=original;
  box.oncancel=e=>{e.preventDefault();if(box.classList.contains('clean'))clean(false);else original()};
  menu.onclick=open;
  $('#lab').onclick=$('#choose').onclick=()=>{
    pause();
    const choices=api.choices();
    if(!choices.includes(data.song))choices.unshift(data.song);
    $('#songs').replaceChildren(...choices.map((s,i)=>new Option(s.title,String(i),false,s===data.song)));
    $('#songs').onchange=()=>change(choices[+$('#songs').value],1);
    const lines=Array.from({length:data.count},(_,i)=>new Option('Line '+(i+1),String(i+1),false,i+1===data.lineNo));
    if(!Number.isInteger(data.lineNo))lines.push(new Option('Current selection','',false,true));
    $('#lines').replaceChildren(...lines);
    $('#lines').onchange=()=>change(data.song,+$('#lines').value);
    const opts=(n,i)=>new Option((i+1)+'  '+n.ar,String(i));
    for(const key of ['from','to']) $('#'+key).replaceChildren(...notes.map(opts));
    $('#from').value=String(range?range[0]:idx);
    $('#to').value=String(range?range[1]:notes.length-1);
    settings.showModal();settings.scrollTop=0;
  };
  $('#from').onchange=()=>{if(+$('#from').value>+$('#to').value)$('#to').value=$('#from').value};
  $('#to').onchange=()=>{if(+$('#to').value<+$('#from').value)$('#from').value=$('#to').value};
  $('#repeat').onclick=()=>{
    stop();range=[+$('#from').value,+$('#to').value];idx=range[0];loop=true;settings.close();state();begin()
  };
  $('#whole').onclick=()=>{stop();range=null;idx=0;loop=false;settings.close();state()};
  $('#done').onclick=()=>settings.close();
  // A comparison stays on this device. Copy only the view settings, never audio or upload IDs.
  const savedKey=pref+'.comparison';
  const saved=()=>{
    let item;
    try {item=JSON.parse(localStorage.getItem(savedKey))} catch {}
    $('#saved').replaceChildren();
    if(!item)return;
    const summary=document.createElement('button');
    summary.textContent='Apply saved '+item.layout+' · '+item.theme+' · '+Math.round(item.speed*100)+'%';
    summary.onclick=()=>{stop();p={...defaults,...item};save();layout();state();settings.close()};
    $('#saved').append(summary);
  };
  saved();
  $('#bookmark').onclick=()=>{
    try {localStorage.setItem(savedKey,JSON.stringify(p));saved()}
    catch {$('#bookmark').textContent='Device storage unavailable'}
  };
  $('#reset').onclick=()=>{stop();loop=false;range=null;idx=0;p={...defaults};save();layout();state()};
  addEventListener('resize',()=>{if(box.open)layout()});
  window.addEventListener('pagehide',()=>{if(box.open)pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&box.open)pause()});
  return {leave:exit,lesson(eligible){
    menu.hidden=!eligible;
    if (eligible && !standard && !lesson.hidden && !box.open) open();
    if(!eligible){exit();standard=false;}
  }};
}
