/* Academy study tools. Uses the bundled catalogue and tab-local student work. */
(()=>{
'use strict';
const ar=()=>document.documentElement.lang!=='en',L=(a,b)=>ar()?a:b,local=x=>Array.isArray(x)?L(...x):x?.[ar()?'ar':'en']||x?.en||'';
const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
const btn=(text,fn,cls='jp1-action')=>{const b=node('button',text,cls);b.type='button';b.onclick=fn;return b};
const row=(...xs)=>{const n=node('div','','a28-row');n.append(...xs);return n};
const card=(...xs)=>{const n=node('section','','a28-card');n.append(...xs);return n};
const note=t=>node('p',t,'a28-note'),h=t=>node('h2',t);
const picker=(entries,label,chosen)=>{const s=node('select');s.setAttribute('aria-label',label);for(const [id,t] of entries)s.add(new Option(t,id,false,id===chosen));return s};
const link=(t,url)=>{const a=node('a',t,'jp1-action');try{if(new URL(url).protocol==='https:'){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}}catch{}return a};
const key='jp.academy28.'+(sessionStorage.getItem('jp26Scope')||'guest');
const db=Object.assign({uni:'hu',tasks:[]},JSON.parse(sessionStorage.getItem(key)||'{}'));
function save(){try{sessionStorage.setItem(key,JSON.stringify(db))}catch{alert(L('تعذّر حفظ التقدم في التبويب','Could not save progress in this tab'))}}
const cache={};
async function load(name){return cache[name]??=await fetch('/data/academy/'+name+'.json').then(r=>{if(!r.ok)throw Error(name);return r.json()})}
const go=id=>{document.querySelector('#students [data-stab="'+id+'"]')?.click();document.getElementById('students').scrollIntoView({block:'start'})};
const tools=[
 ['work','حساب المعدل','GPA calculator','الفصلي والتراكمي وجدول الدراسة','Semester, cumulative and tasks','plans'],
 ['calc','حاسبات صيدلانية','Pharmacy calculators','تطبيقات على الحسابات','Applied calculations','calc'],
 ['sim','محاكاة الصيدلية','Pharmacy simulation','تدرّب على حوار مع المريض','Practise patient interviews','cx'],
 ['ref','القيم والمراجع','Reference guides','الجداول والمصادر التعليمية','Tables and sources','ref'],
 ['plans','خطط الجامعات','University plans','روابط الخطط الرسمية','Official plan links','plans'],
 ['universities','أخبار الجامعات','University news','تابع جامعتك بالنجمة','Star your university','universities']
];
function home(host){
 const hero=node('section','','a28-hero'),copy=node('div');
 copy.append(node('small','JO PHARMA'),node('h1',L('أكاديمية الصيدلة','Pharmacy Academy')));
 const art=node('div','','a28-art');art.setAttribute('aria-hidden','true');art.innerHTML='<svg viewBox="0 0 220 160" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><circle cx="110" cy="80" r="74" fill="#fff" fill-opacity=".06" stroke="none"/><path d="M35 72v61l74 17 76-17V72l-76 14z" fill="#0c635f"/><path d="M109 144L43 126V65q40-4 66 16 26-20 68-16v61z" fill="#dbf6eb"/><path d="M109 81v63m-54-58 40 10m-40 3 40 10m-40 3 30 8m78-34-40 10m40 3-40 10m40 3-27 8" stroke="#399b89"/><g transform="rotate(-32 110 40)"><rect x="77" y="24" width="66" height="32" rx="16" fill="#fbda88"/><path d="M110 24h17a16 16 0 0 1 0 32h-17z" fill="white"/></g><path d="M56 18v18m-9-9h18m102 6v16m-8-8h16"/></svg>';
 hero.append(copy,art);
 const grid=node('div','','a28-grid');
 for(const [id,a,b,c,d,i] of tools){
 const bt=btn('',()=>go(id),'a28-tool');bt.append(window.JP5.icon(i),node('strong',L(a,b)),node('small',L(c,d)));grid.append(bt)
 }
 host.append(hero,grid)
}
const warning=()=>note(L('تدريب تعليمي من محتوى المشروع يحتاج مراجعة علمية مستقلة. لا تستخدمه لاتخاذ قرار علاجي.','Educational drafts pending independent review. Do not use for treatment decisions.'));
function plans(host,data){
 const unis=data.universities,uni=picker(Object.entries(unis).map(([k,v])=>[k,ar()?v.name_ar:JP5.universities.find(x=>x[0]===k)?.[2]||k]),L('الجامعة','University'),db.uni);
 const body=node('div','','a28-stack');host.append(h(L('خطط بكالوريوس الصيدلة','Pharmacy study plans')),uni,body);
 function draw(){
  db.uni=uni.value;save();const u=unis[db.uni];body.replaceChildren();
  const info=card(h(uni.selectedOptions[0].textContent),note(L('بيانات مرفقة بالمشروع بتاريخ ','Project snapshot dated ')+data.checked+L('. راجع خطة دفعتك مع الجامعة قبل التسجيل.',' · Check your cohort plan with the university.')));
  if(u.year||u.credits)info.append(node('b',[u.year,u.credits&&u.credits+L(' ساعة',' credits')].filter(Boolean).join(' · ')));
  if(u.notes_ar&&ar())info.append(note(u.notes_ar));
  info.append(row(link(L('موقع الجامعة','University source'),u.url),...(u.links||[]).map(([a,b,url])=>link(L(a,b),url))));body.append(info);
 }
 uni.onchange=draw;draw()
}
function sim(host,data){
 const back=()=>go('sim');
 function step(s,id,scores,log){
  const n=s.nodes[id],pane=card(h(local(s.title)),warning());if(!n.end&&log.length)pane.append(note(L('ردّك السابق · ','Your last response · ')+log.at(-1)));host.replaceChildren(pane);
  if(n.end){pane.append(h(L('مراجعة الحوار','Debrief')),node('p',local(n.fb)));for(const [k,v] of Object.entries(scores))pane.append(node('b',local(data.dims[k])+' · '+v));log.forEach((t,i)=>pane.append(note((i+1)+' · '+t)));pane.append(btn(L('جرّب مجدداً','Try again'),()=>step(s,s.start,{},[])),btn(L('كل السيناريوهات','All scenarios'),back));return}
  pane.append(node('p',local(n.say),'a28-say'));for(const ch of n.ch)pane.append(btn(local(ch.t),()=>{const copy={...scores};for(const [k,v] of Object.entries(ch.s||{}))copy[k]=(copy[k]||0)+v;step(s,ch.go,copy,[...log,local(ch.t)])},'a28-option'))
 }
 host.append(h(L('محاكاة الصيدلية','Pharmacy simulation')),warning(),note(L('اختَر ردك وتابع الحوار حتى تظهر الملاحظات ونقاط المهارات.','Choose a response and follow the dialogue to get feedback and skill points.')));
 for(const s of data.scenarios)host.append(btn(local(s.title),()=>step(s,s.start,{},[]),'a28-tool'))
}
function work(host){
 gpa(host);
 const task=node('input'),due=node('input'),list=node('div','','a28-stack');task.placeholder=L('مثلاً مراجعة محاضرة ٨','e.g. Review lecture 8');task.maxLength=100;task.setAttribute('aria-label',L('مهمة','Task'));due.type='date';due.setAttribute('aria-label',L('موعد التسليم','Due date'));
 function draw(){list.replaceChildren();for(const t of db.tasks.sort((a,b)=>a.done-b.done||a.date.localeCompare(b.date))){
 const input=node('input'),label=node('label','','a28-line');input.type='checkbox';input.checked=t.done;input.onchange=()=>{t.done=input.checked;save();draw()};label.append(input,node('span',t.date+' · '+t.name));list.append(row(label,btn(L('حذف','Delete'),()=>{db.tasks=db.tasks.filter(x=>x!==t);save();draw()})))
 }}
 task.required=due.required=true;
 host.append(card(h(L('جدول دراستي','Study planner')),note(L('المهام محفوظة في هذا التبويب فقط.','Tasks are saved in this tab only.')),row(task,due,btn(L('أضف مهمة','Add task'),()=>{if(!task.value.trim()||!task.reportValidity()||!due.reportValidity())return;db.tasks.push({name:task.value.trim(),date:due.value,done:false});save();task.value='';draw()})),list));draw();
}
const grades={'A+':4,A:3.75,'A-':3.5,'B+':3.25,B:3,'B-':2.75,'C+':2.5,C:2.25,'C-':2,'D+':1.75,D:1.5,F:0};
function points(previousHours,previousGPA,courses){
 let hours=0,total=0,removed=0,repeats=0;
 for(const [credits,grade,old] of courses){
  hours+=credits;total+=credits*Math.max(grades[grade],grades[old]??0);
  if(old){removed+=credits*grades[old];repeats+=credits}
 }
 const prior=previousHours-repeats,remaining=previousHours*previousGPA-removed;
 if(!hours||prior<0||remaining < -0.000001||remaining>4*prior+0.000001)return null;
 return [hours,total/hours,hours+prior,(total+remaining)/(hours+prior)]
}
function gpa(host){
 const form=node('form','','a28-card jp-gpa'),lines=node('div','','a28-stack'),out=node('div','','gp-result');
 out.setAttribute('aria-live','polite');
 const field=(t,x)=>{const label=node('label',t);label.append(x);return label};
 function num(max,step,placeholder){const x=node('input');x.type='number';x.inputMode=step===1?'numeric':'decimal';x.min=0;x.max=max;x.step=step;x.placeholder=placeholder;return x}
 const ph=num(999,1,'30'),pg=num(4,'any','3.00'),clear=()=>out.replaceChildren();
 function add(c='',g='A+',p=''){
  const hr=num(99,1,'3');hr.min=1;hr.required=true;hr.value=c;
  const opts=Object.keys(grades).map(t=>[t,t]),now=picker(opts,L('الرمز','Grade'),g),prev=picker([['',L('غير معادة','New')],...opts.slice(6)],L('الرمز السابق','Previous grade'),p);
  now.dir=prev.dir='ltr';
  const line=node('div','','gp-line'),del=btn('×',()=>{line.remove();if(!lines.children.length)add();clear()});
  del.setAttribute('aria-label',L('إزالة المادة','Remove course'));
  line.append(field(L('الساعات','Credits'),hr),field(L('الرمز','Grade'),now),field(L('الرمز السابق','Previous grade'),prev),del);
  lines.append(line);clear();return hr
 }
 const submit=btn(L('حساب المعدل','Calculate GPA'),null);submit.type='submit';
 const reset=()=>{ph.value=pg.value='';lines.replaceChildren();add()};
 const example=()=>{ph.value=30;pg.value=3;lines.replaceChildren();add(3,'A','C');add(2,'B+');form.requestSubmit()};
 form.append(h(L('حساب المعدل','GPA calculator')),note(L('نظام ٤ نقاط حسب حاسبة الكم. أدخل الساعات المحتسبة بالمعدل فقط، واستبعد مواد ناجح / راسب.','Elcom 4-point scale. Exclude pass/fail credits.')),
 node('strong',L('المعدل التراكمي السابق (اختياري)','Previous record (optional)')),row(field(L('الساعات المقطوعة','Prior credits'),ph),field(L('المعدل السابق','Prior GPA'),pg)),
 node('strong',L('مواد الفصل','Semester courses')),note(L('للمادة المعادة اختر الرمز السابق. تُحتسب العلامة الأعلى وتدخل الساعات مرة واحدة بالتراكمي.','For repeats choose the previous grade. The higher grade counts and credits count once overall.')),lines,
 row(btn(L('＋ إضافة مادة','＋ Add course'),()=>add().focus()),btn(L('جرّب مثالاً','Try example'),example),btn(L('مسح','Clear'),reset)),submit,out);
 form.oninput=clear;
 form.onsubmit=e=>{
  e.preventDefault();clear();
  const courses=Array.from(lines.children,l=>{const [hr,n,p]=l.querySelectorAll('input,select');return [+hr.value,n.value,p.value]});
  const fail=t=>out.append(note(t));
  if((ph.value==='')!==(pg.value==='')||(!+ph.value&&+pg.value))return fail(L('أدخل الساعات والمعدل السابق معًا أو اتركهما فارغين.','Enter both previous values or leave both blank.'));
  const r=points(+ph.value,+pg.value,courses);
  if(!r)return fail(L('تأكد أن الساعات والعلامات المعادة محسوبة ضمن معدلك السابق.','Check that previous credits and GPA include your repeated courses.'));
  for(const i of [0,2]){
   const v=r[i+1],t=v>=3.5?L('ممتاز','Excellent'):v>=3?L('جيد جدًا','Very good'):v>=2.5?L('جيد','Good'):v>=2?L('مقبول','Pass'):v>0?L('ضعيف','Weak'):'';
   const b=node('strong',v.toFixed(2)+' / 4');b.dir='ltr';
   out.append(card(node('span',i?L('التراكمي','Cumulative'):L('الفصلي','Semester')),b,node('span',t),note(r[i]+L(r[i]>=3&&r[i]<=10?' ساعات':' ساعة',' credits'))))
  }
 };
 reset();host.append(form)
}
window.Academy28=async(host,id)=>{
 host.classList.add('a28');host.replaceChildren();
 try{
 if(id==='work')return work(host);
 if(!['sim','plans'].includes(id))return home(host);
 host.append(note(L('جارٍ التحميل…','Loading…')));
 const data=await load(id);if(!host.isConnected)return;host.replaceChildren();
 if(id==='sim')sim(host,data);else plans(host,data)
 }catch(e){console.error(e);host.replaceChildren(note(L('تعذّر فتح هذا القسم','Could not open section')),btn(L('حاول مجدداً','Try again'),()=>go(id)))}
};
})();
