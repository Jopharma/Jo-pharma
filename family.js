/* JoPharma 2.2 private preview. All records are tab-scoped. */
window.Family=(()=>{
const prefix='trial26/'+(sessionStorage.getItem('jp26Scope')||'guest')+'/';
const S={getItem:k=>sessionStorage.getItem(k==='jp_pmode'?k:prefix+k),setItem:(k,v)=>sessionStorage.setItem(k==='jp_pmode'?k:prefix+k,v),removeItem:k=>sessionStorage.removeItem(prefix+k)};
const read=(k,d)=>JSON.parse(S.getItem(k)||'null')??d;
const people=read('jp22people',[{id:'self',name:''}]),me=people.find(x=>x.id===S.getItem('jp22active'))||people[0];
const key=k=>prefix+localKey(k);const localKey=k=>me.id==='self'||['jp_lang','jp_theme','jp1_size'].includes(k)?k:'jp22/'+me.id+'/'+k;
const L=(a,b)=>document.documentElement.lang==='en'?b:a,who=x=>x.name||L('أنا','Me');
const data=read(localKey('jp22data'),{stock:[],labs:[],shots:[],docs:[],emergency:[],ramadan:[]});
const day=d=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today=()=>day(new Date()),days=n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)};
const el=(tag,txt='',css='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=css;return n};
const btn=(txt,fn)=>{const b=el('button',txt,'jp1-action');b.type='button';b.onclick=fn;return b};
function persist(next){try{sessionStorage.setItem(key('jp22data'),JSON.stringify(next));Object.assign(data,next);return true}catch{alert(L('مساحة التبويب غير كافية. لم يتم الحفظ.','Insufficient tab storage. Not saved.'));return false}}
function switchTo(id){S.setItem('jp22active',id);S.setItem('jp_pmode','me');location.replace(location.pathname+'#profile');location.reload()}
function field(f,label,type='text',value='',required=true){
 const l=el('label',label),i=el(type==='select'?'select':'input');if(type!=='select')i.type=type;
 if(type==='text')i.maxLength=100;if(type==='number'){i.step='any';i.inputMode='decimal'}
 i.required=required;i.value=value;l.append(i);f.append(l);return i
}
const titles=()=>({stock:L('صيدلية المنزل','Home pharmacy'),labs:L('التحاليل','Lab results'),shots:L('المطاعيم','Vaccines'),docs:L('الوصفات والتقارير','Documents'),emergency:L('بطاقة الطوارئ','Emergency card'),ramadan:L('مراجعة رمضان','Ramadan review')});
function schema(){return {
stock:[['name','الدواء والعبوة','Medicine and pack'],['qty','الكمية المتبقية','Remaining units','number'],['expiry','تاريخ الانتهاء','Expiry','date'],['low','تنبيه عند بلوغ الكمية','Low stock threshold','number'],['link','ربط بمنبّه موجود','Link existing reminder','select',true],['per','وحدات لكل جرعة مسجلة','Units per logged dose','number',true]],
labs:[['name','اسم الفحص','Test'],['at','تاريخ الفحص','Test date','date'],['result','النتيجة كما في التقرير','Result as reported'],['unit','الوحدة','Unit','text',true],['range','المدى المرجعي من المختبر','Lab reference range','text',true]],
shots:[['name','اسم المطعوم','Vaccine'],['at','تاريخ تلقّيه','Date given','date'],['next','الموعد التالي إن وُجد','Next date if known','date',true]],
docs:[['name','عنوان الوثيقة','Document name'],['at','التاريخ','Date','date'],['image','صورة JPEG أو PNG حتى 700 كيلوبايت','JPEG or PNG up to 700 KB','file']],
emergency:[['name','الاسم','Name'],['blood','فصيلة الدم إن كانت معروفة','Blood group if known','text',true],['contact','جهة اتصال للطوارئ','Emergency contact'],['phone','رقم التواصل','Phone','tel'],['note','معلومات إضافية','Additional notes','text',true]],
ramadan:[['name','اسم الدواء','Medicine'],['note','سؤال للمختص عن جدول رمضان','Question for your clinician'],['reply','ملاحظات بعد المراجعة','Notes after review','text',true]]
}}
function stockStatus(x){const a=[];if(+x.qty<0)a.push(L('راجع الرصيد المسجّل','Check stock balance'));else if(+x.qty<=+x.low)a.push(L('كمية منخفضة','Low stock'));if(x.expiry<today())a.push(L('انتهت الصلاحية','Expired'));else if(x.expiry<=days(30))a.push(L('تنتهي خلال 30 يومًا','Expires within 30 days'));return a.join(' · ')}
function sync(log){
 let changed=false;
 const stock=data.stock.map(x=>{if(!x.link)return x;
 const ids=Object.keys(log.taken).filter(k=>k.split('|')[0]===x.link);
 const old=x.counted||[],delta=ids.filter(k=>!old.includes(k)).length-old.filter(k=>!ids.includes(k)&&k.split('|')[1]>=days(-31)).length;
 if(ids.length===old.length&&ids.every(id=>old.includes(id)))return x;changed=true;
 return {...x,qty:String(Math.round((Number(x.qty)-delta*Number(x.per))*1000)/1000),counted:ids}});
 if(changed)persist({...data,stock})
}
let period=7;
function stats(span=period){const slots=window.jpSchedule(span),taken=slots.filter(x=>x.taken).length,missed=slots.filter(x=>x.missed).length;
 return [L(span===7?'آخر 7 أيام':'آخر 30 يومًا','Last '+span+' days'),L('المسجّل كمأخوذ','Marked taken')+' '+taken+'/'+slots.length+(slots.length?' ('+Math.round(100*taken/slots.length)+'%)':''),L('فائتة مسجّلة','Marked missed')+' '+missed,L('بلا تسجيل','Unrecorded')+' '+(slots.length-taken-missed)].join(' · ')}
function mount(dash,nav,hp,conditions){
 const select=el('select');select.setAttribute('aria-label',L('صاحب الملف','Profile owner'));people.forEach(x=>select.add(new Option(who(x),x.id,false,x.id===me.id)));
 select.onchange=()=>switchTo(select.value);
 const bar=el('div','','family-bar'),form=el('form','','jp3-form');form.hidden=true;
 const input=field(form,L('اسم مختصر للفرد','Member nickname'));input.maxLength=32;
 form.append(el('button',L('إنشاء وفتح','Create and open'),'btn'));
 form.onsubmit=e=>{e.preventDefault();const name=input.value.trim();if(!name||people.some(p=>who(p).toLowerCase()===name.toLowerCase()))return alert(L('اختر اسماً مختلفاً','Choose a different name'));const id=crypto.randomUUID();S.setItem('jp22people',JSON.stringify([...people,{id,name}]));switchTo(id)};
 bar.append(el('b',L('ملف','Profile')),select,btn(L('أضف فرداً','Add member'),()=>{form.hidden=!form.hidden;if(!form.hidden)input.focus()}),btn(L('إخفاء الشاشة','Hide screen'),curtain));
 if(me.id!=='self')bar.append(btn(L('حذف الفرد','Delete member'),()=>{if(!confirm(L('حذف هذا الملف وكل بياناته التجريبية؟','Delete this trial profile and its records?')))return;Object.keys(sessionStorage).filter(x=>x.startsWith(prefix+'jp22/'+me.id+'/')).forEach(x=>sessionStorage.removeItem(x));S.setItem('jp22people',JSON.stringify(people.filter(x=>x.id!==me.id)));switchTo('self')}));
 dash.prepend(bar,form);dash.append(el('small',L('المنبّهات تخص الملف المفتوح فقط. لا توجد إشعارات خلفية في التجربة.','Only the active profile is tracked. No background alerts in preview.')));
 const alerts=el('div','','family-alerts');dash.append(alerts);
 function notices(){alerts.replaceChildren();for(const x of data.stock){const msg=stockStatus(x);if(msg)alerts.append(btn(x.name+' · '+msg,()=>JPHealth.select('inventory')))}
 for(const x of data.shots)if(x.next&&x.next<=days(30))alerts.append(btn(x.name+' · '+L('موعد المطعوم','Vaccine date')+' '+x.next,()=>{JPHealth.select('records');draw('shots')}))}
 function panel(id,title){const p=el('section','','pf-sec family-panel');p.id=id;p.hidden=true;nav.after(p);const b=btn(title,()=>{JPHealth.select(id);if(id==='adherence')adherence();if(id==='inventory')draw('stock')});b.dataset.target=id;nav.append(b);return p}
 const inv=panel('inventory',titles().stock),adh=panel('adherence',L('الالتزام','Adherence')),rec=panel('records',L('سجلاتي','Records'));
 function adherence(){
  adh.replaceChildren(el('h2',L('تسجيل الجرعات','Dose log')));
  const row=el('div','','jp3-actions');
  for(const n of [7,30]){const b=btn(n+L(n===7?' أيام':' يومًا',' days'),()=>{period=n;adherence()});b.setAttribute('aria-pressed',String(n===period));row.append(b)}
  const rem=btn(L('إدارة المنبّهات','Manage reminders'),()=>{location.hash='reminders'});row.append(rem);
  adh.append(row,el('p',stats(),'note i'),el('small',L('حسب مواعيد المنبّهات النشطة التي حلّ وقتها. عدم التسجيل لا يعني تفويت الجرعة. تغيير الجدول قد يغيّر الحساب.','Based on due slots in active schedules. Unrecorded does not mean missed. Schedule changes affect totals.')));
  for(const x of window.jpSchedule(period).reverse()){
   const item=el('article','','jp3-reading');item.append(el('bdi',x.name),el('small',x.date+' · '+x.time));
   for(const [v,t] of [['taken',L('أخذتها','Taken')],['missed',L('فاتتني','Missed')],['clear',L('إلغاء التسجيل','Clear')]]){
    const b=btn(t,()=>{window.jpRecordSlot(x.key,v);adherence();draw('stock');notices()});b.setAttribute('aria-pressed',String(v==='taken'?x.taken:v==='missed'?x.missed:false));item.append(b)}
   adh.append(item)}
 }
 function draw(k,edit=null){
  const box=k==='stock'?inv:rec;box.replaceChildren();
  if(k!=='stock'){const group=el('div','','jp3-actions');for(const [id,t] of Object.entries(titles()))if(id!=='stock'){const b=btn(t,()=>draw(id));b.setAttribute('aria-pressed',String(id===k));group.append(b)}box.append(group)}
  box.append(el('h2',titles()[k]));
  if(k==='stock'&&!window.jpReminders().length)box.append(btn(L('إضافة منبّه للربط','Create reminder to link'),()=>{location.hash='reminders'}));if(k==='stock')box.append(el('p',L('تظهر تنبيهات الكمية والصلاحية هنا. الربط يخصم وحدات عند تسجيل جرعة مأخوذة، ويعيدها عند التراجع. أدخل الرصيد الحالي عند التعديل.','Alerts appear here. Logging a linked dose deducts units and undoing restores them. Enter current balance when editing.'),'mut'));
  if(k==='ramadan')box.append(el('p',L('دوّن أسئلتك لمراجعتها مع المختص. لا يتغيّر جدول المنبّهات.','Review with your clinician. Reminders remain unchanged.')));
  if(k==='emergency')box.append(el('p',L('معلومات مدخلة يدوياً وغير موثّقة.','Self-reported, unverified information.')));
  const f=el('form','','jp3-form'),fields={},schemaK=schema()[k];
  for(const [id,a,b,type,optional] of schemaK){
   const i=fields[id]=field(f,L(a,b),type,edit?.[id]??(id==='at'?today():''),!optional&&!(edit&&id==='image'));
   if(type==='number')i.min=0;if(id==='at')i.max=today();
   if(id==='image')i.accept='image/jpeg,image/png';
   if(id==='link'){i.add(new Option(L('دون ربط','No link'),''));for(const r of window.jpReminders())i.add(new Option(r.name+' · '+r.times.join(', '),r.id));i.value=edit?.link||'';i.onchange=()=>{fields.per.required=!!i.value;fields.per.disabled=!i.value}}
  }
  if(fields.link)fields.link.onchange();
  if(k==='stock'&&hp.meds.length){const list=el('datalist');list.id='family-drugs';hp.meds.forEach(x=>list.append(new Option(x.n,x.n)));fields.name.setAttribute('list',list.id);f.append(list)}
  const submit=el('button',L('حفظ','Save'),'btn');f.append(submit);if(edit)f.append(btn(L('إلغاء','Cancel'),()=>draw(k)));
  if(k!=='emergency'||edit||!data[k].length)box.append(f);
  f.onsubmit=async e=>{e.preventDefault();const x={id:edit?.id||crypto.randomUUID()};for(const [id,i] of Object.entries(fields)){x[id]=i.value.trim();if(i.required&&!x[id])return i.focus()}
   if(k==='shots'&&x.next&&x.next<x.at)return alert(L('راجع ترتيب التاريخين','Check date order'));
   if(x.link){if(!(Number(x.per)>0)||data.stock.some(y=>y.id!==x.id&&y.link===x.link))return alert(L('أدخل عدد وحدات موجباً واربط المنبّه بعبوة واحدة فقط','Use positive units and a unique reminder'));x.counted=window.jpTaken(x.link)}
   if(k==='docs'){const file=fields.image.files[0];x.image=edit?.image;if(file){if(file.size>700000||!['image/png','image/jpeg'].includes(file.type))return alert(L('اختر JPEG أو PNG حتى 700 كيلوبايت','Choose a JPEG or PNG up to 700 KB'));submit.disabled=true;try{x.image=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})}catch{return alert(L('تعذرت قراءة الصورة','Cannot read image'))}finally{submit.disabled=false}if(!f.isConnected)return}}
   if(persist({...data,[k]:[x,...data[k].filter(y=>y.id!==x.id)]})){draw(k);notices()}};
  const rows=data[k].slice().sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  for(const x of rows){
   const item=el('article','','jp3-reading');item.append(el('strong',x.name));
   if(k==='stock')item.append(btn(L('اسأل صيدلية قريبة','Ask a nearby pharmacy'),()=>window.jpAsk(x.name)));
   if(k==='stock'&&stockStatus(x))item.append(el('p',stockStatus(x),'note'));
   for(const [id,a,b] of schemaK.slice(1))if(x[id]&&id!=='image'&&(id!=='per'||x.link)){
    const v=id==='link'?window.jpReminders().find(r=>r.id===x.link)?.name||L('المنبّه غير موجود','Reminder missing'):x[id];item.append(el('p',L(a,b)+' · '+v))}
   if(k==='labs'){const old=rows.find(y=>y.name===x.name&&y.unit===x.unit&&y.at<x.at);if(old)item.append(el('small',L('السابق','Previous')+' · '+old.at+' · '+old.result+' '+old.unit))}
   if(k==='emergency')item.append(el('p',L('الحساسيات','Allergies')+' · '+(hp.al.join('، ')||'—')),el('p',L('الحالات','Conditions')+' · '+(conditions.join('، ')||'—')),el('p',L('الأدوية','Medicines')+' · '+(hp.meds.map(m=>m.n).join('، ')||'—')));
   if(k==='docs'){const img=el('img');img.alt=x.name;img.src=x.image;img.loading='lazy';item.append(img)}
   item.append(btn(L('تعديل','Edit'),()=>{draw(k,x);box.scrollIntoView({block:'start'})}),btn(L('حذف','Delete'),()=>{if(confirm(L('حذف السجل؟','Delete record?'))&&persist({...data,[k]:data[k].filter(y=>y.id!==x.id)})){draw(k);notices()}}));box.append(item)
  }
 }
 draw('stock');draw('labs');notices();adherence()
}
function curtain(){
 const dialog=el('dialog','','family-lock'),f=el('form','','jp3-form'),i=field(f,L('رمز مؤقت لإخفاء الشاشة (٤ أرقام على الأقل)','Screen privacy PIN (4+ digits)'),'password');i.pattern='[0-9]{4,12}';i.inputMode='numeric';i.autocomplete='off';let pin='';
 const b=el('button',L('إخفاء','Hide'),'btn'),cancel=btn(L('إلغاء','Cancel'),()=>dialog.close());f.append(b,cancel);dialog.append(el('p',L('خصوصية بصرية فقط. إعادة تحميل الصفحة تُلغي الإخفاء.','Visual privacy only. Reloading dismisses this screen.')),f);
 f.onsubmit=e=>{e.preventDefault();if(!pin){pin=i.value;cancel.remove();b.textContent=L('فتح الشاشة','Reveal');dialog.classList.add('covered');dialog.oncancel=e=>e.preventDefault()}else if(i.value===pin)return dialog.close();else b.textContent=L('حاول مجدداً','Try again');i.value='';i.focus()};document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
}
function report(article,group){
 article.prepend(el('b',L('صاحب الملف · ','Profile · ')+who(me)));
 group(L('متابعة الجرعات','Dose tracking'),[stats(7),stats(30)]);
 for(const k of ['labs','shots','stock','ramadan'])if(data[k].length)group(titles()[k],data[k].map(x=>schema()[k].filter(([id])=>x[id]&&!['link','per'].includes(id)).map(([id,a,b])=>L(a,b)+' '+x[id]).join(' · ')));
 const options=el('details','','report-choices');options.append(el('summary',L('اختر الأقسام للطباعة','Choose sections to print')));
 for(const h of article.querySelectorAll('h3')){const l=el('label'),i=el('input');i.type='checkbox';i.checked=true;l.append(i,document.createTextNode(h.textContent));options.append(l);i.onchange=()=>{h.hidden=!i.checked;for(let p=h.nextElementSibling;p&&p.tagName!=='H3';p=p.nextElementSibling)p.hidden=!i.checked}}
 article.prepend(options)
}
return {key,mount,report,sync,who:()=>who(me)}
})();
