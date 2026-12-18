/* Data-only FCM worker. Keep the root PWA worker separate. */
'use strict';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function binding(mode,value){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open('jp-fcm-owner',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv')};
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,t=db.transaction('kv',mode),s=t.objectStore('kv');let result;
   const q=mode==='readonly'?s.get('uid'):s.put(value,'uid');
   q.onsuccess=()=>{result=q.result};t.oncomplete=()=>{db.close();resolve(result)};t.onerror=t.onabort=()=>{db.close();reject(t.error)}
  };
 });
}
async function owner(){try{const v=await binding('readonly');return typeof v==='string'?{uid:v,lang:'ar'}:v||{uid:'',lang:'ar'}}catch{return {uid:'',lang:'ar'}}}
function clickUrl(d){
 if(d.kind==='news'&&JPNotificationFormat.ids.has(d.uni)&&JPNotificationFormat.id(d.newsId,100))return '/?jpNews='+encodeURIComponent(d.newsId)+'#academy-'+d.uni;
 if(d.kind==='dose')return '/#reminders';
 if(d.kind==='chat'&&JPNotificationFormat.id(d.chatId))return '/#chats/'+encodeURIComponent(d.chatId);
 if(d.kind==='test')return '/#home';
 return '';
}
self.addEventListener('notificationclick',e=>{
 const d=e.notification.data||{};
 if(!d.jpNotification&&!d.jpUniversityNews&&!d.jpDose&&!d.jpChat&&e.notification.tag!=='jp-test')return;
 e.stopImmediatePropagation();e.notification.close();
 e.waitUntil((async()=>{
  const a=await owner();if(!a.uid||d.uid!==a.uid)return;
  const path=clickUrl(d)||(d.jpUniversityNews&&JPNotificationFormat.ids.has(d.uni)?'/#academy-'+d.uni:d.jpDose?'/#reminders':'');
  if(!path)return;
  const target=new URL(path,self.location.origin);
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const c of windows){if(new URL(c.url).origin!==target.origin)continue;try{const w=await c.navigate(target.href);await (w||c).focus();return}catch{}}
  await self.clients.openWindow(target.href);
 })());
});
async function show(d,onlyIfHidden=false){
 const a=await owner(),n=JPNotificationFormat.format(d,a.uid,a.lang);
 if(!n)return;
 if(onlyIfHidden){const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(list.some(c=>c.visibilityState==='visible'&&new URL(c.url).origin===self.location.origin))return}
 if((await owner()).uid!==a.uid)return;
 const same=await self.registration.getNotifications({tag:n.tag});
 if(same.some(x=>x.data?.uid===a.uid&&x.title===n.title))return;
 await self.registration.showNotification(n.title,n.options);
}
self.addEventListener('message',e=>{
 const d=e.data||{};try{if(new URL(e.source.url).origin!==self.location.origin)return}catch{return}
 if(d.type==='jp-fcm-bind'&&typeof d.uid==='string'&&d.uid.length<=128){
  e.waitUntil((async()=>{try{const a=await owner();await binding('readwrite',{uid:d.uid,lang:d.lang==='en'?'en':'ar'});if(a.uid!==d.uid||!d.uid)for(const n of await self.registration.getNotifications())n.close();e.ports?.[0]?.postMessage({ok:true})}catch{e.ports?.[0]?.postMessage({ok:false})}})());return;
 }
 if(d.type==='jp-fcm-display')e.waitUntil(show(d.payload,true));
});
importScripts('/jp-notifications.js?v=notify87','https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:'AIzaSyATuGEENoUzVnxKzL32qfEki4W4kcndDDw',authDomain:'jopjarma1.firebaseapp.com',projectId:'jopjarma1',storageBucket:'jopjarma1.firebasestorage.app',messagingSenderId:'28745160540',appId:'1:28745160540:web:c0afce9464f26fc8019399',measurementId:'G-Q83X52PF8F'});
firebase.messaging().onBackgroundMessage(async payload=>{if(!payload.notification)await show(payload.data||{})});
