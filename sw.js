/* Jo Pharma root SW. Push is event-driven; this does not schedule timers. */
'use strict';
const DB='jp-sw',ST='kv';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(ST))r.result.createObjectStore(ST)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction(ST,mode),s=t.objectStore(ST);let result;try{fn(s,v=>result=v)}catch(e){t.abort();reject(e)}t.oncomplete=()=>{d.close();resolve(result)};t.onerror=t.onabort=()=>{d.close();reject(t.error)}})}
const read=k=>tx('readonly',(s,out)=>{const q=s.get(k);q.onsuccess=()=>out(q.result)});
const write=(k,v)=>tx('readwrite',s=>s.put(v,k));
const cleanUid=x=>typeof x==='string'&&x.length<=128&&x.length>0?x:null;
const validSlot=x=>x&&Number.isFinite(x.at)&&typeof x.name==='string'&&x.name.length<=300&&(!x.dose||typeof x.dose==='string'&&x.dose.length<=300);
function dueSlots(slots,shown,now){return slots.filter(validSlot).filter(s=>s.at<=now+90e3&&now-s.at<=40*60e3&&!shown[s.at+'|'+s.name])}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await tx('readwrite',s=>['slots','shown','taken','lang'].forEach(k=>s.delete(k)));await self.clients.claim()})()));
self.addEventListener('message',e=>{const d=e.data||{},uid=cleanUid(d.uid);if(!uid)return;let origin;try{origin=new URL(e.source.url).origin}catch{return}if(origin!==self.location.origin)return;
 if(d.type==='account')e.waitUntil((async()=>{const previous=await read('account');await write('account',uid);if(previous&&previous!==uid){for(const n of await self.registration.getNotifications())n.close()}})());
 if(d.type==='slots')e.waitUntil((async()=>{if(await read('account')!==uid)return;const slots=Array.isArray(d.slots)?d.slots.filter(validSlot).slice(0,150):[];await write('schedule:'+uid,{slots,lang:d.lang==='en'?'en':'ar'})})());
 if(d.type==='get-taken')e.waitUntil((async()=>{if(await read('account')!==uid)return;const items=await read('taken:'+uid)||[];if(items.length)e.source.postMessage({type:'taken',uid,items})})());
 if(d.type==='ack-taken')e.waitUntil((async()=>{if(await read('account')!==uid||!Array.isArray(d.items))return;const keys=new Set(d.items.filter(validSlot).map(s=>s.at+'|'+s.name));await tx('readwrite',s=>{const q=s.get('taken:'+uid);q.onsuccess=()=>s.put((q.result||[]).filter(x=>!keys.has(x.at+'|'+x.name)),'taken:'+uid)})})());
});
self.addEventListener('push',e=>e.waitUntil((async()=>{const uid=await read('account');if(!uid)return;const schedule=await read('schedule:'+uid);if(!schedule)return;const now=Date.now(),shown=await read('shown:'+uid)||{},due=dueSlots(schedule.slots||[],shown,now);if(!due.length||await read('account')!==uid)return;const ar=schedule.lang!=='en';await self.registration.showNotification(ar?'حان موعد جرعتك':'Time for your dose',{body:ar?'افتح Jo Pharma لمراجعة المنبّهات.':'Open Jo Pharma to review reminders.',tag:'jp-dose',icon:'/icon-192.png',badge:'/favicon-48.png',dir:ar?'rtl':'ltr',lang:schedule.lang,actions:[{action:'taken',title:ar?'أخذتها':'Taken'},{action:'open',title:ar?'فتح المنبّهات':'Open'}],data:{url:'/#reminders',uid,due:due.map(s=>({at:s.at,name:s.name}))}});for(const s of due)shown[s.at+'|'+s.name]=now;for(const k of Object.keys(shown))if(now-shown[k]>864e5)delete shown[k];await write('shown:'+uid,shown)})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const d=e.notification.data||{},uid=await read('account');if(d.uid&&d.uid!==uid)return;if(e.action==='taken'&&uid&&d.uid===uid){const items=Array.isArray(d.due)?d.due.filter(validSlot):[];await tx('readwrite',s=>{const q=s.get('taken:'+uid);q.onsuccess=()=>{const m=new Map([...(q.result||[]),...items].map(x=>[x.at+'|'+x.name,x]));s.put([...m.values()].slice(-150),'taken:'+uid)}});for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({type:'taken',uid,items});return}const target=new URL('/#reminders',self.location.origin);for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true})){if(new URL(c.url).origin!==target.origin)continue;try{await c.navigate(target.href);await c.focus();return}catch{}}await self.clients.openWindow(target.href)})())});
// Only the immutable, integrity-pinned PUBLIC medicine catalogue is cached.
const PUBLIC_CATALOGUE={"schema":1,"file":"/data/medicines-38bcd38a46798d56.json","sha256":"38bcd38a46798d5660815b34925f0edbd3b1bf33d169e0135f3bfc8795e07a46","bytes":4236217,"legacyRecords":6353,"registryRows":7954,"expectedMergedRecords":11969};
const PUBLIC_CACHE='jp-public-catalogue-v1';
function isPublicCatalogue(request){const u=new URL(request.url);return request.method==='GET'&&u.origin===self.location.origin&&u.pathname===PUBLIC_CATALOGUE.file&&!u.search&&request.credentials==='omit'&&request.destination===''&&!request.headers.has('Authorization')&&!request.headers.has('Range')}
async function catalogueResponse(request){
 let cache;try{cache=await caches.open(PUBLIC_CACHE)}catch{}
 if(request.cache!=='reload'&&cache){const hit=await cache.match(request);if(hit)return hit}
 const response=await fetch(request);if(!response.ok||response.redirected||!cache)return response;
 try{const bytes=await response.clone().arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(bytes.byteLength===PUBLIC_CATALOGUE.bytes&&hash===PUBLIC_CATALOGUE.sha256)await cache.put(request,response.clone())}catch{}
 return response;
}
self.addEventListener('fetch',e=>{if(isPublicCatalogue(e.request))e.respondWith(catalogueResponse(e.request))});


