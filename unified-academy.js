/* =====================================================================
   Jo Pharma v7 — jp-academy.js  (المرحلة الخامسة)
   23) Jo Pharma Academy   24) حالات سريرية تفاعلية   25) محاكاة الصيدلية (حوار متفرّع)
   26) بطاقات الأدوية بالمراجعة المتباعدة (SM-2)
   المحتوى: data/academy/*.json (قابل للتحديث دون تعديل الواجهة)
   البطاقات تُبنى من بيانات Jo Pharma الحقيقية (المادة الفعالة، الأسماء التجارية المسجّلة، التصنيف، الاستخدام، رمز ATC).
   التقدّم: محلياً + users/{uid}/academy/progress عند تسجيل الدخول.
   ===================================================================== */
(function () {
  'use strict';
  var C = function () { return {esc:function(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));},icon:function(){return '';},uidKey:function(){return window.jpConnectFB?.auth?.currentUser?.uid||'guest';},lsGet:function(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}},lsSet:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},user:function(){return window.jpConnectFB?.auth?.currentUser;},fb:function(){return window.jpConnectFB;}}; };
  var L = function (a, e) { return document.documentElement.lang !== 'en' ? a : e; };
  var LA = function (arr) { return arr ? L(arr[0] != null ? arr[0] : arr.ar, arr[1] != null ? arr[1] : arr.en) : ''; };
  var LO = function (o) { return o ? L(o.ar, o.en) : ''; };
  var esc = function (s) { return C().esc(s); };
  var ic = function (n, c) { return C().icon(n, c); };
  var V = function () { return document.documentElement.dataset.build || '1'; };
  var DATA = { cases: null, sim: null }, deck = null;

  /* ---------- التقدّم ---------- */
  var PK = function () { return 'jp_academy:' + C().uidKey(); };
  function prog() { var p = C().lsGet(PK(), null); p = p && typeof p === 'object' ? p : {}; p.cards = p.cards || {}; p.cases = p.cases || {}; p.sim = p.sim || {}; return p; }
  function saveProg(p) {p.updated=Date.now();C().lsSet(PK(),p);window.JPUnifiedSync?.pushAcademy('progress',p);}
  function pull() {window.JPUnifiedSync?.pullAcademy('progress',PK(),draw);}
  /* ---------- SM-2 مبسّط ---------- */
  var DAY = 864e5;
  function review(card, q) { // q: 0 صعبة (أعد) / 3 متوسطة / 5 سهلة
    var c = Object.assign({ ef: 2.5, n: 0, iv: 0, due: 0 }, card);
    if (q < 3) { c.n = 0; c.iv = 0; c.due = Date.now() + 10 * 6e4; }
    else {
      c.n += 1; c.iv = c.n === 1 ? 1 : c.n === 2 ? 3 : Math.round(c.iv * c.ef);
      c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
      c.due = Date.now() + c.iv * DAY;
    }
    c.last = Date.now(); c.q = q;
    return c;
  }

  /* ---------- بناء البطاقات من البيانات الحقيقية ---------- */
  function buildDeck() {
    if (deck && deck.length) return deck;
    var meds = (window.jpUnifiedMeds && window.jpUnifiedMeds()) || [], by = new Map();
    meds.forEach(function (m) {
      var a = String(m.active || '').trim(); if (!a || a.length > 40 || /[+\/,]/.test(a) || !m.category || !m.indication) return;
      var k = a.toLowerCase(), x = by.get(k);
      if (!x) { x = { id: 'a:' + k, ing: a, brands: [], cat: m.category, ind: m.indication, atc: m.atc || '', n: 0 }; by.set(k, x); }
      x.n++; var b = String(m.name || '').split(/\s+/)[0]; if (b && x.brands.indexOf(b) < 0 && x.brands.length < 6) x.brands.push(b);
      if (!x.atc && m.atc) x.atc = m.atc;
    });
    deck = Array.from(by.values()).filter(function (x) { return x.n >= 2; }).sort(function (a, b) { return b.n - a.n; });
    return deck;
  }

  function load(name) {
    if (DATA[name]) return Promise.resolve(DATA[name]);
    return fetch('/data/academy/' + name + '.json?v=' + V()).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { DATA[name] = j; return j; });
  }

  /* ---------- الواجهات ---------- */
  var view = { tab: 'home', cat: '', card: null, flip: false, ci: null, ans: null, sim: null };
  function el() { return document.getElementById('jp-expanded'); }
  function sub() { return el() && !document.getElementById('students').classList.contains('hidden') ? view.tab : null; }
  function tabs(t) {
    return '<div class="ds-tabs" role="tablist">' + [['home', 'نظرة عامة', 'Overview'], ['cards', 'البطاقات', 'Flashcards'], ['cases', 'حالات سريرية', 'Clinical cases'], ['sim', 'محاكاة الصيدلية', 'Pharmacy simulation']].map(function (x) {
      return '<button type="button" role="tab" aria-selected="' + (t === x[0]) + '" data-ac-tab="' + x[0] + '">' + L(x[1], x[2]) + '</button>'; }).join('') + '</div>';
  }
  function draft(rv) { return '<p class="ds-alert ds-alert--info" style="display:block"><b>' + L('محتوى تعليمي', 'Educational content') + '</b>' + esc(rv ? LO(rv) : L('محاكاة تعليمية وليست خدمة تشخيص أو وصف علاج لمرضى حقيقيين. المحتوى بانتظار مراجعة صيدلاني مرخّص.', 'An educational simulation, not a diagnosis or treatment service for real patients. Content is pending review by a licensed pharmacist.')) + '</p>'; }

  function summary() {
    var p = prog(), d = buildDeck(), now = Date.now(), seen = 0, due = 0;
    d.forEach(function (c) { var s = p.cards[c.id]; if (s) { seen++; if (s.due <= now) due++; } });
    var cs = Object.keys(p.cases).length, ok = Object.keys(p.cases).filter(function (k) { return p.cases[k].ok; }).length;
    return { seen: seen, due: due, total: d.length, cases: cs, casesOk: ok, sims: Object.keys(p.sim).length,
      ar: seen ? 'راجعت ' + seen + ' بطاقة' + (due ? '، و' + due + ' مستحقة للمراجعة اليوم' : '') + '. حللت ' + cs + ' حالة سريرية.' : 'ابدأ ببطاقات الأدوية أو حالة سريرية قصيرة.',
      en: seen ? 'Reviewed ' + seen + ' cards' + (due ? ', ' + due + ' due today' : '') + '. Solved ' + cs + ' clinical cases.' : 'Start with drug flashcards or a short clinical case.' };
  }

  function drawHome() {
    var s = summary();
    return '<div class="ds-grid2"><div class="ds-card"><b>' + L('بطاقات الأدوية', 'Flashcards') + '</b><p class="ds-muted ds-small" style="margin:4px 0 8px">' + s.seen + ' / ' + s.total + ' · ' + L('مستحقة: ', 'Due: ') + s.due + '</p><div class="ds-meter"><i style="width:' + (s.total ? Math.round(s.seen / s.total * 100) : 0) + '%"></i></div><button type="button" class="ds-btn ds-btn--sm" style="margin-top:10px" data-ac-tab="cards">' + L('ابدأ المراجعة', 'Start review') + '</button></div>' +
      '<div class="ds-card"><b>' + L('الحالات السريرية', 'Clinical cases') + '</b><p class="ds-muted ds-small" style="margin:4px 0 8px">' + L('محلولة: ', 'Solved: ') + s.cases + ' · ' + L('صحيحة من أول مرة: ', 'Correct first time: ') + s.casesOk + '</p><button type="button" class="ds-btn ds-btn--sm" data-ac-tab="cases">' + L('حل حالة', 'Solve a case') + '</button></div></div>' +
      '<div class="ds-card"><b>' + L('محاكاة العمل في الصيدلية', 'Pharmacy practice simulation') + '</b><p class="ds-muted ds-small" style="margin:4px 0 8px">' + L('حوار متفرّع مع مريض افتراضي، وتقييم في ستة محاور: جمع المعلومات، علامات الخطر، التداخلات، التواصل، الإحالة، والإرشاد.', 'A branching conversation with a virtual patient, scored on six skills: information gathering, red flags, interactions, communication, referral and counselling.') + '</p><button type="button" class="ds-btn ds-btn--sm" data-ac-tab="sim">' + L('ابدأ المحاكاة', 'Start simulation') + '</button></div>' +
      '<div class="ds-card"><b>' + L('تدريب سريع (من النسخة السابقة)', 'Quick practice (existing)') + '</b><p class="ds-muted ds-small" style="margin:4px 0 8px">' + L('الحالات السريرية القديمة والحاسبات الصيدلانية متاحة في الأكاديمية.', 'Existing clinical cases and pharmacy calculators remain available in the Academy.') + '</p><button type="button" class="ds-btn ds-btn--sec ds-btn--sm" data-go="students">' + L('فتح', 'Open') + '</button></div>';
  }

  function drawCards() {
    var d = buildDeck(), p = prog(), now = Date.now();
    if (!d.length) return '<div class="ds-state"><span class="ds-spin"></span><p>' + L('جارٍ تجهيز البطاقات…', 'Preparing cards…') + '</p></div>';
    var cats = Array.from(new Set(d.map(function (c) { return c.cat; }))).sort();
    var pool = d.filter(function (c) { return !view.cat || c.cat === view.cat; });
    var q = (view.q || '').trim().toLowerCase();
    if (q) pool = pool.filter(function (c) { return (c.ing + ' ' + c.brands.join(' ') + ' ' + c.cat).toLowerCase().indexOf(q) >= 0; });
    var due = pool.filter(function (c) { var s = p.cards[c.id]; return s && s.due <= now; }), fresh = pool.filter(function (c) { return !p.cards[c.id]; });
    var cur = view.card && pool.find(function (c) { return c.id === view.card; }) || due[0] || fresh[0] || null;
    view.card = cur ? cur.id : null;
    var h = '<div class="ds-row" style="margin-bottom:10px"><label class="ds-field" style="flex:1;margin:0"><span class="ds-sr">' + L('التصنيف', 'Category') + '</span><select data-ac-cat class="ds-input"><option value="">' + L('كل التصنيفات', 'All categories') + ' (' + d.length + ')</option>' +
      cats.map(function (c) { return '<option value="' + esc(c) + '"' + (c === view.cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="ds-field" style="flex:1;margin:0"><span class="ds-sr">' + L('بحث في البطاقات', 'Search cards') + '</span><input class="ds-input" type="search" data-ac-q placeholder="' + L('ابحث بمادة أو اسم تجاري', 'Search ingredient or brand') + '" value="' + esc(view.q || '') + '"></label></div>' +
      '<p class="ds-muted ds-small">' + L('مستحقة: ', 'Due: ') + due.length + ' · ' + L('جديدة: ', 'New: ') + fresh.length + ' · ' + L('في هذا الاختيار: ', 'In this selection: ') + pool.length + '</p>';
    if (!cur) return h + '<div class="ds-state">' + ic('check') + '<h2>' + L('لا توجد بطاقات مستحقة الآن', 'No cards due right now') + '</h2><p>' + L('عد لاحقاً أو اختر تصنيفاً آخر.', 'Come back later or pick another category.') + '</p></div>';
    var s = p.cards[cur.id];
    h += '<div class="ds-card jp-flash" aria-live="polite"><span class="ds-badge">' + esc(cur.cat) + '</span><p class="front" dir="ltr" style="margin:12px 0 4px">' + esc(cur.ing) + '</p><p class="ds-muted ds-small">' + L('ما الاستخدام والأسماء التجارية في الأردن؟', 'What is it used for, and its brand names in Jordan?') + '</p>' +
      (view.flip ? '<div style="text-align:start;width:100%;margin-top:10px"><p><b>' + L('الاستخدام: ', 'Use: ') + '</b><span dir="auto">' + esc(cur.ind) + '</span></p><p><b>' + L('أسماء تجارية مسجّلة: ', 'Registered brands: ') + '</b><span dir="ltr">' + esc(cur.brands.join(', ')) + '</span></p>' +
        (cur.atc ? '<p><b>ATC: </b><span dir="ltr">' + esc(cur.atc) + '</span></p>' : '') + '<p class="ds-hint">' + L('من بيانات Jo Pharma وسجل المؤسسة العامة للغذاء والدواء. للتفاصيل افتح صفحة الدواء.', 'From Jo Pharma data and the JFDA register. Open the medicine page for details.') + '</p></div>' : '') + '</div>';
    h += view.flip ? '<div class="ds-row" style="justify-content:center"><button type="button" class="ds-btn ds-btn--danger" data-ac-g="0">' + L('صعبة — أعدها', 'Hard — again') + '</button><button type="button" class="ds-btn ds-btn--sec" data-ac-g="3">' + L('متوسطة', 'Good') + '</button><button type="button" class="ds-btn" data-ac-g="5">' + L('سهلة', 'Easy') + '</button></div>'
      : '<button type="button" class="ds-btn ds-btn--block" data-ac-flip>' + L('اعرض الإجابة', 'Show answer') + '</button>';
    if (s) h += '<p class="ds-hint" style="text-align:center">' + L('آخر مراجعة: ', 'Last review: ') + new Date(s.last).toLocaleDateString() + ' · ' + L('الفاصل الحالي: ', 'Interval: ') + s.iv + L(' يوم', ' day(s)') + '</p>';
    return h;
  }

  function drawCases() {
    var d = DATA.cases; if (!d) { load('cases').then(draw).catch(function () { var e = el(); e && (e.querySelector('[data-ac-body]').innerHTML = errBox()); }); return loadingBox(); }
    var p = prog(), lv = view.lv || 0, sp = view.sp || '';
    var list = d.cases.filter(function (c) { return (!lv || c.level === lv) && (!sp || c.spec === sp); });
    if (view.ci) { var c = d.cases.find(function (x) { return x.id === view.ci; }); if (c) return caseView(c); }
    var specs = Array.from(new Map(d.cases.map(function (c) { return [c.spec, c.specN]; })).entries());
    return draft(d.review) + '<div class="ds-row" style="margin-bottom:10px"><select class="ds-input" style="flex:1" data-ac-lv aria-label="' + L('المستوى', 'Level') + '"><option value="0">' + L('كل المستويات', 'All levels') + '</option><option value="1"' + (lv === 1 ? ' selected' : '') + '>' + L('مبتدئ', 'Beginner') + '</option><option value="2"' + (lv === 2 ? ' selected' : '') + '>' + L('متوسط', 'Intermediate') + '</option><option value="3"' + (lv === 3 ? ' selected' : '') + '>' + L('متقدم', 'Advanced') + '</option></select>' +
      '<select class="ds-input" style="flex:1" data-ac-sp aria-label="' + L('التخصص', 'Specialty') + '"><option value="">' + L('كل التخصصات', 'All specialties') + '</option>' + specs.map(function (e) { return '<option value="' + e[0] + '"' + (sp === e[0] ? ' selected' : '') + '>' + esc(LA(e[1])) + '</option>'; }).join('') + '</select></div>' +
      (list.length ? '<ul class="ds-list">' + list.map(function (c) {
        var r = p.cases[c.id];
        return '<li><span class="grow"><span class="t">' + esc(LO(c.complaint).slice(0, 70)) + '…</span><span class="s">' + esc(LA(c.specN)) + ' · ' + [L('مبتدئ', 'Beginner'), L('متوسط', 'Intermediate'), L('متقدم', 'Advanced')][c.level - 1] + '</span></span>' +
          (r ? '<span class="ds-badge ds-badge--' + (r.ok ? 'ok' : 'warn') + '">' + (r.ok ? L('صحيحة', 'Correct') : L('راجعها', 'Revisit')) + '</span>' : '') + '<button type="button" class="ds-btn ds-btn--sm ds-btn--sec" data-ac-case="' + c.id + '">' + (r ? L('إعادة', 'Retry') : L('ابدأ', 'Start')) + '</button></li>'; }).join('') + '</ul>'
        : '<div class="ds-state"><p>' + L('لا توجد حالات بهذا الاختيار.', 'No cases for this selection.') + '</p></div>');
  }
  function caseView(c) {
    var a = view.ans, order = view.order || (view.order = c.opts.map(function (_, i) { return i; }).sort(function () { return Math.random() - 0.5; }));
    var h = '<button type="button" class="ds-link" data-ac-back>' + L('→ كل الحالات', '← All cases') + '</button>' +
      '<div class="ds-card"><span class="ds-badge">' + esc(LA(c.specN)) + '</span><h2 style="font-size:1.125rem;margin:8px 0">' + esc(LO(c.patient)) + '</h2>' +
      '<table class="ds-table"><tbody><tr><th scope="row">' + L('الشكوى', 'Complaint') + '</th><td>' + esc(LO(c.complaint)) + '</td></tr><tr><th scope="row">' + L('التاريخ المرضي', 'History') + '</th><td>' + esc(LO(c.history)) + '</td></tr><tr><th scope="row">' + L('الأدوية الحالية', 'Current medicines') + '</th><td>' + esc(LO(c.meds)) + '</td></tr></tbody></table>' +
      '<h3 style="font-size:1rem;margin:14px 0 6px">' + esc(LO(c.q)) + '</h3>' + order.map(function (i) {
        var o = c.opts[i], cls = a == null ? '' : o.ok ? ' ok' : a === i ? ' bad' : '';
        return '<button type="button" class="jp-opt' + cls + '" data-ac-ans="' + i + '"' + (a != null ? ' disabled' : '') + ' aria-pressed="' + (a === i) + '">' + esc(LO(o)) + (a != null && (o.ok || a === i) ? '<span class="why">' + (o.ok ? L('الإجابة الصحيحة', 'Correct answer') : esc(LO(o.why))) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    if (a != null) h += '<div class="ds-alert ds-alert--' + (c.opts[a].ok ? 'ok' : 'warn') + '" role="status"><span><b>' + (c.opts[a].ok ? L('أحسنت', 'Well done') : L('ليست الإجابة الأفضل', 'Not the best answer')) + '</b>' + esc(LO(c.explain)) + '<br><small class="ds-muted">' + L('المرجع: ', 'Reference: ') + esc(c.src) + '</small></span></div>' +
      '<div class="ds-row"><button type="button" class="ds-btn" data-ac-next>' + L('الحالة التالية', 'Next case') + '</button></div>';
    return h;
  }

  function drawSim() {
    var d = DATA.sim; if (!d) { load('sim').then(draw).catch(function () { var e = el(); e && (e.querySelector('[data-ac-body]').innerHTML = errBox()); }); return loadingBox(); }
    var p = prog(), S = view.sim;
    if (!S) return draft() + '<ul class="ds-list">' + d.scenarios.map(function (s) { var r = p.sim[s.id];
      return '<li><span class="grow"><span class="t">' + esc(LA(s.title)) + '</span><span class="s">' + (r ? L('آخر نتيجة: ', 'Last score: ') + r.pct + '%' : L('لم تُجرَّب بعد', 'Not tried yet')) + '</span></span><button type="button" class="ds-btn ds-btn--sm" data-ac-sim="' + s.id + '">' + L('ابدأ', 'Start') + '</button></li>'; }).join('') + '</ul>';
    var sc = d.scenarios.find(function (x) { return x.id === S.id; }), node = sc.nodes[S.node];
    var h = '<button type="button" class="ds-link" data-ac-simexit>' + L('→ كل السيناريوهات', '← All scenarios') + '</button><div class="ds-card"><h2 style="font-size:1.0625rem;margin:0 0 10px">' + esc(LA(sc.title)) + '</h2>';
    S.log.forEach(function (x) { h += '<div class="jc2-msg' + (x.me ? ' mine' : '') + '" style="max-width:90%;margin:6px 0"><span dir="auto">' + esc(x.t) + '</span></div>'; });
    if (node.say && (!S.log.length || S.log[S.log.length - 1].t !== LA(node.say))) { S.log.push({ t: LA(node.say) }); h += '<div class="jc2-msg" style="max-width:90%;margin:6px 0"><span dir="auto">' + esc(LA(node.say)) + '</span></div>'; }
    if (node.end) {
      /* الحد الأعلى لكل محور = مجموع نقاط أفضل مسار في السيناريو */
      var best = (function dfs(id, seen) { var n = sc.nodes[id]; if (!n || n.end || seen[id]) return { t: 0, d: {} }; seen[id] = 1; var top = { t: -1e9, d: {} };
        n.ch.forEach(function (c) { var r = dfs(c.go, Object.assign({}, seen)), d = Object.assign({}, r.d), t = r.t; Object.keys(c.s || {}).forEach(function (k) { d[k] = (d[k] || 0) + c.s[k]; t += c.s[k]; }); if (t > top.t) top = { t: t, d: d }; }); return top; })(sc.start, {});
      var max = best.d;
      var tot = 0, got = 0;
      h += '</div><div class="ds-card" role="status"><h2 style="font-size:1.0625rem;margin:0 0 8px">' + L('التقييم', 'Assessment') + '</h2><p>' + esc(LA(node.fb)) + '</p><table class="ds-table"><tbody>' + Object.keys(d.dims).map(function (k) {
        var v = Math.max(0, S.score[k] || 0), m = Math.max(1, max[k] || 0); tot += m; got += Math.min(v, m);
        return '<tr><th scope="row">' + esc(LA(d.dims[k])) + '</th><td style="width:50%"><div class="ds-meter" role="img" aria-label="' + Math.round(Math.min(v, m) / m * 100) + '%"><i style="width:' + Math.round(Math.min(v, m) / m * 100) + '%"></i></div></td></tr>'; }).join('') + '</tbody></table>';
      var pct = Math.round(got / tot * 100);
      if (!S.saved) { S.saved = 1; var pp = prog(); pp.sim[sc.id] = { pct: pct, at: Date.now(), end: S.node }; saveProg(pp); }
      h += '<p><b>' + L('النتيجة: ', 'Score: ') + pct + '%</b></p><div class="ds-row"><button type="button" class="ds-btn" data-ac-sim="' + sc.id + '">' + L('أعد المحاولة', 'Try again') + '</button><button type="button" class="ds-btn ds-btn--sec" data-ac-simexit>' + L('سيناريو آخر', 'Another scenario') + '</button></div></div>';
      return h;
    }
    h += '<p class="ds-small ds-muted" style="margin-top:12px">' + L('ماذا تفعل؟', 'What do you do?') + '</p>' + node.ch.map(function (c, i) { return '<button type="button" class="jp-opt" data-ac-ch="' + i + '">' + esc(LA(c.t)) + '</button>'; }).join('') + '</div>';
    return h;
  }

  function loadingBox() { return '<div class="ds-skel ds-skel--card"></div><div class="ds-skel ds-skel--row"></div><div class="ds-skel ds-skel--row"></div>'; }
  function errBox() { return '<div class="ds-state ds-state--error">' + ic('alert') + '<h2>' + L('تعذّر تحميل المحتوى', 'Could not load the content') + '</h2><p>' + L('تحقق من الاتصال ثم أعد المحاولة.', 'Check your connection and try again.') + '</p><button type="button" class="ds-btn" data-ac-retry>' + L('إعادة المحاولة', 'Try again') + '</button></div>'; }

  function draw() {
    var e = el(); if (!e || e.classList.contains('hidden')) return;
    var t = sub() || 'home'; view.tab = t; pull();
    var body = t === 'cards' ? drawCards() : t === 'cases' ? drawCases() : t === 'sim' ? drawSim() : drawHome();
    e.innerHTML = '<div class="jp-page"><h1>Jo Pharma Academy</h1><p class="lead">' + L('تعلّم عملي لطلاب الصيدلة والصيادلة: بطاقات أدوية من بيانات حقيقية، حالات سريرية، ومحاكاة لصرف الدواء والإرشاد.', 'Practical learning for pharmacy students and pharmacists: drug cards from real data, clinical cases and a dispensing/counselling simulation.') + '</p>' + tabs(t) + '<div data-ac-body>' + body + '</div></div>';
  }
  function go(t) { view.tab=t; draw(); }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('#jp-expanded button'); if (!b) return;
    var d = b.dataset, p;
    if (d.acTab) { view.ci = null; view.ans = null; view.sim = null; go(d.acTab); }
    else if (b.hasAttribute('data-ac-flip')) { view.flip = true; draw(); var g = el().querySelector('[data-ac-g="3"]'); g && g.focus(); }
    else if (d.acG != null) { p = prog(); p.cards[view.card] = review(p.cards[view.card], +d.acG); saveProg(p); view.flip = false; view.card = null; draw(); var f = el().querySelector('[data-ac-flip]'); f && f.focus(); }
    else if (d.acCase) { view.ci = d.acCase; view.ans = null; view.order = null; draw(); }
    else if (d.acAns != null) { var c = DATA.cases.cases.find(function (x) { return x.id === view.ci; }); view.ans = +d.acAns; p = prog(); if (!p.cases[c.id]) p.cases[c.id] = { ok: !!c.opts[view.ans].ok, at: Date.now(), tries: 1 }; else p.cases[c.id].tries++; saveProg(p); draw(); }
    else if (b.hasAttribute('data-ac-back')) { view.ci = null; view.ans = null; draw(); }
    else if (b.hasAttribute('data-ac-next')) { var cs = DATA.cases.cases, i = cs.findIndex(function (x) { return x.id === view.ci; }); view.ci = cs[(i + 1) % cs.length].id; view.ans = null; view.order = null; draw(); }
    else if (d.acSim) { var sc = DATA.sim.scenarios.find(function (x) { return x.id === d.acSim; }); view.sim = { id: sc.id, node: sc.start, score: {}, log: [] }; draw(); }
    else if (d.acCh != null) { var S = view.sim, s2 = DATA.sim.scenarios.find(function (x) { return x.id === S.id; }), ch = s2.nodes[S.node].ch[+d.acCh]; S.log.push({ t: LA(ch.t), me: 1 }); Object.keys(ch.s || {}).forEach(function (k) { S.score[k] = (S.score[k] || 0) + ch.s[k]; }); S.node = ch.go; draw(); }
    else if (b.hasAttribute('data-ac-simexit')) { view.sim = null; draw(); }
    else if (b.hasAttribute('data-ac-retry')) { draw(); }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t.closest || !t.closest('#jp-expanded')) return;
    if (t.matches('[data-ac-cat]')) { view.cat = t.value; view.card = null; view.flip = false; draw(); }
    else if (t.matches('[data-ac-lv]')) { view.lv = +t.value; draw(); }
    else if (t.matches('[data-ac-sp]')) { view.sp = t.value; draw(); }
  });
  var qT = 0;
  document.addEventListener('input', function (ev) { var t = ev.target; if (!t.matches || !t.matches('#jp-expanded [data-ac-q]')) return; clearTimeout(qT); qT = setTimeout(function () { view.q = t.value; view.card = null; view.flip = false; draw(); var i = el().querySelector('[data-ac-q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
  function onRoute() { if (sub()) setTimeout(draw, 0); }
  addEventListener('hashchange', onRoute); addEventListener('jp:ready', onRoute);
  new MutationObserver(function () { if (sub()) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  addEventListener('jp-auth-state',()=>{view={tab:'home',cat:'',card:null,flip:false,ci:null,ans:null,sim:null};if(el())draw()});
  window.JPUnifiedAcademy = {summary,review,buildDeck,draw,mount(host){host.replaceChildren();const e=document.createElement('div');e.id='jp-expanded';host.append(e);draw();}};
})();
