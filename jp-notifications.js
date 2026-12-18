/* Shared, side-effect-free presentation for FCM in the page and the worker.
   Only public news titles are sent to FCM. No chat text, medicine names or doses. */
(function(root){
'use strict';
const ids=new Set('hu ju just yu mutah bau gju asu aau aau-arab zuj uop iu pu zu meu jpu jadara aum aut'.split(' '));
const id=(v,max=300)=>typeof v==='string'&&v.length<=max&&/^[\w-]+$/.test(v);
const clean=(v,max=160)=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,max).join(''):'';
const names={hu:['الجامعة الهاشمية','Hashemite University'],ju:['الجامعة الأردنية','University of Jordan'],just:['جامعة العلوم والتكنولوجيا','JUST'],yu:['جامعة اليرموك','Yarmouk University'],mutah:['جامعة مؤتة','Mutah University'],bau:['جامعة البلقاء التطبيقية','Al-Balqa Applied University'],gju:['الجامعة الألمانية الأردنية','German Jordanian University'],asu:['جامعة العلوم التطبيقية','Applied Science University'],aau:['جامعة عمان الأهلية','Al-Ahliyya Amman University'],'aau-arab':['جامعة عمان العربية','Amman Arab University'],zuj:['جامعة الزيتونة','Al-Zaytoonah University'],uop:['جامعة البترا','University of Petra'],iu:['جامعة الإسراء','Isra University'],pu:['جامعة فيلادلفيا','Philadelphia University'],zu:['جامعة الزرقاء','Zarqa University'],meu:['جامعة الشرق الأوسط','Middle East University'],jpu:['جامعة جرش','Jerash University'],jadara:['جامعة جدارا','Jadara University'],aum:['الجامعة الأمريكية في مادبا','American University of Madaba'],aut:['جامعة العقبة للتكنولوجيا','Aqaba University of Technology']};
function format(d,uid,lang='ar',now=Date.now()){
 if(!uid||!d||d.recipientUid!==uid)return null;
 const ar=lang!=='en',L=(a,b)=>ar?a:b;
 let title,body,tag,url,kind,newsId;
 if(d.type==='universityNews'){
  if(!ids.has(d.uni)||!id(d.newsId,100))return null;
  kind='news';newsId=d.newsId;title=clean(d.title)||L('خبر جديد من جامعتك','New university news');
  body=L('أخبار كلية الصيدلة','Faculty of Pharmacy news')+' · '+names[d.uni][ar?0:1];tag='jp-news-'+d.newsId;
  url='/?jpNews='+encodeURIComponent(d.newsId)+'#academy-'+d.uni;
 }else if(d.type==='dose'){
  const at=Number(d.at);if(!Number.isFinite(at)||at<=0||at>now+120000||now-at>600000)return null;
  kind='dose';title=L('حان موعد جرعتك','Time for your dose');body=L('افتح المنبّهات لمراجعة جرعاتك','Open reminders to review your doses');tag='jp-dose-'+at;url='/#reminders';
 }else if(!d.type||d.type==='chat'){
  if(!id(d.chatId))return null;
  kind='chat';title=L('رسالة جديدة من المحادثة','New chat message');body=L('افتح Jo Pharma لقراءة الرسالة','Open Jo Pharma to read it');tag='chat-'+d.chatId;url='/#chats/'+encodeURIComponent(d.chatId);
 }else{return null}
 const data={jpNotification:true,uid,kind,url,...(newsId?{newsId,uni:d.uni}:{}),...(kind==='chat'?{chatId:d.chatId}:{}),...(kind==='dose'?{at:Number(d.at)}:{})};
 return {kind,title,body,tag,url,data,options:{body,tag,data,icon:'/icon-192.png',badge:'/favicon-48.png',dir:ar?'rtl':'ltr',lang:ar?'ar':'en',renotify:false}};
}
root.JPNotificationFormat={format,clean,ids,id};
})(typeof self!=='undefined'?self:globalThis);
