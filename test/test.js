const fs=require('fs'), {JSDOM}=require('jsdom'), vm=require('vm');
const D=require('path').join(__dirname,'..')+'/';
function mockChrome(store,opts={}){
  const listeners=[]; const action={}; let scripts=[]; const perm={origins:(opts.origins||[]).slice(),requests:[],deny:false,tabUrl:opts.tabUrl,on:{add:[],rem:[]},fire(k){(k==='add'?this.on.add:this.on.rem).forEach(f=>f({origins:this.origins}))}};
  return { listeners, action, perm, scripts:()=>scripts, api:{
    runtime:{getManifest:()=>JSON.parse(fs.readFileSync(D+'manifest.json')), onInstalled:{addListener:f=>listeners.push(['inst',f])}, onStartup:{addListener:f=>listeners.push(['start',f])}},
    storage:{local:{
      get:async k=>{const ks=Array.isArray(k)?k:[k];const o={};ks.forEach(x=>{if(x in store)o[x]=store[x]});return o;},
      set:async o=>{const ch={};for(const k in o){ch[k]={oldValue:store[k],newValue:o[k]};store[k]=o[k];} listeners.filter(l=>l[0]==='chg').forEach(l=>l[1](ch,'local'));}},
      onChanged:{addListener:f=>listeners.push(['chg',f])}},
    permissions:{getAll:async()=>({permissions:['storage','scripting','activeTab'],origins:perm.origins.slice()}),request:async r=>{perm.requests.push(r);if(perm.deny)return false;r.origins.forEach(o=>{if(!perm.origins.includes(o))perm.origins.push(o)});perm.fire('add');return true},remove:async r=>{perm.origins=perm.origins.filter(o=>!r.origins.includes(o));perm.fire('rem');return true},onAdded:{addListener:f=>perm.on.add.push(f)},onRemoved:{addListener:f=>perm.on.rem.push(f)}},
    scripting:{getRegisteredContentScripts:async()=>scripts.slice(),registerContentScripts:async s=>{s.forEach(x=>{if(scripts.some(y=>y.id===x.id))throw new Error('duplicate id');scripts.push(JSON.parse(JSON.stringify(x)))})},updateContentScripts:async s=>{s.forEach(x=>{const i=scripts.findIndex(y=>y.id===x.id);if(i<0)throw new Error('no such script');scripts[i]=JSON.parse(JSON.stringify(x))})},unregisterContentScripts:async o=>{scripts=scripts.filter(y=>!o.ids.includes(y.id))}},
    tabs:{query:async()=>[{url:perm.tabUrl}]},
    action:{setBadgeText:async o=>action.text=o.text,setBadgeBackgroundColor:async o=>action.bg=o.color,setBadgeTextColor:async()=>{},setTitle:async o=>action.title=o.title}
  }};
}
const VERSION=JSON.parse(fs.readFileSync(D+'manifest.json')).version;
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
  ok(doc.documentElement.getAttribute('data-browser-label-ext')===VERSION,'installed marker set');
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
  ok(dom2.window.document.documentElement.getAttribute('data-browser-label-ext')===VERSION && !dom2.window.document.documentElement.hasAttribute('data-browser-label'),'unset label: only installed marker');
  // 6. badge logic + background
  const ctx={URL}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(D+'shared.js','utf8'),ctx);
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

  // 7. manifest: no site access at install
  const mf=JSON.parse(fs.readFileSync(D+'manifest.json'));
  ok(mf.version==='1.1.0','manifest version is 1.1.0: '+mf.version);
  ok(!('content_scripts' in mf),'manifest has no static content_scripts');
  ok(!('host_permissions' in mf),'manifest has no host_permissions');
  ok(JSON.stringify(mf.permissions)===JSON.stringify(['storage','scripting','activeTab']),'permissions are storage, scripting, activeTab');
  ok(JSON.stringify(mf.optional_host_permissions)===JSON.stringify(['http://*/*','https://*/*']),'optional_host_permissions are http(s) wildcards');
  // 8. site picker helpers
  const o=u=>vm.runInContext('blOriginFor('+JSON.stringify(u)+')',ctx);
  ok(o('https://www.example.com/a/b?x=1#y')==='https://www.example.com/*','origin from https url');
  ok(o('http://example.com:8080/')==='http://example.com/*','origin drops port');
  ok(o('chrome://extensions')===null && o('file:///c:/a.html')===null && o('about:blank')===null && o('')===null && o(undefined)===null,'non-http(s) urls give null');
  const mt=x=>JSON.stringify(vm.runInContext('blMatchesFor('+JSON.stringify(x)+')',ctx));
  ok(mt([])==='[]','no origins -> no matches');
  ok(mt(['https://b.com/*','https://a.com/*'])==='["https://a.com/*","https://b.com/*"]','site origins sorted');
  ok(mt(['https://a.com/*','http://*/*','https://*/*'])==='["http://*/*","https://*/*"]','all sites collapses to the two wildcards');
  ok(mt(['*://*/*'])==='["http://*/*","https://*/*"]' && mt(['<all_urls>'])==='["http://*/*","https://*/*"]','alternate all-sites forms recognised');
  ok(mt(['https://*/*'])==='["https://*/*"]','https-only wildcard is not "all sites"');
  ok(vm.runInContext('blIsAllSites(["http://*/*"])',ctx)===false,'http-only wildcard is not all sites');
  ok(JSON.stringify(vm.runInContext('blSiteList(["https://a.com/*"])',ctx))==='["https://a.com/*"]' && vm.runInContext('blSiteList(["http://*/*","https://*/*"]).length',ctx)===0,'site list empty when all sites on');
  // 9. background registration
  async function boot(store,opts){const m=mockChrome(store,opts);const c={chrome:m.api,console,importScripts:()=>vm.runInContext(fs.readFileSync(D+'shared.js','utf8'),c)};vm.createContext(c);vm.runInContext(fs.readFileSync(D+'background.js','utf8'),c);return m;}
  const fire=(m,k)=>m.listeners.find(l=>l[0]===k)[1]();
  let b1=await boot({}); await fire(b1,'inst'); await tick();
  ok(b1.scripts().length===0,'fresh install registers nothing (no site access)');
  b1.perm.origins.push('https://example.com/*'); b1.perm.fire('add'); await tick();
  let sc=b1.scripts()[0];
  ok(b1.scripts().length===1 && sc.id==='browser-label' && JSON.stringify(sc.matches)==='["https://example.com/*"]','permission added -> script registered for that site only');
  ok(sc.runAt==='document_start' && sc.allFrames===false && sc.persistAcrossSessions===true && JSON.stringify(sc.js)==='["content.js"]','script: document_start, top frame, persistent, content.js');
  b1.perm.origins.push('https://other.org/*'); b1.perm.fire('add'); await tick();
  ok(b1.scripts().length===1 && JSON.stringify(b1.scripts()[0].matches)==='["https://example.com/*","https://other.org/*"]','second site updates the same script (no duplicate)');
  b1.perm.origins=['https://other.org/*']; b1.perm.fire('rem'); await tick();
  ok(JSON.stringify(b1.scripts()[0].matches)==='["https://other.org/*"]','site removed -> script matches shrink');
  b1.perm.origins=[]; b1.perm.fire('rem'); await tick();
  ok(b1.scripts().length===0,'last site removed -> script unregistered');
  b1.perm.origins=['http://*/*','https://*/*']; b1.perm.fire('add'); await tick();
  ok(JSON.stringify(b1.scripts()[0].matches)==='["http://*/*","https://*/*"]','all sites -> wildcard matches');
  // rapid changes do not race
  const b2=await boot({}); b2.perm.origins=['https://a.com/*']; b2.perm.fire('add'); b2.perm.origins=['https://a.com/*','https://b.com/*']; b2.perm.fire('add'); await tick(); await tick();
  ok(b2.scripts().length===1 && b2.scripts()[0].matches.length===2,'two quick permission changes end in one correct script');
  // startup / update re-registers from existing grants
  const b3=await boot({label:'x'},{origins:['https://kept.com/*']}); await fire(b3,'start'); await tick();
  ok(JSON.stringify(b3.scripts().map(s=>s.matches))==='[["https://kept.com/*"]]','startup registers script for already-granted sites');
  const b4=await boot({label:'Work laptop, Choir Board'},{origins:[]}); await fire(b4,'inst'); await tick();
  ok(b4.scripts().length===0 && b4.action.text==='CB','update with no granted sites: nothing registered, label kept, badge set');
  // 10. popup
  async function popup(origins,tabUrl){
    const m=mockChrome({label:'Work laptop, Choir Board'},{origins,tabUrl});
    const html=fs.readFileSync(D+'popup.html','utf8').replace(/<script[^>]*><\/script>/g,'');
    const d=new JSDOM(html,{runScripts:'outside-only'}); d.window.chrome=m.api;
    d.window.eval(fs.readFileSync(D+'shared.js','utf8')+';'+fs.readFileSync(D+'popup.js','utf8')); await tick();
    return {m,d,doc:d.window.document};
  }
  let p=await popup([],'https://www.example.com/page'); 
  ok(!p.doc.getElementById('addSite').disabled && /example\.com/.test(p.doc.getElementById('addSite').textContent),'popup: add button names the current site');
  ok(p.doc.getElementById('siteList').children.length===0 && !p.doc.getElementById('allSites').checked,'popup: default is no sites, All sites off');
  p.doc.getElementById('addSite').click(); await tick();
  ok(JSON.stringify(p.m.perm.requests)==='[{"origins":["https://www.example.com/*"]}]','popup: click requests exactly this origin');
  ok(p.doc.getElementById('siteList').children.length===1 && p.doc.getElementById('addSite').disabled,'popup: site listed, add button disabled afterwards');
  p.doc.querySelector('#siteList button').click(); await tick();
  ok(p.m.perm.origins.length===0 && p.doc.getElementById('siteList').children.length===0,'popup: Remove drops the permission and the row');
  p.m.perm.deny=true; p.doc.getElementById('addSite').click(); await tick();
  ok(p.doc.getElementById('siteList').children.length===0,'popup: if Chrome denies, no site is listed');
  p=await popup([],'chrome://extensions');
  ok(p.doc.getElementById('addSite').disabled,'popup: add disabled on a non-web page');
  p=await popup([],'https://a.com/');
  const sw=p.doc.getElementById('allSites'); sw.checked=true; sw.dispatchEvent(new p.d.window.Event('change')); await tick();
  ok(JSON.stringify(p.m.perm.requests)==='[{"origins":["http://*/*","https://*/*"]}]' && sw.checked,'popup: All sites requests both wildcards');
  ok(p.doc.getElementById('addSite').disabled,'popup: add disabled while All sites is on');
  sw.checked=false; sw.dispatchEvent(new p.d.window.Event('change')); await tick();
  ok(p.m.perm.origins.length===0 && !sw.checked,'popup: turning All sites off removes the wildcards');
  p=await popup(['https://a.com/*'],'https://a.com/x');
  ok(/already added/.test(p.doc.getElementById('addSite').textContent),'popup: current site already added is shown as such');
  console.log(fails?`${fails} FAILED`:'ALL PASS');
})();
