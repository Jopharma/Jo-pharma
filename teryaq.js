/* Local, deterministic assistant for the JoPharma trial. No chat persistence. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),dialog=$('teryaq'),stream=$('tyStream'),scroll=$('tyScroll'),q=$('tyQ'),api=window.tyData;
const L=(a,b)=>document.documentElement.lang==='en'?b:a;
function node(tag,text,cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
function btn(t,fn,cls='jp1-action'){const b=node('button',t,cls);b.type='button';b.onclick=fn;return b}
let body,previous='#home',promptText='',privateResult=false;
function page(title,...parts){
 if(body){
  if(privateResult){body.replaceChildren(node('small',L('تم إخفاء نتيجة الملف الصحي','Profile result cleared')));privateResult=false}
  body.querySelectorAll('button,input').forEach(b=>{b.disabled=true;b.tabIndex=-1});
  if(body.classList.contains('ty-start'))body.remove();
  else if(body.querySelectorAll('button.ty-item').length>3){const choices=body.querySelectorAll('button.ty-item');choices.forEach(x=>x.remove());body.append(node('small',L('عدد النتائج المعروضة · ','Results shown · ')+choices.length))}
 }
 if(promptText){const msg=node('div',promptText,'ty-user');msg.dir='auto';stream.append(msg);promptText=''}
 body=node('div','','ty-reply');body.append(node('h3',title),...parts);stream.append(body);
 const current=body;requestAnimationFrame(()=>{if(current.isConnected)scroll.scrollTop=Math.max(0,current.offsetTop-scroll.offsetTop-88)})
}
function clear(){stream.replaceChildren();body=null;promptText='';privateResult=false;reset()}
function flag(level,title,why,source){
 const box=node('div','','ty-flag');box.dataset.severity=level;
 const tag=({c:L('تحذير مرتفع','High alert'),a:L('مراجعة مختص','Review needed'),al:L('حساسية محتملة','Possible allergy'),m:L('تنبيه','Caution'),i:L('معلومة','Information')})[level]||L('ملاحظة','Note');
 box.append(node('b',tag),node('p',title));if(why)box.append(node('p',why));if(source)box.append(node('small',source));return box
}
const note=t=>node('p',t,'ty-note'),row=(...items)=>{const box=node('div','','ty-row');box.append(...items);return box};
const pack=m=>[m.name,m.strength,m.pack].filter(Boolean).join(' · ');
const price=m=>m.price?m.price+(m.y20||m.oldPrice2020?L(' · سعر قديم',' · historical'):''):L('السعر غير مدرج','No price listed');
const limits=()=>note(L('الفحص محدود ببيانات جو فارما. غياب التنبيه لا يضمن الأمان. راجع الصيدلي قبل الجمع أو الاستبدال.','Checks are limited to JoPharma data. No match does not establish safety. Consult a pharmacist before combining or switching.'));
function item(m,fn){
 const n=fn?btn('',fn,'ty-item'):node('article','','ty-item');
 n.append(node('bdi',pack(m)),node('small',m.active||L('المادة الفعالة غير محددة','Ingredient unavailable')),node('bdi',price(m),'ty-price'));return n
}
let first=null,intent='',time='';
function reset(){first=null;intent='';time='';q.value='';q.placeholder=L('اسم الدواء أو «سعر بنادول»','Medicine or “price of Panadol”');q.setAttribute('aria-label',q.placeholder)}
function start(){
 clear();const current=previous.startsWith('#med=')&&api.get(previous.slice(5));
 if(current&&stream.dataset.context==='1'){stream.dataset.context='0';return detail(current)}
 page(L('كيف أقدر أساعدك؟','What can I help with?'),node('p',L('اكتب اسم دواء بالعربي أو الإنجليزي، أو اختَر مهمة.','Type a medicine in Arabic or English, or choose a task.')),
 btn(L('كم سعر بنادول؟','Price of Panadol'),()=>search('Panadol'),'ty-item'),
 btn(L('افحص دواءين مع بعض','Check two medicines'),()=>begin('pair'),'ty-item'),
 btn(L('راجع دواء مع ملفي الصحي','Screen a medicine against my profile'),()=>begin('health'),'ty-item'),
 btn(L('جهّز منبّه دواء','Draft a medicine reminder'),()=>begin('alarm'),'ty-item'));body.classList.add('ty-start');body.prepend($('tyMascot').content.cloneNode(true))
}
function begin(k){
 reset();intent=k;
 const t={pair:L('اختَر الدواء الأول','Select the first medicine'),alarm:L('ما اسم الدواء في الوصفة؟','Which medicine is on the prescription?'),health:L('اختر دواءً لمراجعته مع ملفك','Choose a medicine to screen'),cost:L('اختَر عبوة لحساب تكلفتها','Choose a pack to estimate cost'),alt:L('أي دواء تريد مقارنة أسعاره؟','Which medicine do you want to compare?')};
 page(t[k],node('p',L('اكتب الاسم ثم اختَر العبوة من النتائج.','Enter the name, then select a pack.')));q.focus()
}
function second(m){reset();first=m;intent='pair';page(L('اختر الدواء الثاني','Select the second medicine'),item(m),node('p',L('ابحث عن الدواء الثاني بالأسفل.','Search for the second medicine below.')));q.focus()}
function pair(a,b){
 if(a.id===b.id)return page(L('اختر عبوتين مختلفتين','Choose two different packs'),btn(L('تغيير الثاني','Change second'),()=>second(a)));
 const {dup,scan}=api.pair(a,b);reset();
 page(L('فحص دواءين','Two-medicine check'),item(a),item(b),limits());
 for(const d of dup)body.append(note(L('تكرار محتمل للمادة الفعالة · ','Possible duplicate ingredient · ')+d.ingredient));
 if(!scan.checked)body.append(note(L('تعذّر فحص هذا الزوج ضمن التغطية المتاحة.','This pair is outside available coverage.')));
 else if(!scan.findings.length&&!dup.length)body.append(node('p',L('لم تظهر مطابقة في قائمة التداخلات المحدودة.','No match in the limited interaction list.')));
 for(const {rule} of scan.findings)body.append(flag(rule.s,L(rule.ar,rule.en),'',rule.src||L('قواعد جو فارما المحلية','JoPharma local rules')));
 body.append(btn(L('تغيير الدواء الثاني','Change second medicine'),()=>second(a)))
}
function consent(m){
 reset();const person=Family.who();
 page(L('موافقة لمرة واحدة','One-time permission'),item(m),note(L('هل تسمح لترياق بمقارنة الدواء مع أدوية وحساسيات وحالات ملف «'+person+'» لهذا الطلب؟ تبقى المقارنة داخل التبويب.','Compare with medicines, allergies and conditions for “'+person+'” once in this tab?')),
 row(btn(L('أوافق على الفحص','Allow check'),()=>{
  if(Family.who()!==person)return start();
  const r=window.tyProfile(m.id);page(L('مراجعة ملف · ','Profile review · ')+person,item(m),limits());
  if(!r||r.empty)body.append(node('p',L('لم تُضف أدوية أو حساسيات أو حالات لهذا الملف.','No medicines, allergies or conditions in this profile.')));
  else{
   if(!m.active||r.incomplete)body.append(note(L('بعض المواد الفعالة غير معروفة، لذلك الفحص غير مكتمل.','Unknown ingredients limit this check.')));
   for(const w of r.alerts)body.append(flag(w.level,w.title,w.why,w.source||L('مطابقة محلية من بيانات الملف','Local profile match')));
   if(!r.alerts.length)body.append(node('p',L('لم تظهر مطابقة ضمن البيانات المتاحة.','No matches in available data.')))
  }
  privateResult=true;body.append(btn(L('مسح النتيجة','Clear result'),start))
 }),btn(L('إلغاء','Cancel'),()=>detail(m))))
}
function alternatives(m){
 reset();const hits=api.alternatives(m);
 page(L('مقارنة أسعار العبوات','Compare pack prices'),item(m),note(L('الترتيب بسعر العبوة المسجّل، وقد يختلف عدد الوحدات. تأكد من الشكل والتركيز وطريقة التحرر مع الصيدلي.','Sorted by recorded pack price. Pack sizes may differ. Verify form, strength and release with a pharmacist.')));
 if(!hits.length)body.append(node('p',L('لا توجد عبوات مسعّرة للمقارنة ضمن المجموعة.','No priced packs in this comparison group.')));
 hits.forEach(x=>body.append(item(x,()=>detail(x))));body.append(node('small',L('المصدر · نسخة كتالوج جو فارما، الأسعار غير محدثة لحظياً.','Source · JoPharma catalogue snapshot, not live prices.')))
}
function alarm(m){
 const value=time;reset();const input=node('input','');input.type='time';input.value=value;input.required=true;const label=node('label',L('الوقت حسب الوصفة','Time as prescribed'));label.append(input);
 page(L('مسودة منبّه · ','Reminder draft · ')+Family.who(),item(m),label,note(L('راجع الأيام والمدة في الخطوة التالية. لن يُنشأ المنبّه حتى تضغط حفظ. التذكير في التبويب المفتوح فقط.','Review days and duration next. Nothing is scheduled until you save. Open-tab reminders only.')),
 btn(L('مراجعة المنبّه','Review reminder'),()=>{if(input.reportValidity())api.remind(m,input.value)}))
}
function detail(m){
 reset();page(L('تفاصيل العبوة','Pack details'),item(m),row(btn(L('صفحة الدواء والمصادر','Details and sources'),()=>api.open(m.id)),btn(L('اسأل صيدلية قريبة','Ask a nearby pharmacy'),()=>window.jpAsk(pack(m))),btn(L('مقارنة الأسعار','Prices'),()=>alternatives(m)),btn(L('تكلفة الشهر','Monthly cost'),()=>budget(m)),btn(L('فحص مع دواء آخر','Check another drug'),()=>second(m)),btn(L('فحص مع ملفي','Check my profile'),()=>consent(m)),btn(L('منبّه','Reminder'),()=>alarm(m))),node('small',L('المصدر · كتالوج جو فارما المرفق بالتجربة. السعر غير لحظي.','Source · JoPharma trial catalogue. Price is not live.')))
}
function search(raw){
 let text=raw.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[؟?]/g,'').trim();
 if(!text)return;promptText=raw.trim();
 if(!first){
 const match=text.match(/(?:الساعة|الساعه|at)\s*([01]?\d|2[0-3]):([0-5]\d)$/i);
 if(!match)time='';if(match){time=match[1].padStart(2,'0')+':'+match[2];text=text.slice(0,match.index).trim()}
 const prefix=text.match(/^(?:(?:كم|شو)\s+)?(تكلفة|تكلفه|cost of|سعر|ثمن|بدائل|بديل|ذكرني|ذكّرني|منبه|افحص|price of|price|alternatives? for|remind me|check)\s+/i);
 if(prefix){const v=prefix[1].toLowerCase();intent=/تكلف|cost/.test(v)?'cost':/بد|alternative/.test(v)?'alt':/ذكر|ذكّر|منبه|remind/.test(v)?'alarm':/افحص|check/.test(v)?'health':'';text=text.slice(prefix[0].length).replace(/^(?:دواء|بأخذ|باخذ|to take)\s+/i,'').trim()}
 }
 if(!text)return;
 const results=api.lookup(text);q.value='';q.blur();
 page(L('اختَر العبوة · ','Select a pack · ')+text);
 if(!results)return body.append(node('p',L('الكتالوج لم يجهز بعد.','Catalogue not ready.')),btn(L('إعادة المحاولة','Retry'),()=>search(raw)));
 if(!results.length)return body.append(node('p',L('ما لقيت نتيجة. جرّب الاسم التجاري أو العلمي فقط.','No match. Try just the brand or ingredient.')));
 for(const m of results)body.append(item(m,()=>first?pair(first,m):intent==='pair'?second(m):intent==='alarm'?alarm(m):intent==='health'?consent(m):intent==='alt'?alternatives(m):intent==='cost'?budget(m):detail(m)))
}
function budget(m){
 reset();
 if(!(m.pv>0)||m.y20||m.oldPrice2020)return page(L('لا يتوفر سعر مناسب للحساب','No usable price'),item(m),btn(L('قارن العبوات','Compare packs'),()=>alternatives(m)));
 const group=node('form','','ty-budget'),out=node('div');out.setAttribute('aria-live','polite');
 function field(t,v){const label=node('label',t),i=node('input');i.type='number';i.min=1;i.max=100000;i.required=true;i.value=v;label.append(i);group.append(label);return i}
 const units=field(L('أكّد عدد الوحدات في العبوة','Confirm units per pack'),/^\d+$/.test(m.pack)?m.pack:''), count=field(L('عدد الوحدات المطلوبة بالشهر','Units required per month'),'');
 const calc=node('button',L('احسب التكلفة','Estimate cost'),'jp1-action');calc.type='submit';group.append(calc);
 group.oninput=()=>out.replaceChildren();
 group.onsubmit=e=>{e.preventDefault();const u=+units.value,n=+count.value,price=k=>(k*m.pv).toFixed(3)+L(' د.أ',' JOD');
 out.replaceChildren(node('b',L('سعر الوحدة · ','Unit price · ')+price(1/u)));
 for(const months of [1,12]){const packs=Math.ceil(n*months/u);out.append(node('p',(months===1?L('شهر','Month'):L('سنة','Year'))+' · '+packs+L(' عبوة · ',' pack(s) · ')+price(packs)))}
 out.scrollIntoView({block:'nearest'})};
 page(L('حاسبة تكلفة الدواء','Medicine cost'),item(m),group,out,note(L('تقدير بسعر الكتالوج لشراء عبوات كاملة مع ترحيل المتبقي للشهر التالي. استخدم نفس الوحدة في الحقلين. الحاسبة لا تحدد الجرعة.','Estimate using whole packs and carrying over unused units. Use the same unit in both fields. This does not calculate dosage.')),btn(L('قارن أسعار العبوات','Compare pack prices'),()=>alternatives(m)))
}
function resize(){const v=window.visualViewport;if(!v||dialog.classList.contains('hidden')||v.scale!==1)return;dialog.style.height=v.height+'px';dialog.style.top=v.offsetTop+'px'}
function openChat(){
 $('tyNav').textContent=L('ترياق','Teryaq');
 $('tyNew').textContent=L('محادثة جديدة','New chat');$('tyBack').textContent=L('رجوع','Back');$('agH').textContent=L('ترياق','Teryaq');
 $('tyFoot').textContent=L('مساعد بحث محلي · تُمسح المحادثة عند الخروج · استشر الصيدلي','Local search assistant · Chat clears on exit · Consult a pharmacist');
 $('tyHead').replaceChildren(...[['cost','تكلفة الشهر','Monthly cost'],['ask','اسأل صيدلية','Ask a pharmacy'],['alt','بدائل','Alternatives'],['pair','فحص دواءين','Pair check'],['health','ملفي الصحي','My profile'],['alarm','منبّه','Reminder']].map(([k,a,b])=>btn(L(a,b),()=>{if(k==='ask')return window.jpAsk();promptText=L(a,b);begin(k)},'ty-control')));
 for(const [id,a,b,path] of [['tyScan','مسح باركود','Scan barcode','M3 4v16M7 4v16M10 4v16M15 4v16M17 4v16M21 4v16'],['tyVoice','البحث الصوتي','Voice search','M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17v5M9 22h6'],['tyGo','إرسال','Send','M12 20V4M5 11l7-7 7 7']]){
 const btt=$(id);btt.title=L(a,b);btt.setAttribute('aria-label',btt.title);btt.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'}
 stream.dataset.context='1';start();requestAnimationFrame(resize)
}
stream.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&b.type!=='submit')promptText=b.querySelector('bdi')?.textContent||b.textContent},true);
$('tyBack').onclick=()=>location.replace(previous||'#home');
$('tyNew').onclick=()=>{stream.dataset.context='0';start();q.focus()};
$('tyVoice').onclick=()=>$('jp2voice').click();$('tyScan').onclick=()=>$('jp2bar').click();
$('tyForm').onsubmit=e=>{e.preventDefault();search(q.value)};
q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('tyForm').requestSubmit()}};
window.visualViewport?.addEventListener('resize',resize);
window.visualViewport?.addEventListener('scroll',resize);
addEventListener('hashchange',e=>{if(location.hash==='#teryaq'){previous=new URL(e.oldURL).hash||'#home';openChat()}else clear()});
if(location.hash==='#teryaq')openChat();
})();