const SHELL_CACHE="jp-unified-shell-notify87";
const RUNTIME_CACHE="jp-unified-runtime-notify87";
const SHELL_PATHS=new Set(["/index.html", "/jp-notifications.js", "/university-admin.js", "/phase1.css", "/phase2.css", "/phase3.css", "/phase4.css", "/phase5.css", "/unified.css", "/phase2-search.js", "/phase3-health.js", "/phase4-chat.js", "/azure-connect.js", "/phase5-academy.js", "/phase6-catalogue.js", "/unified-sync.js", "/unified-academy.js", "/manifest.webmanifest"]);
// Large public datasets are cached only after a user opens the relevant feature.
const RUNTIME_PATHS=new Set(["/data/academy/cases.json", "/data/clinical/monographs.json", "/data/catalogue-manifest.json", "/data/medicines-38bcd38a46798d56.json"]);
self.addEventListener('install',e=>e.waitUntil((async()=>{try{const c=await caches.open(SHELL_CACHE);await c.addAll([...SHELL_PATHS].map(p=>new Request(p,{credentials:'omit',cache:'reload'})))}catch{await caches.delete(SHELL_CACHE)}})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const keys=await caches.keys();for(const k of keys){if(k.startsWith('jp-unified-shell-')&&k!==SHELL_CACHE)await caches.delete(k);if(k.startsWith('jp-unified-runtime-')&&k!==RUNTIME_CACHE)await caches.delete(k)}})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('Authorization')||r.headers.has('Range'))return;const nav=r.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html'),runtime=RUNTIME_PATHS.has(u.pathname);if(!nav&&!SHELL_PATHS.has(u.pathname)&&!runtime)return;if(!nav&&u.search&&!(runtime&&/^\?v=[\w-]+$/.test(u.search))&&!(['?v=academy574','?v=news1','?v=news3','?v=admin86','?v=cases574','?v=notify87'].includes(u.search)&&['/jp-notifications.js','/phase5-academy.js','/unified-academy.js','/unified.css','/unified-sync.js','/university-admin.js','/azure-connect.js'].includes(u.pathname)))return;e.respondWith((async()=>{try{const response=await fetch(r);if(runtime&&response.ok){const cache=await caches.open(RUNTIME_CACHE);await cache.put(r,response.clone())}return response}catch(err){if(runtime){const cache=await caches.open(RUNTIME_CACHE);const hit=await cache.match(r)||await cache.match(u.pathname);if(hit)return hit}const cache=await caches.open(SHELL_CACHE);const result=await cache.match(nav?'/index.html':u.pathname);if(result)return result;throw err}})())});
