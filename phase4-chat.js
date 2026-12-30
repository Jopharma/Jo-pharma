/* Phase 4: conversation lifecycle, receipts, reply references and private prescriptions. */
(function(root){'use strict';
const maxFile=8*1024*1024, maxEncoded=4*1024*1024;
const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,300}$/.test(x);
const sideOf=(m,c)=>m.sender===c.customerId?'customer':'pharmacy';
function status(m,pending){return pending?'sending':m.readAt?'read':m.deliveredAt?'delivered':'sent'}
function isVisible(el,box){const a=el.getBoundingClientRect(),b=box.getBoundingClientRect();return a.bottom>b.top+2&&a.top<b.bottom-2&&a.right>b.left&&a.left<b.right}
function activeTyping(t,now=Date.now()){const at=t.at?.toMillis?.()||0;return t.active===true&&at>now-8000&&at<=now+3000}
// Snapshots arrive newest first. Only explicit replies resolve an individual question.
function questions(docs,c){
 const answers=new Set(),out=[];
 for(const x of docs){
  const m=x.data();
  if(m.deleted||x.metadata?.hasPendingWrites)continue;
  if(m.sender!==c.customerId){if(m.replyTo)answers.add(m.replyTo);continue}
  if(/[?؟]/.test(m.text||'')||/^(?:هل |متوفر |مرحبا، هل |do you have |is .+ available)/i.test((m.text||'').trim()))
    out.push({id:x.id,answered:answers.has(x.id)})
 }
 return out
}
const api={questions,validId,status,sideOf,activeTyping};if(typeof module!=='undefined'&&module.exports){module.exports=api;return}root.JP4=api;
const L=(ar,en)=>document.documentElement.lang==='en'?en:ar;
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const button=(txt,cls,fn)=>{const b=make('button',cls,txt);b.type='button';b.onclick=fn;return b};
const labelStatus=k=>({sending:L('جارٍ الإرسال','Sending'),sent:L('تم الإرسال','Sent'),delivered:L('تم الوصول','Delivered'),read:L('تمت القراءة','Read'),failed:L('فشل الإرسال','Failed')})[k];
async function call(fb,name,data){return root.JPAzure.call(fb,name,data)}
async function prepare(file){if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>maxFile||file.size===0)throw Error(L('اختر صورة JPEG أو PNG أو WebP بحجم حتى 8 MB.','Choose a JPEG, PNG or WebP up to 8 MB.'));
 const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();if(!im.width||!im.height||im.width*im.height>32000000)throw Error('Image dimensions');const scale=Math.min(1,2400/Math.max(im.width,im.height));const canvas=make('canvas');canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);let blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.92));if(!blob||blob.size>maxEncoded)throw Error(L('الصورة كبيرة؛ اختر صورة أوضح وأصغر.','Image too large; choose a smaller clear image.'));return blob}finally{URL.revokeObjectURL(url)}}
