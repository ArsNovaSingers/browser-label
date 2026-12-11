const fs=require('fs'), {JSDOM}=require('jsdom'), vm=require('vm');
const D=require('path').join(__dirname,'..')+'/';
function mockChrome(store){
  const listeners=[]; const action={};
  return { listeners, action, api:{
    runtime:{getManifest:()=>JSON.parse(fs.readFileSync(D+'manifest.json')), onInstalled:{addListener:f=>listeners.push(['inst',f])}, onStartup:{addListener:f=>listeners.push(['start',f])}},
    storage:{local:{
      get:async k=>{const ks=Array.isArray(k)?k:[k];const o={};ks.forEach(x=>{if(x in store)o[x]=store[x]});return o;},
      set:async o=>{const ch={};for(const k in o){ch[k]={oldValue:store[k],newValue:o[k]};store[k]=o[k];} listeners.filter(l=>l[0]==='chg').forEach(l=>l[1](ch,'local'));}},
      onChanged:{addListener:f=>listeners.push(['chg',f])}},
    action:{setBadgeText:async o=>action.text=o.text,setBadgeBackgroundColor:async o=>action.bg=o.color,setBadgeTextColor:async()=>{},setTitle:async o=>action.title=o.title}
  }};
}
const tick=()=>new Promise(r=>setTimeout(r,20));
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{
  // 1. content script with a label set
  const store={label:'Work laptop, Choir Board'}; const m=mockChrome(store);
  const dom=new JSDOM('<!doctype html><html><head></head><body>hi</body></html>',{runScripts:'outside-only'});
  dom.window.chrome=m.api; dom.window.eval(fs.readFileSync(D+'content.js','utf8')); await tick();
  const doc=dom.window.document;
  ok(doc.documentElement.dataset.browserLabel==='Work laptop, Choir Board','attribute set: '+doc.documentElement.dataset.browserLabel);
  ok(doc.querySelector('meta[name="browser-label"]')?.content==='Work laptop, Choir Board','meta tag set');
  ok(doc.documentElement.getAttribute('data-browser-label-ext')==='1.0.0','installed marker set');
  // what an agent's javascript tool would run
  ok(dom.window.eval("document.documentElement.dataset.browserLabel")==='Work laptop, Choir Board','page-script read works');
  // 2. page framework wipes attribute -> restored
  doc.documentElement.removeAttribute('data-browser-label'); await tick();
  ok(doc.documentElement.dataset.browserLabel==='Work laptop, Choir Board','attribute restored after page removed it');
  // 3. relabel live
  await m.api.storage.local.set({label:'Home PC, Shop'}); await tick();
  ok(doc.documentElement.dataset.browserLabel==='Home PC, Shop','live relabel attribute');
  ok(doc.querySelector('meta[name="browser-label"]').content==='Home PC, Shop','live relabel meta');
  // 4. cleared label
  await m.api.storage.local.set({label:''}); await tick();
  ok(!doc.documentElement.hasAttribute('data-browser-label') && doc.documentElement.hasAttribute('data-browser-label-ext'),'cleared: label gone, installed marker stays');
  ok(!doc.querySelector('meta[name="browser-label"]'),'cleared: meta removed');
  // 5. no label at install
  const m2=mockChrome({}); const dom2=new JSDOM('<!doctype html><html><head></head><body></body></html>',{runScripts:'outside-only'});
  dom2.window.chrome=m2.api; dom2.window.eval(fs.readFileSync(D+'content.js','utf8')); await tick();
  ok(dom2.window.document.documentElement.getAttribute('data-browser-label-ext')==='1.0.0' && !dom2.window.document.documentElement.hasAttribute('data-browser-label'),'unset label: only installed marker');
  // 6. badge logic + background
  const ctx={}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(D+'shared.js','utf8'),ctx);
  const b=s=>vm.runInContext('blBadgeFor('+JSON.stringify(s)+')',ctx);
  ok(b({label:'Work laptop, Choir Board'})==='CB','badge CB: '+b({label:'Work laptop, Choir Board'}));
  ok(b({label:'Home PC, Shop'})==='SHOP','badge SHOP: '+b({label:'Home PC, Shop'}));
  ok(b({label:'Home PC, Personal',badge:'me'})==='me','badge override');
  ok(b({})==='?','badge unset ?');
  const m3=mockChrome({label:'Work laptop, Choir Board',color:'#ff0000'});
  const bctx={chrome:m3.api, importScripts:()=>vm.runInContext(fs.readFileSync(D+'shared.js','utf8'),bctx)}; vm.createContext(bctx);
  vm.runInContext(fs.readFileSync(D+'background.js','utf8'),bctx);
  await m3.listeners.find(l=>l[0]==='inst')[1](); 
  ok(m3.action.text==='CB' && m3.action.bg==='#ff0000' && m3.action.title==='Browser Label: Work laptop, Choir Board','background badge/title: '+JSON.stringify(m3.action));
  console.log(fails?`${fails} FAILED`:'ALL PASS');
})();
