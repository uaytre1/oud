// Run with PWMOD pointing to the local Playwright installation.
// Synthetic data, private browser context and a blocked network. Nothing
// touches a real user's stored recordings.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PWMOD || 'playwright');
const root = path.resolve(__dirname,'../../..');

async function run(engine) {
  const browser = await pw[engine].launch({ headless: true });
  const timer = setTimeout(() => { console.error('Timed out during media store check'); browser.close(); }, 60000);
  try {
    const page = await browser.newPage({serviceWorkers:'block',offline:true});
    await page.route('**/*', r=>{
      const u=new URL(r.request().url());
      if(u.origin!=='https://recording.invalid')return r.abort();
      if(u.pathname==='/')return r.fulfill({body:'<!doctype html><title>Media test</title>',contentType:'text/html'});
      if(u.pathname==='/js/media.js')return r.fulfill({body:fs.readFileSync(path.join(root,'js/media.js')),contentType:'text/javascript'});
      return r.abort();
    });
    await page.goto('https://recording.invalid/');
    const results = await page.evaluate(async()=>{
      const {mediaStore:s}=await import('/js/media.js');
      const store=IDBObjectStore.prototype,oldPut=store.put,oldAdd=store.add;
      // Exercise the binary fallback even if the browser supports Files.
      store.put=function(row,...rest){
        if(row?.blob)throw new DOMException('Blob/File data unavailable','UnknownError');
        return oldPut.call(this,row,...rest);
      };
      const bytes=new Uint8Array(2630001);
      for(let i=0;i<bytes.length;i++)bytes[i]=i%251;
      const file=new File([bytes],'test.wav',{type:'audio/wav'});
      const saved=await s.put('test',file,file.name);
      let writes=0;
      store.add=function(row,...rest){
        if(row?.bytes&&++writes===2)throw new DOMException('No space','QuotaExceededError');
        return oldAdd.call(this,row,...rest);
      };
      const interrupted=await s.put('test',new Blob([bytes.slice(2)]),'bad.wav');
      store.add=oldAdd;
      store.put=function(){throw new DOMException('No space','QuotaExceededError')};
      const noSpace=await s.put('other',file,'bad.wav');
      store.put=oldPut;
      return {saved,interrupted,noSpace,writes};
    });
    assert.deepEqual(results,{saved:true,interrupted:false,noSpace:false,writes:2});
    await page.reload();
    const recovered=await page.evaluate(async()=>{
      const {mediaStore:s}=await import('/js/media.js');
      const old=await s.get('test'), bytes=new Uint8Array(await old.blob.arrayBuffer());
      const exact=bytes.length===2630001&&bytes.every((v,i)=>v===i%251);
      const next=await s.put('test',new Blob(['second'],{type:'audio/wav'}),'new.wav');
      const replaced=await (await s.get('test')).blob.text();
      await s.remove('test');
      const db=await new Promise((resolve,reject)=>{
        const q=indexedDB.open('oudcoach-media');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
      });
      const count=await new Promise((resolve,reject)=>{
        const q=db.transaction('files','readonly').objectStore('files').count();
        q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
      });
      db.close();
      return {exact,type:old.blob.type,name:old.name,next,replaced,count};
    });
    assert.deepEqual(recovered,{exact:true,type:'audio/wav',name:'test.wav',next:true,replaced:'second',count:0});
    console.log(engine,'media replacement, failure, reload and cleanup passed');
  } finally {clearTimeout(timer);await browser.close()}
}
run(process.argv[2]||'chromium').catch(e=>{console.error(e);process.exitCode=1;});