async function upload(fb,data,progress){return root.JPAzure.upload(fb,data,progress)}
function base64(blob){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(blob)})}
function from64(x){const b=atob(x),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:'image/jpeg'})}
api.mount=function(o){const {fb,u,c,id,ph,form,ta,box,main,ref,fmtT,toD,dayKey,dayLbl,grow,err}=o,{Fs:f,db:d}=fb;
 let live=true,latest=[],reply=null,attachment=null,previewURL='',preparing=false,busy=false,job=null,typingTimer=0,typingWrite=0,lastTyping=0,typingActive=false,typings=[],paintTimer=0,receiptTimer=0;const seen=new Map(),inFlight=new Set(),objectURLs=new Map(),pendingImages=new Map();
 const alive=()=>live&&fb.auth.currentUser?.uid===u.uid&&box.isConnected&&o.current();
 const side=ph?'pharmacy':'customer',other=m=>sideOf(m,c)!==side;
 const typingRef=f.doc(d,'connectChats',id,'typing',u.uid);
 const info=make('p','jp4-typing');info.setAttribute('role','status');main.querySelector('.jc2-ch').after(info);
 const composer=make('div','jp4-composer');form.before(composer);const replyBox=make('div','jp4-reply');replyBox.hidden=true;composer.append(replyBox);
 const attachBox=make('div','jp4-attach-preview');attachBox.hidden=true;composer.append(attachBox);
 const feedback=make('div','jp4-feedback');feedback.setAttribute('role','status');composer.append(feedback);
 const attach=button(L('إرفاق وصفة','Attach prescription'),'jp4-attach',()=>pick.click());form.prepend(attach);const pick=make('input');pick.type='file';pick.accept='image/jpeg,image/png,image/webp';pick.hidden=true;composer.append(pick);const camera=button(L('تصوير وصفة','Take photo'),'jp4-camera',()=>{pick.setAttribute('capture','environment');pick.click()});attachBox.after(camera);attach.onclick=()=>{pick.removeAttribute('capture');pick.click()};
 const send=form.querySelector('[type=submit]');ta.required=false;
 function say(t){feedback.textContent=t||''}function clearAttachment(){attachment=null;if(previewURL)URL.revokeObjectURL(previewURL);previewURL='';attachBox.replaceChildren();attachBox.hidden=true;pick.value=''}
 function clearReply(){reply=null;replyBox.hidden=true;replyBox.replaceChildren()}
 function controls(){send.disabled=busy||preparing;attach.disabled=busy||preparing||!!job?.failed;camera.disabled=attach.disabled;ta.readOnly=busy||!!job?.failed;}
 pick.onchange=async()=>{if(!alive()||busy||!pick.files[0])return;preparing=true;controls();say(L('جارٍ تجهيز الصورة…','Preparing image…'));try{const blob=await prepare(pick.files[0]);if(!alive())return;clearAttachment();attachment=blob;previewURL=URL.createObjectURL(blob);const img=make('img');img.src=previewURL;img.alt=L('معاينة الوصفة','Prescription preview');attachBox.append(img,make('p','',L('تأكد من وضوح الوصفة. ستُرسل للصيدلية وأعضاء الفريق المخولين فقط.','Check readability. Shared only with the authorized conversation participants.')),button(L('إزالة','Remove'),'jp4-small',()=>{if(!busy&&!job?.failed)clearAttachment()}));attachBox.hidden=false;say('')}catch(e){if(alive())say(e.message||L('تعذر تجهيز الصورة','Could not prepare image'))}finally{preparing=false;if(alive())controls()}};
 function setTyping(active){if(!alive()&&active)return;typingActive=active;lastTyping=Date.now();f.setDoc(typingRef,{side:ph?c.pharmacyId:c.customerId,active,at:f.serverTimestamp()}).catch(()=>{})}
 function stopTyping(){clearTimeout(typingTimer);clearTimeout(typingWrite);if(typingActive)setTyping(false)}
 ta.addEventListener('input',onInput);function onInput(){grow();if(!ta.value.trim()){stopTyping();return}clearTimeout(typingTimer);if(!typingActive||Date.now()-lastTyping>=4000){clearTimeout(typingWrite);typingWrite=setTimeout(()=>setTyping(true),250)}typingTimer=setTimeout(stopTyping,2200)}
 function drawTyping(){if(!alive())return;info.textContent=typings.some(t=>t.side!==(ph?c.pharmacyId:c.customerId)&&activeTyping(t))?L('يكتب الآن…','Typing…'):''}
 const offTyping=f.onSnapshot(f.query(f.collection(d,'connectChats',id,'typing'),f.limit(100)),s=>{typings=s.docs.map(x=>x.data());drawTyping()},()=>{typings=[];drawTyping()});paintTimer=setInterval(drawTyping,1000);
 function summary(m){if(m?.deleted)return L('رسالة محذوفة','Deleted message');return m?.kind==='image'?L('صورة وصفة طبية','Prescription image'):String(m?.text||'').slice(0,120)}
 function showReply(mid){if(busy)return;const m=seen.get(mid);if(!m)return;reply=mid;replyBox.replaceChildren(make('span','',L('رد على: ','Reply to: ')+summary(m)),button(L('إلغاء','Cancel'),'jp4-small',clearReply));replyBox.hidden=false;ta.focus()}
 async function reveal(mid,host){if(!alive())return;const existing=objectURLs.get(mid);if(existing){const image=make('img','jp4-image');image.src=existing;image.alt=L('صورة الوصفة','Prescription image');host.replaceChildren(image);return}if(pendingImages.has(mid))return;pendingImages.set(mid,true);host.textContent=L('جارٍ فتح الصورة…','Opening image…');try{const x=await call(fb,'jpReadPrescription',{chatId:id,messageId:mid});if(!alive())return;const url=URL.createObjectURL(from64(x.jpeg));objectURLs.set(mid,url);for(const el of new Set([host,...box.querySelectorAll('[data-jp4-image]')]))if(el.dataset.jp4Image===mid){const image=make('img','jp4-image');image.src=url;image.alt=L('صورة الوصفة','Prescription image');el.replaceChildren(image)}}catch(e){if(alive()){host.replaceChildren(button(L('تعذر فتح الصورة — حاول مجدداً','Could not open image — retry'),'jp4-small',()=>reveal(mid,host)))}}finally{pendingImages.delete(mid)}}
 async function openOriginal(mid){try{const snap=await f.getDoc(f.doc(ref,mid));if(!alive())return;if(!snap.exists()){say(L('الرسالة الأصلية غير متاحة.','Original message unavailable.'));return}const m=snap.data();const dialog=make('dialog','jp4-original');dialog.append(make('h3','',L('الرسالة الأصلية','Original message')),make('p','',m.text||summary(m)));if(!m.deleted&&m.kind==='image'){const host=make('div','jp4-image-host');host.dataset.jp4Image=mid;host.append(button(L('فتح صورة الوصفة','Open prescription image'),'jp4-small',()=>reveal(mid,host)));dialog.append(host)}dialog.append(button(L('إغلاق','Close'),'jp4-small',()=>dialog.close()));dialog.onclose=()=>dialog.remove();main.append(dialog);dialog.showModal()}catch{if(alive())say(L('تعذر فتح الرسالة الأصلية.','Could not open original message.'))}}
 const quick=main.querySelector('.jc2-quick');
 function askPack(){
  if(!alive()||busy||ta.readOnly)return;
  const modal=make('dialog','q27-picker'),title=make('h3','',L('اختَر عبوة للسؤال عنها','Choose a pack to ask about')),q=make('input'),list=make('div','q27-list');
  q.type='search';q.dir='auto';q.placeholder=L('الاسم التجاري أو المادة الفعالة','Brand or ingredient');q.setAttribute('aria-label',q.placeholder);
  const close=button(L('إغلاق','Close'),'jp1-action',()=>modal.close());
  modal.append(title,q,list,close);main.append(modal);modal.onclose=()=>modal.remove();modal.showModal();q.focus();
  q.oninput=()=>{
   list.replaceChildren();const term=q.value.trim();if(term.length<2)return;
   const rows=window.tyData.lookup(term);
   if(!rows?.length)list.append(make('p','',rows?L('جرّب اسماً آخر','Try another name'):L('الكتالوج قيد التحميل','Catalogue loading')));
   for(const m of rows||[]){
    const label=[m.name,m.strength,m.pack].filter(Boolean).join(' · ');
    const b=button(label,'q27-pack',()=>{
     const draft=L('مرحبا، هل يتوفر لديكم ','Hello, do you have ')+label+L('؟','?');
     if(ta.value.trim()&&!confirm(L('استبدال المسودة الحالية بالسؤال الجديد؟','Replace current draft?')))return;
     clearReply();ta.value=draft;modal.close();grow();ta.focus()
    });b.dir='auto';list.append(b)
   }
  }
 }
 if(!ph)quick.append(button(L('＋ اسأل عن عبوة','＋ Ask about a pack'),'q27-add',askPack));
 function fastAnswer(id,t){
  if(busy||ta.readOnly)return;
  if(ta.value.trim()&&ta.value!==t&&!confirm(L('استبدال النص الحالي بهذا الرد؟','Replace current draft?')))return;
  showReply(id);ta.value=t;grow();ta.focus()
 }
 function draw(){if(!alive())return;const near=box.scrollHeight-box.scrollTop-box.clientHeight<120;const oldTop=box.scrollTop;let day='';const tracked=new Map(questions(latest,c).map(x=>[x.id,x.answered]));box.replaceChildren();
 if(ph){
   quick.replaceChildren();
   const pending=[...tracked].filter(([,done])=>!done);
   if(pending.length)quick.append(button(L('عرض أقدم سؤال معلّق','Oldest pending question')+' · '+pending.length,'q27-jump',()=>{
     const target=Array.from(box.querySelectorAll('[data-mid]')).find(e=>e.dataset.mid===pending.at(-1)[0]);target?.scrollIntoView({block:'center'});target?.focus({preventScroll:true})
   }))
 }if(!latest.length&&!job){box.append(make('p','jc2-start',ph?L('ردّ على سؤال الزبون','Reply to the customer'):L('اكتب اسم الدواء الذي تحتاجه.','Write the medicine you need.')))}
 for(const x of latest.slice().reverse()){const m=x.data(),dt=toD(m.at),k=dayKey(dt);if(k&&k!==day){day=k;const row=make('div','jc2-day');row.append(make('span','',dayLbl(dt)));box.append(row)}const el=make('div','jc2-msg'+(!other(m)?' mine':''));el.dataset.mid=x.id;
 if(tracked.has(x.id)){
   el.tabIndex=-1;
   const done=tracked.get(x.id);
   el.append(make('span','q27-state'+(done?' done':''),done?L('تم الرد','Replied'):L('بانتظار رد','Awaiting reply')));
   if(ph&&!done){
    const choices=make('div','q27-choices');
    for(const t of [L('متوفر حالياً','Available now'),L('غير متوفر حالياً','Currently unavailable'),L('ممكن توضح التركيز وحجم العبوة؟','Could you specify strength and pack size?')])
      choices.append(button(t,'jp4-small',()=>fastAnswer(x.id,t)));
    el.append(choices)
   }
 }
 if(m.replyTo){const target=seen.get(m.replyTo);const q=button(target?summary(target):L('الرسالة الأصلية غير ظاهرة','Original message not visible'),'jp4-quote',()=>{const orig=Array.from(box.querySelectorAll('[data-mid]')).find(n=>n.dataset.mid===m.replyTo);if(orig){orig.scrollIntoView({block:'center'});orig.classList.add('jp4-highlight');setTimeout(()=>orig.classList.remove('jp4-highlight'),1200)}else openOriginal(m.replyTo)});el.append(q)}
 if(!m.deleted&&m.kind==='image'){const host=make('div','jp4-image-host');host.dataset.jp4Image=x.id;const url=objectURLs.get(x.id);if(url){const img=make('img','jp4-image');img.src=url;img.alt=L('صورة الوصفة','Prescription image');host.append(img)}else host.append(button(L('فتح صورة الوصفة','Open prescription image'),'jp4-small',()=>reveal(x.id,host)));el.append(host)}
 if(m.deleted){const url=objectURLs.get(x.id);if(url){URL.revokeObjectURL(url);objectURLs.delete(x.id)}el.append(make('em','',L('تم حذف الرسالة','Message deleted')))}else if(m.text){const text=make('span','',m.text);text.dir='auto';el.append(text)}const foot=make('small','jp4-meta');foot.append(make('span','',dt?fmtT(dt):'…'));if(m.sender===u.uid)foot.append(make('span','jp4-status',labelStatus(status(m,x.metadata?.hasPendingWrites))));if(!m.deleted){foot.append(button(L('رد','Reply'),'jp4-small',()=>showReply(x.id)));if(m.sender===u.uid&&!x.metadata?.hasPendingWrites)foot.append(button(L('حذف','Delete'),'jp4-small',async()=>{if(!alive()||!confirm(L('حذف هذه الرسالة للطرفين؟','Delete this message for both participants?')))return;try{await call(fb,'jpDeleteMessage',{chatId:id,messageId:x.id})}catch{if(alive())say(L('تعذر حذف الرسالة','Could not delete message'))}}));}el.append(foot);const choices=el.querySelector('.q27-choices');if(choices)el.append(choices);box.append(el)}
 if(job&&!latest.some(x=>x.id===job.mid)){const e=make('div','jc2-msg mine');e.append(make('span','',job.text||L('صورة وصفة طبية','Prescription image')),make('small','',labelStatus(job.failed?'failed':'sending')));box.append(e)}if(near||!box.dataset.init){box.scrollTop=box.scrollHeight;box.dataset.init=1}else box.scrollTop=oldTop;queueReceipts()}
 function queueReceipts(){clearTimeout(receiptTimer);receiptTimer=setTimeout(receipts,100)}
 function receipts(){if(!alive())return;const visible=document.visibilityState==='visible'&&document.hasFocus();for(const x of latest){const m=x.data();if(!other(m)||x.metadata?.hasPendingWrites||x.metadata?.fromCache||inFlight.has(x.id))continue;const el=Array.from(box.querySelectorAll('[data-mid]')).find(n=>n.dataset.mid===x.id);const read=visible&&el&&isVisible(el,box)&&!m.readAt;if(!read&&m.deliveredAt)continue;const patch={};if(!m.deliveredAt)patch.deliveredAt=f.serverTimestamp();if(read)patch.readAt=f.serverTimestamp();inFlight.add(x.id);f.updateDoc(x.ref,patch).catch(()=>{}).finally(()=>inFlight.delete(x.id))}}
 box.addEventListener('scroll',queueReceipts);document.addEventListener('visibilitychange',onVis);window.addEventListener('focus',queueReceipts);function onVis(){if(document.visibilityState!=='visible')stopTyping();else queueReceipts()}
 const off=f.onSnapshot(f.query(ref,f.orderBy('at','desc'),f.limit(100)),{includeMetadataChanges:true},s=>{if(!alive())return;latest=s.docs;seen.clear();for(const x of latest)seen.set(x.id,x.data());draw()},e=>{if(alive()){latest=[];seen.clear();box.replaceChildren();err(L('تعذر تحميل المحادثة. تحقق من الاتصال والصلاحيات.','Could not load conversation. Check connection and permissions.'))}});
 async function submit(retry=false,general=false){if(!alive()||busy||preparing)return;if(!retry){const text=ta.value.trim();if(!text&&!attachment)return;if(ph&&!reply&&!general){
    const pending=questions(latest,c).filter(x=>!x.answered);
    if(pending.length){say(L('اختَر «رد» تحت السؤال لربط إجابتك به، أو أرسل رسالة عامة.','Choose Reply on a question or send a general message.'));feedback.append(button(L('رسالة عامة','General message'),'jp4-small',()=>submit(false,true)));return}
   }
   job={mid:f.doc(ref).id,text,blob:attachment,replyTo:reply,failed:false}}if(!job)return;const j=job;j.failed=false;busy=true;controls();stopTyping();say(j.blob?L('جارٍ رفع الوصفة والتحقق منها…','Uploading and validating prescription…'):labelStatus('sending'));draw();try{if(j.blob){await upload(fb,{chatId:id,messageId:j.mid,jpeg:await base64(j.blob),text:j.text,...(j.replyTo?{replyTo:j.replyTo}:{})},pct=>{if(alive())say(pct===100?L('اكتمل نقل الصورة، جارٍ التحقق والحفظ…','Transfer complete; validating and saving…'):L('جارٍ رفع الوصفة: ','Uploading prescription: ')+pct+'%')})}else{const mref=f.doc(ref,j.mid);const existing=retry?await f.getDoc(mref):null;if(!existing?.exists()){const batch=f.writeBatch(d);batch.set(mref,{sender:u.uid,text:j.text,at:f.serverTimestamp(),...(j.replyTo?{replyTo:j.replyTo}:{})});batch.set(f.doc(d,'jpAzureNotificationQueue',id+'!'+j.mid),{chatId:id,messageId:j.mid,dueAt:f.serverTimestamp()});await batch.commit()}}if(!alive())return;job=null;ta.value='';grow();clearReply();clearAttachment();say(labelStatus('sent'))}catch(e){if(alive()){j.failed=true;feedback.replaceChildren(make('span','',L('فشل الإرسال. تحقق من الاتصال أو الحظر.','Send failed. Check connection or block status.')),button(L('إعادة المحاولة','Retry'),'jp4-small',()=>submit(true)),button(L('إلغاء المحاولة','Cancel attempt'),'jp4-small',()=>{job=null;controls();say('');draw()}))}}finally{busy=false;if(alive()){controls();draw()}}}
 form.onsubmit=e=>{e.preventDefault();if(job?.failed){say(L('أعد المحاولة أو ألغ المحاولة السابقة أولاً.','Retry or cancel the previous attempt first.'));feedback.append(button(L('إعادة المحاولة','Retry'),'jp4-small',()=>submit(true)),button(L('إلغاء المحاولة','Cancel attempt'),'jp4-small',()=>{job=null;controls();say('');draw()}));return}submit()};
 return ()=>{stopTyping();live=false;off();offTyping();clearInterval(paintTimer);clearTimeout(receiptTimer);ta.removeEventListener('input',onInput);box.removeEventListener('scroll',queueReceipts);document.removeEventListener('visibilitychange',onVis);window.removeEventListener('focus',queueReceipts);clearAttachment();for(const url of objectURLs.values())URL.revokeObjectURL(url);objectURLs.clear();main.querySelectorAll('.jp4-original').forEach(x=>x.remove());seen.clear();latest=[];job=null;box.replaceChildren()};
};
})(typeof window!=='undefined'?window:globalThis);
