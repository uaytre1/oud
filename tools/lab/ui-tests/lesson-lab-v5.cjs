// Run from a private evidence folder with PWMOD and LAB_URL pointing to this branch.
const {chromium,webkit}=require(process.env.PWMOD||'playwright'),assert=require('node:assert/strict'),fs=require('fs')
const engine=process.argv[2]||'chromium', base=process.env.LAB_URL||'http://127.0.0.1:8894/';
(async()=>{const b=await ({chromium,webkit}[engine]).launch();try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});const errors=[];
p.setDefaultTimeout(12500)
p.on('pageerror',e=>errors.push(e.message.slice(0,128)));p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url().slice(0,94)])})
const at=()=>p.locator('#at').innerText(),click=id=>p.locator('#'+id).click(),wait=t=>p.waitForTimeout(t),shot=path=>p.screenshot({path:engine+'-'+path+'.png'})
await p.goto(base+'index.html#/lesson/1/listen');await p.waitForSelector('#lesson:not([hidden])')
assert.equal(await p.locator('#trial').count(),0)
await p.goto(base+'index.html?lessonLab=1#/lesson/1/listen');await wait(1200);console.log(p.url(),errors,await p.evaluate(()=>document.body.innerText.slice(0,70)));await p.waitForSelector('#trial[open]');await p.evaluate(()=>document.fonts.ready)
await wait(300);await shot('moves');console.log('OFF and ON, start',await at(),await p.locator('#score button').count())
await click('play');await wait(1950);await click('focus');await wait(350);await click('play');let paused=await at();await wait(610);assert.equal(await at(),paused);console.log('pause',paused)
await click('moves');assert.equal(await at(),paused);await click('clean');await wait(1200);await shot('photo');await click('restore')
await click('play');await wait(1800);await click('play');assert.notEqual(await at(),paused);console.log('resume',await at())
await click('lab');await p.selectOption('#pref-theme','ebony');await p.selectOption('#pref-size','large');await p.selectOption('#pref-grouping','split');await click('bookmark');await shot('tools');await click('done');await click('focus');await shot('ebony')
await click('lab');await click('reset');await click('done');await click('focus');await shot('focus')
await click('lab');await p.locator('#saved button').click();assert.equal(await p.locator('#trial').getAttribute('data-theme'),'ebony')
let flags=[]
for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[1024,768]]){
 await p.setViewportSize({width,height});await wait(90)
 for(const mode of ['moves','focus']){
 await click(mode)
 const issues=await p.locator('#trial').evaluate(e=>{const el=x=>e.querySelector(x),s=el('#score'),bad=[]; if(e.scrollHeight>e.clientHeight+1)bad.push('scroll '+e.scrollHeight)
 if(s.firstElementChild.getBoundingClientRect().top+1<s.getBoundingClientRect().top)bad.push('over')
 for(const b of [el('footer'),el('#target'),...s.children,el('#play'),el('main')])if(b.offsetWidth&&b.scrollWidth>b.clientWidth+1)bad.push(b.id||b.className)
 return bad});if(issues.length)flags.push([width,mode,issues]);if(width<=375)await shot(mode+width)
 }}
assert.deepEqual(flags,[]);console.log('geometry',flags)
await p.setViewportSize({width:390,height:844});await click('lab');await click('reset');await p.selectOption('#lines','2');await wait(400);console.log('line',await p.locator('#choose').innerText());await click('lab');console.log('songs',(await p.locator('#songs option').allTextContents()).slice(0,6))
await p.selectOption('#songs',{index:1});await wait(520);console.log('song',await p.locator('#trial h1').innerText());await shot('song2')
await click('original');await p.getByText('Try Moves / Focus',{exact:true}).click();await p.waitForSelector('#trial[open]');await click('back');await p.waitForSelector('#songView:not([hidden])');console.log('exit OK',errors)
assert.deepEqual(errors,[])
}finally{await b.close()}})().catch(e=>{console.log(String(e).slice(0,460),e.stack.split('\n').slice(-3));process.exitCode=1})
