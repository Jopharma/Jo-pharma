/* JoPharma 2.0 – guest preview, preserving original rendering and event handlers */
(()=>{
'use strict';
const $=s=>document.querySelector(s),root=document.documentElement;
const L=(ar,en)=>root.lang==='en'?en:ar;
const make=(tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;if(txt)e.textContent=txt;return e};
const button=(label,fn,cls='jp1-action')=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b};
let simple=false;
try{simple=localStorage.getItem('jp2_simple')==='1'}catch{}
const setSimple=()=>{root.classList.toggle('jp-simple',simple);const b=$('#jpSimple');if(b){b.textContent=simple?L('العرض الكامل','Full view'):L('الوضع المبسّط','Simple mode');b.setAttribute('aria-pressed',String(simple))}};
function home(){
 const f=$('#hmQ');if(!f||f.dataset.enhanced)return;f.dataset.enhanced='1';
 const top=make('div','jp-topline'),welcome=$('#home .jp-welcome'),g=welcome.querySelector('.hx-g');
 const mode=button('',()=>{simple=!simple;try{localStorage.setItem('jp2_simple',simple?'1':'0')}catch{}setSimple()});mode.id='jpSimple';top.append(g,mode);welcome.prepend(top);
 const q=$('#hmQi');q.placeholder=L('اسم الدواء أو المادة الفعالة','Medicine or ingredient');q.setAttribute('aria-label',q.placeholder);
 const suggestions=make('div','jp-suggest');suggestions.id='jpSuggest';suggestions.hidden=true;f.append(suggestions);
 q.setAttribute('aria-controls',suggestions.id);q.setAttribute('aria-expanded','false');q.setAttribute('role','combobox');q.setAttribute('aria-autocomplete','list');suggestions.setAttribute('role','listbox');
 let timer,index=-1;
 function close(){clearTimeout(timer);suggestions.hidden=true;q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant');index=-1}
 function show(){close();const term=q.value.trim();if(term.length<2)return;
 const matches=window.jpLookup?.(term)||[];suggestions.replaceChildren();
 for(const m of matches){const link=make('a','jp-option');link.href='#med='+encodeURIComponent(m.id);link.dataset.med=m.id;link.id='jpPick'+suggestions.childElementCount;link.setAttribute('role','option');
 const name=make('bdi','',m.name),sub=make('small','',[m.strength,m.pack].filter(Boolean).join(' · '));sub.dir='auto';link.append(name,sub);link.onclick=close;suggestions.append(link)}
 suggestions.hidden=!matches.length;q.setAttribute('aria-expanded',String(!!matches.length))}
 q.oninput=()=>{close();timer=setTimeout(show,160)};q.onfocus=show;
 f.onfocusout=e=>{if(!f.contains(e.relatedTarget))close()};
 q.onkeydown=e=>{if(suggestions.hidden)return;if(e.key==='Escape'){e.preventDefault();close();return}
 const rows=[...suggestions.children];if(e.key==='Enter'&&index>=0){e.preventDefault();rows[index].click();return}
 if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();index=(index+(e.key==='ArrowDown'?1:index<0?0:-1)+rows.length)%rows.length;
 rows.forEach((r,i)=>r.setAttribute('aria-selected',String(i===index)));q.setAttribute('aria-activedescendant',rows[index].id);rows[index].scrollIntoView({block:'nearest'})};
 f.addEventListener('submit',close);
 const quick=make('div','jp-easy');const meds=button(L('أدويتي','My medicines'),()=>{$('#moreM [data-go="profile"]').click();setTimeout(()=>JPHealth.select('pfMeds'),150)});
 quick.append(meds,button(L('اسأل ترياق','Ask Teryaq'),()=>$('#agFab').click()));quick.append(button(L('اسأل صيدلية قريبة','Ask a nearby pharmacy'),()=>location.hash='chats'));f.after(quick);
 setSimple();
}
const nav=$('.bn'),profile=nav.querySelector('[data-go="profile"]');
function mobile(){
 const ai=button('',()=>$('#agFab').click(),'jp-teryaq');
 ai.innerHTML='<i><svg class="aur-icon" viewBox="0 0 24 24"><path d="M4 4h16v13H9l-5 4zM8 10h.1m4 0h.1m4 0h.1"/></svg></i><span></span>';
 profile.before(ai);profile.querySelector('span').removeAttribute('data-i');
}
mobile();
const filters=make('details','jp-filters'),summary=make('summary','');filters.append(summary);
const area=$('#search .flt');area.before(filters);filters.append(area,$('#search .r2'),$('#search .jp2-filters'));filters.before($('#search .jp2-actions'));
function labels(){
 nav.querySelector('.jp-teryaq span').textContent=L('ترياق','Teryaq');profile.querySelector('span').textContent=L('صحتي','Health');
 const n=['fs','ff','fw','fp','jp2maker'].filter(id=>$('#'+id).value).length;
 summary.textContent=L('تصفية النتائج وترتيبها','Filter and sort')+(n?' ('+n+')':'');
}
filters.onchange=labels;filters.oninput=labels;$('#jp2reset').addEventListener('click',labels);
new MutationObserver(labels).observe(root,{attributes:true,attributeFilter:['lang']});
new MutationObserver(home).observe($('#home'),{childList:true});home();labels();
const med=$('#med');
function details(){
 const hero=med.querySelector('.aur-med');if(!hero||med.querySelector('.jp-medtools'))return;
 const tools=make('div','jp-medtools'),name=hero.querySelector('h1').textContent;
 const choice=window.jpChoice?.()||name;const compare=button(L('قارن بدواء آخر','Compare'),()=>{$('header [data-go="tools"]').click();setTimeout(()=>{$('#toolLauncher [data-tool="cmpT"]')?.click();const a=$('#ca');if(a){a.value=choice;$('#cb').value='';$('#co').replaceChildren();$('#cb').focus()}},120)});
 tools.append(button(L('أضف إلى أدويتي','Add to medicines'),()=>window.jpSaveCurrentMed()),compare);
 if('speechSynthesis' in window){
 const listen=button(L('استمع للملخص','Listen'),()=>{
 if(speechSynthesis.speaking){speechSynthesis.cancel();listen.textContent=L('استمع للملخص','Listen');return}
 const u=new SpeechSynthesisUtterance([name,...[...hero.querySelectorAll('.mh-chips>*')].map(n=>n.textContent),med.querySelector('.pm-key')?.innerText].filter(Boolean).join('. '));u.lang=L('ar-JO','en-US');u.onend=()=>listen.textContent=L('استمع للملخص','Listen');u.onerror=()=>listen.textContent=L('تعذرت القراءة','Speech unavailable');speechSynthesis.speak(u);listen.textContent=L('إيقاف','Stop')});tools.append(listen)}
 const facts=med.querySelector('.pm-facts');if(facts){const d=make('details','jp-filters');d.append(make('summary','',L('بيانات العبوة والشركة','Pack and manufacturer details')));facts.before(d);d.append(facts)}
 hero.after(tools);
 const pane=med.querySelectorAll('.mt-p')[1];if(pane&&!pane.querySelector('.mt-empty'))pane.prepend(make('p','note i',L('تحقّق مع الصيدلي من التركيز والشكل وطريقة التحرر قبل الاستبدال.','Confirm strength, form and release type with a pharmacist before switching.')));
}
new MutationObserver(details).observe(med,{childList:true,subtree:true});details();
addEventListener('hashchange',()=>{window.speechSynthesis?.cancel();labels()});
})();
