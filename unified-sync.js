/* Owner-scoped sync. No automatic guest uploads. No overwrite of other accounts. */
(()=>{'use strict';const root=window,fb=()=>root.jpConnectFB,u=()=>fb()?.auth?.currentUser,ar=()=>document.documentElement.lang!=='en',L=(a,b)=>ar()?a:b;let pulled=new Set(),lastUid=null;
const local=(k)=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch{return {}}};const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
function refs(){const f=fb(),user=u();return f?.Fs&&user?{F:f.Fs,db:f.db,uid:user.uid}:null}
function doc(x,...parts){return x.F.doc(x.db,'users',x.uid,...parts)}
function still(x){return u()?.uid===x.uid}
function merge(a={},b={}){const o={};for(const k of ['cards','flash','cases','sim']){const p=a[k]||{},q=b[k]||{};if(Object.keys(p).length||Object.keys(q).length){o[k]={...p};for(const id of Object.keys(q)){if(['__proto__','constructor','prototype'].includes(id))continue;const stamp=x=>Number(x?.last||x?.at||0);if(!o[k][id]||stamp(q[id])>=stamp(o[k][id]))o[k][id]=q[id]}}}o.updated=Math.max(Number(a.updated)||0,Number(b.updated)||0);return o}
async function pushPrefs(data){const x=refs();if(!x)return;try{await x.F.setDoc(doc(x,'settings','preferences'),{...data,updated:x.F.serverTimestamp()},{merge:true})}catch(e){console.warn('Preference sync unavailable',e.code||'')}}
async function pullPrefs(){const x=refs();if(!x)return;try{const s=await x.F.getDoc(doc(x,'settings','preferences'));if(still(x)&&s.exists())root.jpUnifiedPrefsApply?.(s.data(),x.uid)}catch{}}
async function pushAcademy(name,value){const x=refs();if(!x||!x.F.runTransaction)return;const d=doc(x,'academy',name);try{await x.F.runTransaction(x.db,async tx=>{if(!still(x))throw Error('account changed');const s=await tx.get(d);const merged=merge(s.exists()?s.data():{},value);tx.set(d,merged)})}catch(e){console.warn('Academy sync unavailable',e.code||'')}}
async function pullAcademy(name,key,draw){const x=refs();if(!x||!key.endsWith(':'+x.uid)||pulled.has(x.uid+':'+name))return;const k=x.uid+':'+name;pulled.add(k);try{const s=await x.F.getDoc(doc(x,'academy',name));if(!still(x))return;if(s.exists()){save(key,merge(s.data(),local(key)));draw?.()}else if(Object.keys(local(key)).length)await pushAcademy(name,local(key))}catch{pulled.delete(k)}}
let doseOwner='',doseStatus=null,doseBusy=false;
const native=()=>!!window.Capacitor?.isNativePlatform?.();
const deviceOn=()=>root.jpPushState?.()==='on';
async function readDose(){const x=refs();if(!x)return;try{const s=await x.F.getDoc(doc(x));if(still(x)){doseOwner=x.uid;doseStatus=s.exists()&&s.data().doseEnabled===true;refreshDose()}}catch{}}
async function enableDose(){
 if(native())throw Error('Use native reminders');
 const x=refs();if(!x||typeof root.jpEnablePush!=='function')throw Error('Sign in and enable push');
 if(!await root.jpEnablePush()||!still(x))throw Error('Device registration failed');
 await x.F.setDoc(doc(x),{doseEnabled:true,remScheduleDirty:true,remTz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Amman'},{merge:true});
 if(!still(x))throw Error('Account changed');
 doseOwner=x.uid;doseStatus=true;refreshDose();return true;
}
function refreshDose(){
 const b=document.querySelector('#jp-dose-cloud');if(!b)return;
 const who=u()?.uid||'',active=doseOwner===who&&doseStatus===true,registered=deviceOn();
 b.querySelector('span').textContent=native()?L('منبّهات التطبيق تستخدم جدولة الجهاز مباشرة.','Native reminders use the device scheduler.'):!who?L('سجّل دخولك لتفعيل تنبيهات الخلفية.','Sign in to enable background alerts.'):doseOwner!==who||doseStatus===null?L('حالة الجدولة غير مؤكدة.','Scheduling status not confirmed.'):active&&registered?L('الجدولة مسجلة للحساب والجهاز؛ وصول التنبيه يعتمد على خدمة Azure واتصال الجهاز.','Scheduling is registered for this account and device; delivery depends on Azure and connectivity.'):active?L('الجدولة مفعلة للحساب، لكن هذا الجهاز غير مسجل للإشعارات.','Account scheduling is on, but this device is not registered for push.'):L('تنبيهات الخلفية غير مفعلة.','Background scheduling is off.');
 const button=b.querySelector('button');button.hidden=native();button.disabled=native()||!who||doseBusy;button.textContent=active&&registered?L('إيقاف الجدولة السحابية','Disable cloud scheduling'):L('تفعيل تنبيهات الخلفية','Enable background alerts');
}
function doseUI(box){
 if(box.querySelector('#jp-dose-cloud')){refreshDose();return}
 const b=document.createElement('div');b.id='jp-dose-cloud';b.className='nbx';
 const span=document.createElement('span'),btn=document.createElement('button'),msg=document.createElement('small');btn.className='btn sm sec';btn.type='button';msg.setAttribute('role','status');b.append(span,btn,msg);(box.querySelector('#remNote')||box.firstElementChild).after(b);refreshDose();
 btn.onclick=async()=>{const x=refs();if(!x||doseBusy||native())return;doseBusy=true;refreshDose();try{
  const off=doseOwner===x.uid&&doseStatus===true&&deviceOn();
  if(off){await x.F.setDoc(doc(x),{doseEnabled:false,remScheduleDirty:true},{merge:true});if(still(x)){doseOwner=x.uid;doseStatus=false}}
  else await enableDose();
  if(still(x))msg.textContent=off?L('تم إيقاف الجدولة السحابية للحساب.','Cloud scheduling disabled for the account.'):L('تم تسجيل الجهاز وحفظ الجدولة. جرّب منبّهاً فعلياً للتأكد من خدمة Azure.','Device registered and schedule saved. Test an actual reminder to verify Azure.');
 }catch{msg.textContent=L('تعذّر تحديث الإعداد. تحقق من الاتصال والأذونات.','Could not update. Check connection and permissions.')}finally{doseBusy=false;refreshDose()}};
}
function auth(){const id=u()?.uid||'';if(id===lastUid)return;lastUid=id;pulled.clear();doseOwner='';doseStatus=null;refreshDose();if(id){pullPrefs();readDose()}}
new MutationObserver(refreshDose).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});root.addEventListener('jp-auth-state',auth);root.addEventListener('online',()=>{pulled.clear();auth();pullPrefs();readDose()});setTimeout(auth,1000);root.JPUnifiedSync={pushPrefs,pullPrefs,pushAcademy,pullAcademy,doseUI,enableDose,merge};})();
