/* Private beta: keep health edits in this tab, never sync to Firebase. */
window.JPHealth=(()=>{
 const $=id=>document.getElementById(id),L=(a,b)=>document.documentElement.lang==='en'?b:a;
 const key=Family.key('jp-v2-session-health');
 let db={readings:[],visits:[],past:[]};
 try{const prior=JSON.parse(sessionStorage.getItem(key));if(prior&&Object.keys(db).every(k=>Array.isArray(prior[k])))db=prior}catch{}
 let section='pfMeds',kind='bp';
 function store(k,v){const next={...db,[k]:v};sessionStorage.setItem(key,JSON.stringify(next));db=next;update()}
 const describe=x=>[x.n,x.pack,x.a||L('المادة الفعالة غير محددة','Ingredient not identified')].filter(Boolean).join(' · ');
 const date=t=>new Date(t).toLocaleString(L('ar-JO-u-nu-latn','en-GB'),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
 const name=k=>({bp:L('ضغط الدم','Blood pressure'),glucose:L('سكر الدم','Blood glucose'),weight:L('الوزن','Weight')})[k];
 const meal=k=>({fasting:L('صائم','Fasting'),before:L('قبل الطعام','Before meal'),after:L('بعد الطعام','After meal'),random:L('عشوائي','Random')})[k];
 const value=d=>d.kind==='bp'?d.sys+'/'+d.dia+' mmHg'+(d.pulse?' · '+d.pulse+' bpm':''):d.kind==='weight'?d.kg+' kg':JP3.fromMg(d.mg,d.unit)+' '+d.unit;
 function node(tag,text='',cls=''){const el=document.createElement(tag);el.textContent=text;el.className=cls;return el}
 function btn(text,fn,cls='jp1-action'){const b=node('button',text,cls);b.type='button';b.onclick=fn;return b}
 const sorted=()=>db.readings.slice().sort((a,b)=>b.at-a.at);
 function update(){
  const box=$('vitals');if(!box)return;box.replaceChildren();
  for(const k of ['bp','glucose','weight']){
   const d=sorted().find(x=>x.kind===k);
   const b=btn('',()=>{select('jp3health');$('jp3health').querySelector('[data-kind="'+k+'"]')?.click()},'vital');
   b.append(node('span',name(k)),node('bdi',d?value(d):L('إضافة قياس','Add reading')),node('small',d?date(d.at):L('لم يُسجّل بعد','No readings yet')));box.append(b)
  }
  let today=$('jpTodaySummary');
  if(!today){today=node('section');today.id='jpTodaySummary';box.after(today)}
  const slots=window.jpToday?.()||[],items=slots.concat(db.visits.filter(v=>new Date(v.at).toDateString()===new Date().toDateString()).map(v=>({...v,status:'visit'}))).sort((a,b)=>a.at-b.at);
  const labels={taken:L('تم أخذها','Taken'),pending:L('غير مسجّلة','Unlogged'),missed:L('فائتة','Missed'),next:L('قادمة','Upcoming'),visit:L('موعد','Appointment')};
  today.replaceChildren(node('b',L('ملخّص اليوم','Today')+' · '+L('الجرعات المسجّلة ','Doses logged ')+slots.filter(s=>s.status==='taken').length+'/'+slots.length));
  if(!items.length)today.append(node('p',L('ما عندك جرعات أو مواعيد مجدولة اليوم.','No doses or appointments today.')));
  for(const x of items){const line=node('div');line.append(node('bdi',new Date(x.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})),node('bdi',x.title),node('small',labels[x.status]));today.append(line)}
  const next=db.visits.filter(v=>v.at>=Date.now()).sort((a,b)=>a.at-b.at)[0];
  const line=$('nextVisit');line.hidden=!next;line.textContent=next?L('المراجعة القادمة · ','Next visit · ')+next.title+' · '+date(next.at):'';
 }
 const panels=['pfMeds','pfAl','pfCond','jp3health','visits','pfRev','inventory','adherence','records'];
 function select(id,move=true){
  section=$(id)?id:'pfMeds';
  panels.forEach(k=>{if($(k))$(k).hidden=k!==section});
  document.querySelectorAll('#healthNav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.target===section)));
  if(move)$('healthNav').scrollIntoView({block:'start'})
 }
 function visits(){
  const box=$('visits');box.replaceChildren(node('h2',L('مواعيد المراجعة','Appointments')));
  const f=node('form','','jp3-form'),list=node('div','','visit-list');let editing=null;
  function field(title,type){const label=node('label',title),i=node('input');i.type=type;i.required=true;label.append(i);f.append(label);return i}
  const title=field(L('العيادة أو سبب الزيارة','Clinic or reason'),'text'),at=field(L('التاريخ والوقت','Date and time'),'datetime-local');title.maxLength=90;
  const note=field(L('ملاحظة اختيارية','Optional note'),'text');note.required=false;note.maxLength=200;
  const submit=node('button',L('حفظ الموعد','Save appointment'),'btn');submit.type='submit';f.append(submit);
  const cancel=btn(L('إلغاء','Cancel'),()=>visits());cancel.hidden=true;f.append(cancel);
  f.onsubmit=e=>{e.preventDefault();const t=new Date(at.value).getTime();if(!title.value.trim()||!Number.isFinite(t))return;
   store('visits',[...db.visits.filter(x=>x.id!==editing),{id:editing||crypto.randomUUID(),at:t,title:title.value.trim(),note:note.value.trim()}]);visits()};
  box.append(node('p',L('للتنظيم فقط، لا يُرسل إشعاراً ولا يحجز موعداً.','For planning only. No notifications or bookings.'),'mut'),f,list);
  for(const v of db.visits.slice().sort((a,b)=>a.at-b.at)){
   const item=node('article','','jp3-reading');item.append(node('b',v.title),node('small',date(v.at)+(v.at<Date.now()?L(' · سابق',' · Past'):'')),node('p',v.note),
    btn(L('تعديل','Edit'),()=>{editing=v.id;title.value=v.title;note.value=v.note;at.value=new Date(v.at-new Date(v.at).getTimezoneOffset()*60000).toISOString().slice(0,16);cancel.hidden=false;title.focus()}),
    btn(L('حذف','Delete'),()=>{if(confirm(L('حذف الموعد؟','Delete appointment?'))){store('visits',db.visits.filter(x=>x.id!==v.id));visits()}}));list.append(item)
  }
 }
 function report(hp,conditions){
  const dialog=node('dialog','','health-report'),article=node('article');
  const group=(title,lines)=>{article.append(node('h3',title));for(const line of lines.length?lines:[L('لا توجد مدخلات','No entries')])article.append(node('p',line))};
  article.append(node('h2',L('ملخص ملفي الصحي','Health summary')),node('small','JoPharma · '+date(Date.now())+L(' · بيانات تجريبية أدخلها المستخدم',' · User-entered trial data')));
  group(L('الأدوية الحالية','Current medicines'),hp.meds.map(describe));
  group(L('أدوية سابقة','Past medicines'),db.past.map(describe));
  group(L('الحساسية','Allergies'),hp.al);group(L('الحالات الصحية','Conditions'),conditions);
  group(L('القياسات المسجّلة','Readings'),sorted().map(x=>[date(x.at),name(x.kind),value(x),meal(x.context),x.note].filter(Boolean).join(' · ')));
  group(L('المراجعات','Appointments'),db.visits.map(v=>[date(v.at),v.title,v.note].filter(Boolean).join(' · ')));
  Family.report(article,group);const actions=node('div','','jp3-actions');actions.append(btn(L('طباعة / حفظ PDF','Print / Save PDF'),()=>window.print()),btn(L('إغلاق','Close'),()=>dialog.close()));
  dialog.append(actions,article);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
 }
 function mount(hp,conditions,save){
  const box=$('profile'),dash=node('section','','health-dash'),top=node('div','','health-top'),vitals=node('div');vitals.id='vitals';
  top.append(node('h2',L('ملفي الصحي','My health')),btn(L('عرض التقرير','View report'),()=>report(hp,conditions)));
  const line=btn('',()=>select('visits'));line.id='nextVisit';
  dash.append(top,node('small',L('آخر قياس لكل نوع · بيانات التجربة في هذا التبويب فقط','Latest readings · Trial data in this tab only')),vitals,line);
  const nav=node('div');nav.id='healthNav';const v=node('section','','pf-sec');v.id='visits';$('jp3health').before(v);
  const labels=[L('أدويتي','Medicines'),L('الحساسية','Allergies'),L('حالاتي','Conditions'),L('قياساتي','Readings'),L('مواعيدي','Visits'),L('فحص أدويتي','Review')];
  if(!$('pfRev')){const empty=node('section','','pf-sec');empty.id='pfRev';empty.append(node('p',L('أضف دواء أولاً لعرض الملاحظات المتاحة.','Add a medicine to see available checks.')),btn(labels[0],()=>select('pfMeds')));v.after(empty)}
  panels.slice(0,6).forEach((id,i)=>{const n=[hp.meds.length,hp.al.length,hp.cond.length][i];const b=btn(labels[i]+(n?' · '+n:''),()=>select(id));b.dataset.target=id;nav.append(b)});
  box.querySelector('.pf-seg').after(dash);v.before(nav);
  const links=box.querySelector('.pf-list');if(links)box.append(links);
  const warning=box.querySelector('.pf-warn');if(warning)warning.onclick=e=>{e.stopPropagation();select('pfRev')};
  const meds=$('pfMeds');
  meds.querySelectorAll('[data-hpdel]').forEach((b,i)=>{const x=hp.meds[i];const row=b.parentNode;
   if(x.id){const a=node('a',describe(x));a.href='#med='+encodeURIComponent(x.id);a.dir='auto';row.firstElementChild.replaceWith(a)}
   if(!x.id)row.firstElementChild.textContent=describe(x);row.insertBefore(btn(L('اسأل صيدلية','Ask a pharmacy'),()=>window.jpAsk(window.tyData?.get(x.id)||[x.n,x.pack].filter(Boolean).join(' · '))),b);
   row.insertBefore(btn(L('نقل للسابق','Archive'),()=>{if(!confirm(L('نقل الدواء إلى السجل السابق؟ سيخرج من الفحص الحالي دون تغيير المنبّهات.','Archive and exclude from current checks? Reminders stay unchanged.')))return;store('past',[...db.past,x]);hp.meds.splice(i,1);save()}),b);
  });
  if(db.past.length){meds.append(node('h3',L('أدوية سابقة','Past medicines')));db.past.forEach((x,i)=>{const row=node('div','','jp3-actions');row.append(node('bdi',describe(x)),btn(L('استعادة','Restore'),()=>{if(hp.meds.some(m=>m.n===x.n))return alert(L('مسجّل بالفعل','Already listed'));store('past',db.past.filter((_,j)=>i!==j));hp.meds.push(x);save()}),btn(L('حذف','Delete'),()=>{if(confirm(L('حذف من السجل السابق؟','Remove from history?'))){store('past',db.past.filter((_,j)=>j!==i));save()}}));meds.append(row)})}
  Family.mount(dash,nav,hp,conditions);visits();update();select(section,false)
 }
 return {mount,select,read:sorted,write:rows=>store('readings',rows),get kind(){return kind},set kind(v){kind=v}};
})();
