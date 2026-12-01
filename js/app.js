/* حلّال — الواجهة */
(function () {
  'use strict';
  const VERSION = '1.5.0';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const APP = $('#app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const Phys = window.HallalPhys, Chem = window.HallalChem, Solver = window.HallalSolver, OCR = window.HallalOCR;

  /* ================= التخزين (كل قسم في ملف لوحده) ================= */
  const KEYS = { history: 'hallal.history.v1', settings: 'hallal.settings.v1', graph: 'hallal.graph.v1', draft: 'hallal.draft.v1' };
  const load = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('المساحة على الجهاز مليانة، امسح شوية من السجل'); return false; } };
  let settings = Object.assign({ decimals: 4, angle: 'rad', theme: 'auto' }, load(KEYS.settings, {}));
  let history_ = load(KEYS.history, []);
  function applySettings() {
    Core.settings.decimals = settings.decimals; Core.settings.angle = settings.angle;
    const dark = settings.theme === 'dark' || (settings.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#111117' : '#4338CA';
  }
  applySettings();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);

  function addHistory(entry) {
    history_ = history_.filter(h => h.raw !== entry.raw || JSON.stringify(h.phys || null) !== JSON.stringify(entry.phys || null));
    history_.unshift(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), fav: false }, entry));
    if (history_.length > 400) { const favs = history_.filter(h => h.fav); history_ = history_.filter(h => !h.fav).slice(0, 400 - favs.length).concat(favs).sort((a, b) => b.ts - a.ts); }
    save(KEYS.history, history_);
  }

  /* ================= أدوات عرض ================= */
  function km(tex, display) {
    try { return katex.renderToString(String(tex || ''), { throwOnError: false, displayMode: !!display, strict: 'ignore', output: 'html', trust: false }); }
    catch (e) { return '<span class="ltr">' + esc(tex) + '</span>'; }
  }
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  const IC = {
    back: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>',
    chev: '<svg class="chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg>',
    cam: '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/></svg>',
    pen: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg>',
    kbd: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h2M11 10h2M15 10h2M8 14h8"/></svg>',
    img: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
    graph: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3v18h18"/><path d="M6 16c3-8 6-8 9-2s4 2 5-4"/></svg>',
    star: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    starOn: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#F5B300" stroke="#F5B300" stroke-width="1.8"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    copy: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
    share: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    edit: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    check: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12l5 5 9-10"/></svg>',
    bulb: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/></svg>',
    undo: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    trash: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    flash: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    x: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>',
    home: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/></svg>',
    offline: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5 9-10"/></svg>'
  };
  const top = (title, extra = '', help = '') => '<div class="top"><button class="iconbtn" data-back aria-label="رجوع">' + IC.back + '</button><h1>' + esc(title) + (help && HallalHelp.screen(help) ? HallalHelp.btn(help) : '') + '</h1>' + extra + '</div>';

  /* ================= التنقل ================= */
  const views = {};
  let current = null, cleanup = null;
  function go(name, params = {}, replace = false) {
    const st = { v: name, p: params };
    if (replace) history.replaceState(st, ''); else history.pushState(st, '');
    render(name, params);
  }
  function render(name, params) {
    if (cleanup) { try { cleanup(); } catch (e) { /* */ } cleanup = null; }
    current = name;
    const v = views[name] || views.home;
    APP.innerHTML = '<div class="view on" id="v-' + name + '"></div>';
    const el = APP.firstChild;
    const r = v(el, params || {});
    if (typeof r === 'function') cleanup = r;
    $$('[data-back]', el).forEach(b => b.onclick = () => { if (history.state && history.length > 1) history.back(); else go('home', {}, true); });
    const tab = { home: 'home', history: 'history', tools: 'tools', settings: 'settings' }[name] || (['math', 'physics', 'chem', 'graph', 'input', 'solution', 'draw', 'review', 'crop', 'formula', 'physcat', 'ptable', 'circuit', 'ctrace'].includes(name) ? 'home' : 'tools');
    $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.go === tab));
    $('#nav').classList.toggle('hidden', name === 'camera' || name === 'crop' || name === 'ctrace');
    window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', (e) => { const st = e.state || { v: 'home', p: {} }; render(st.v, st.p); });
  $$('#nav button').forEach(b => b.onclick = () => { if (current === b.dataset.go) return; go(b.dataset.go); });

  /* ================= الرئيسية ================= */
  views.home = (el) => {
    const recent = history_.slice(0, 3);
    el.innerHTML = `
      <div class="hero"><div class="hrow"><h1>حلّال</h1><span class="pill">${IC.offline} يعمل بدون إنترنت</span></div>
      <p>صوّر، اكتب، أو ارسم — والحل خطوة بخطوة</p></div>
      <div class="inputcard">
        <button class="bigbtn" id="h-cam">${IC.cam} صوّر المسألة</button>
        <div class="grid2">
          <button class="obtn" id="h-draw">${IC.pen} اكتب بإيدك</button>
          <button class="obtn" id="h-kbd">${IC.kbd} لوحة المفاتيح</button>
        </div>
        <div class="quick"><input id="h-q" placeholder="x^2 - 5x + 6 = 0" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="اكتب مسألة"><button id="h-go">حُلّ</button></div>
        <button class="obtn" id="h-gal" style="min-height:44px;font-size:14px">${IC.img} صورة من المعرض</button>
      </div>
      <div class="sec"><h2>اختار المادة</h2><div class="list">
        <button class="item" data-go="math"><span class="ico m ltr" style="font-size:20px">∫</span><span class="tx"><span class="tt">الرياضيات</span><span class="ts">معادلات · تفاضل وتكامل · نهايات · مصفوفات · إحصاء</span></span>${IC.chev}</button>
        <button class="item" data-go="physics"><span class="ico p ltr">F=ma</span><span class="tx"><span class="tt">الفيزياء</span><span class="ts">${Phys.formulas.filter(f => !f.cat.startsWith('كيمياء') && !f.cat.startsWith('هندسة')).length} قانون بالوحدات · حركة · كهربية · موجات</span></span>${IC.chev}</button>
        <button class="item" data-go="chem"><span class="ico c ltr" style="font-size:13px">H₂O</span><span class="tx"><span class="tt">الكيمياء</span><span class="ts">وزن المعادلات · الكتلة المولية · الجدول الدوري</span></span>${IC.chev}</button>
        <button class="item" data-go="graph"><span class="ico g">${IC.graph}</span><span class="tx"><span class="tt">الرسوم البيانية</span><span class="ts">ارسم أي دالة وشوف الأصفار ونقط التقاطع</span></span>${IC.chev}</button>
      </div></div>
      ${recent.length ? `<div class="sec"><h2>آخر الحلول <button data-go="history">الكل</button></h2><div class="list">${recent.map(histItem).join('')}</div></div>` : ''}
      <div class="sec"><p class="note" style="text-align:center">نسخة ${VERSION} · كل بياناتك محفوظة على جهازك بس</p></div>`;
    $('#h-cam', el).onclick = () => go('camera');
    $('#h-draw', el).onclick = () => go('draw');
    $('#h-kbd', el).onclick = () => go('input', {});
    $('#h-gal', el).onclick = pickImage;
    const q = $('#h-q', el);
    const run = () => { if (q.value.trim()) solveAndShow(q.value.trim()); };
    $('#h-go', el).onclick = run;
    q.onkeydown = (e) => { if (e.key === 'Enter') run(); };
    bindGo(el); bindHist(el);
  };
  function bindGo(el) { $$('[data-go]', el).forEach(b => { if (!b.closest('#nav')) b.onclick = () => go(b.dataset.go); }); }
  function histItem(h) {
    const sub = { math: ['m', '∑'], physics: ['p', 'F'], chem: ['c', '⚗'] }[h.subject] || ['m', '∑'];
    return `<button class="item" data-h="${esc(h.id)}"><span class="ico ${sub[0]} ltr">${sub[1]}</span><span class="tx"><span class="tt ltr" style="text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.title || h.raw)}</span><span class="ts">${esc(h.kindAr || '')} · ${timeAgo(h.ts)}</span></span>${h.fav ? IC.starOn : IC.chev}</button>`;
  }
  function bindHist(el) {
    $$('[data-h]', el).forEach(b => b.onclick = () => { const h = history_.find(x => x.id === b.dataset.h); if (!h) return; if (h.phys) go('solution', { phys: h.phys }); else if (h.circuit) go('solution', { circuit: h.circuit }); else go('solution', { input: h.raw }); });
  }
  function timeAgo(ts) {
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return 'دلوقتي'; if (s < 3600) return 'من ' + Math.round(s / 60) + ' دقيقة'; if (s < 86400) return 'من ' + Math.round(s / 3600) + ' ساعة';
    const d = new Date(ts); return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  }

  /* ================= الحل ================= */
  function solveAndShow(raw) { go('solution', { input: raw }); }

  function previewTex(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (Chem.looksChemical(s)) {
      const parts = Core.digitsToLatin(s).split(/->|→|=/);
      if (parts.length === 2) return parts.map(p => p.split(/\s+\+\s+/).map(Chem.fTex).join(' + ')).join(' \\rightarrow ');
      return Chem.fTex(s.replace(/\s+/g, ''));
    }
    let pre = '';
    const cmd = [[/^(?:مشتقة ثانية|المشتقة الثانية)\s*/, '\\frac{d^2}{dx^2}'], [/^(?:مشتقة|مشتقه|المشتقة|اشتق|d\/dx|diff)\s*/i, '\\frac{d}{dx}'], [/^(?:تكامل|كامل|integrate)\s*/i, '\\int '], [/^∫\s*/, '\\int '], [/^(?:حلل|حلّل|تحليل|factor)\s*/i, '\\text{حلّل: }'], [/^(?:فك|expand)\s*/i, '\\text{فك: }'], [/^(?:بسط|بسّط|simplify)\s*/i, '\\text{بسّط: }'], [/^(?:ارسم|plot)\s*/i, '\\text{ارسم: }'], [/^(?:حل|solve)\s*/i, '']];
    for (const [re, t] of cmd) if (re.test(s)) { s = s.replace(re, ''); pre = t; break; }
    let post = '';
    let m;
    if (pre === '\\int ' && (m = /\s*d([a-z])\s*$/.exec(s))) { s = s.slice(0, m.index); post = '\\,d' + m[1]; }
    if (pre === '\\int ' && (m = /^_\{?([^}\s^]+)\}?\s*\^\{?([^}\s]+)\}?\s*/.exec(s))) { pre = '\\int_{' + m[1] + '}^{' + m[2] + '} '; s = s.slice(m[0].length); }
    if ((m = /^(?:lim|نهاية|نها)\s*_?\s*\(?\s*([a-z])\s*(?:->|→)\s*([^)\s]+)\s*\)?\s*/i.exec(s))) { pre = '\\lim_{' + m[1] + '\\to ' + m[2].replace(/Infinity|inf|∞/i, '\\infty') + '} '; s = s.slice(m[0].length); }
    try {
      const n = Core.normalize(s);
      const parts = n.split(/\s*[;\n]\s*|\s*,\s*(?=[^,]*=)/).filter(Boolean);
      const one = (x) => { const c = HallalAlg.splitCmp(x); if (c) { const op = { '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge', '!=': '\\ne' }[c.op]; return Core.tex(Core.parse(c.l)) + ' ' + op + ' ' + Core.tex(Core.parse(c.r)); } return Core.tex(Core.parse(x)); };
      const body = parts.length > 1 && parts.every(p => /=/.test(p)) ? '\\begin{cases}' + parts.map(one).join('\\\\') + '\\end{cases}' : one(n);
      return pre + body + post;
    } catch (e) { return pre ? pre + '\\text{…}' : ''; }
  }

  function texPlain(t) {
    return String(t || '').replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
      .replace(/\\left|\\right|\\,|\\;|\\quad|\\!/g, ' ').replace(/\\cdot/g, '·').replace(/\\times/g, '×').replace(/\\pm/g, '±').replace(/\\le/g, '≤').replace(/\\ge/g, '≥').replace(/\\ne/g, '≠')
      .replace(/\\pi/g, 'π').replace(/\\infty/g, '∞').replace(/\\approx/g, '≈').replace(/\\in/g, '∈').replace(/\\cup/g, '∪').replace(/\\checkmark/g, '✓').replace(/\^\{([^{}]*)\}/g, '^$1').replace(/_\{([^{}]*)\}/g, '$1')
      .replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  }

  let plots = [];
  let cirRef = [];
  /** يعزل الأجزاء اللاتينية/الرياضية جوّه النص العربي عشان الترتيب مايتلخبطش */
  function bidi(t) {
    return esc(t).replace(/([A-Za-z0-9(\[|√∆Δπ−\-+][A-Za-z0-9\s+\-−*/^=().,²³⁴⁵⁶⁷⁸⁹⁰¹√±ΔπθλρΩ<>≤≥′'×÷|&;\[\]]*[A-Za-z0-9)²³⁴⁰¹′\]|])/g, (m) => /[A-Za-z0-9]/.test(m) && /[^0-9\s]/.test(m.trim()) ? '<bdi dir="ltr">' + m + '</bdi>' : m);
  }
  function stepHTML(st, i, gref) {
    let inner = '';
    if (st.t) inner += '<div class="t">' + bidi(st.t) + '</div>';
    if (st.m) inner += '<div class="m ltr">' + km(st.m, false) + '</div>';
    if (st.table) inner += '<div class="tbwrap"' + (st.table.dir === 'ltr' ? ' style="direction:ltr"' : '') + '><table class="tb"' + (st.table.dir === 'ltr' ? ' style="direction:ltr"' : '') + '>' + (st.table.head && st.table.head.some(Boolean) ? '<tr>' + st.table.head.map(hh => '<th>' + esc(hh) + '</th>').join('') + '</tr>' : '') + st.table.rows.map(r => '<tr>' + r.map(c => '<td>' + bidi(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
    if (st.graph) { gref.push(st.graph); inner += '<canvas class="mini" data-g="' + (gref.length - 1) + '"></canvas>'; }
    if (st.circuit) { cirRef.push(st.circuit); inner += '<canvas class="mini" style="height:260px" data-cir="' + (cirRef.length - 1) + '"></canvas>'; }
    if (!inner) return '';
    return '<div class="step">' + (i != null ? '<span class="num">' + (i + 1) + '</span>' : '') + '<div class="body">' + inner + '</div></div>';
  }
  function mountPlots(root, gref) {
    plots = [];
    $$('canvas[data-g]', root).forEach(c => {
      const g = gref[Number(c.dataset.g)];
      const p = new HallalPlot(c, {});
      p.setData({ exprs: g.exprs || [], points: (g.points || []).map(pt => [pt[0], pt[1]]), shade: g.shade || null, mark: g.mark != null ? g.mark : null, labels: g.labels || [] });
      plots.push(p);
    });
  }

  views.solution = (el, p) => {
    cirRef = [];
    let res;
    if (p.phys) res = Phys.solve(p.phys.id, p.phys.u, p.phys.vals);
    else if (p.element) res = Chem.elementInfo(p.element);
    else if (p.circuit) res = HallalCircuit.solve(p.circuit);
    else res = Solver.solve(p.input);
    const raw = p.input || '';
    if (res && res.openGraph) { go('graph', { fns: res.openGraph }, true); return; }
    const gref = [];
    let fav = false;
    if (res && res.ok) {
      const entry = p.phys ? { raw: res.title, title: res.title, phys: p.phys, kindAr: res.kindAr, subject: res.subject } : p.circuit ? { raw: 'circuit:' + JSON.stringify(p.circuit), title: res.title, circuit: p.circuit, kindAr: res.kindAr, subject: 'physics' } : p.element ? null : { raw, kindAr: res.kindAr, subject: res.subject };
      if (entry && !p.fromHist) { addHistory(entry); }
      const key = p.circuit ? 'circuit:' + JSON.stringify(p.circuit) : raw;
      const h = history_.find(x => (p.phys ? JSON.stringify(x.phys) === JSON.stringify(p.phys) : x.raw === key)); fav = !!(h && h.fav);
    }
    const head = top('الحل', res && res.ok && !p.element ? '<button class="iconbtn" id="s-fav" aria-label="مفضلة">' + (fav ? IC.starOn : IC.star) + '</button>' : '');
    if (!res || !res.ok) {
      el.innerHTML = head + '<div class="pad">' + (raw ? '<div class="card problem ltr">' + km(previewTex(raw) || '\\text{' + raw.replace(/[{}\\]/g, '') + '}', true) + '</div>' : '') +
        '<div class="err">' + esc((res && res.error) || 'مش قادر أحل المسألة دي') + '</div>' +
        '<div class="subh">جرّب:</div><div class="list">' +
        ['اتأكد من علامة الضرب بين القوسين: 2(x+1) أو (x+1)(x-2)', 'الأسس بـ ^ : x^2', 'الكسور بين أقواس: (x+1)/(x-2)', 'المشتقة: اكتب "مشتقة" قبل الدالة، والتكامل: ∫ … dx'].map(t => '<div class="item"><span class="tx"><span class="ts" style="white-space:normal">' + esc(t) + '</span></span></div>').join('') +
        '</div><div style="height:12px"></div><button class="primary" id="s-edit">' + IC.edit + ' عدّل المسألة</button></div>';
      $('#s-edit', el).onclick = () => p.circuit ? go('circuit', { c: p.circuit }) : go('input', { text: raw });
      return;
    }
    let mi = 0;
    const methods = res.methods || [];
    el.innerHTML = head + `<div class="pad">
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><span class="badge">${esc(res.kindAr || '')}</span>${res.title ? '<span class="badge" style="background:var(--soft);color:var(--ink2)">' + esc(res.title) + '</span>' : ''}</div>
      <div class="card problem ltr">${km('\\displaystyle ' + (res.inputTex || previewTex(raw)), false)}</div>
      ${res.answer && res.answer.length ? `<div class="answer"><div class="lbl">${IC.check} الإجابة</div>${res.answer.map(a => '<div class="ans ltr">' + km('\\displaystyle ' + a, false) + '</div>').join('')}</div>` : ''}
      ${res.extra ? '<div class="steps" style="margin-bottom:12px">' + res.extra.map(s => stepHTML(s, null, gref)).join('') + '</div>' : ''}
      ${methods.length ? `<div class="subh">طرق الحل (${methods.length})</div><div class="mtabs" id="s-mt">${methods.map((m, i) => '<button class="mtab' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' + esc(m.name) + '</button>').join('')}</div><div class="mhead" id="s-mh"></div><div class="steps" id="s-steps"></div>` : ''}
      ${res.check && res.check.length ? '<div class="subh">التحقق من الحل</div><div class="steps check">' + res.check.map(s => stepHTML(s, null, gref)).join('') + '</div>' : ''}
      <div id="s-stoich"></div>
      ${res.graph && !methods.some(m => m.steps.some(s => s.graph)) ? '<div class="subh">الرسم البياني</div><div id="s-graph"></div>' : ''}
      ${res.tips && res.tips.length ? `<div class="tips"><h3>${IC.bulb} نصائح لمسائل زي دي</h3><ul>${res.tips.map(t => '<li>' + bidi(t) + '</li>').join('')}</ul></div>` : ''}
      ${res.similar && res.similar.length ? `<div class="subh">مسائل مشابهة للتدريب</div><div class="chips">${res.similar.map(s => '<button class="chip" data-sim="' + esc(s) + '">' + km(previewTex(s) || s, false) + '</button>').join('')}</div>` : ''}
      <div class="actions">
        <button class="secondary" id="s-copy">${IC.copy} نسخ</button>
        <button class="secondary" id="s-share">${IC.share} مشاركة</button>
        <button class="secondary" id="s-edit">${IC.edit} تعديل</button>
      </div>
      <div style="height:14px"></div>
    </div>`;
    const drawMethod = () => {
      const box = $('#s-steps', el); if (!box) return;
      const mh = $('#s-mh', el); if (mh) { const nm = methods[mi].name; mh.innerHTML = HallalHelp.method(nm) ? '<span>إزاي الطريقة دي بتشتغل؟</span>' + HallalHelp.btn(nm, 'm') : ''; mh.style.display = HallalHelp.method(nm) ? '' : 'none'; }
      const g2 = [];
      let k = 0;
      box.innerHTML = methods[mi].steps.map(s => { const h = stepHTML(s, (s.t || s.m) && !s.graph ? k : null, g2); if ((s.t || s.m) && !s.graph) k++; return h; }).join('');
      mountPlots(box, g2);
      $$('canvas[data-cir]', box).forEach(cv => drawCircuit(cv, cirRef[Number(cv.dataset.cir)]));
    };
    $$('#s-mt .mtab', el).forEach(b => b.onclick = () => { mi = Number(b.dataset.i); $$('#s-mt .mtab', el).forEach(x => x.classList.toggle('on', x === b)); drawMethod(); });
    drawMethod();
    if (res.graph && $('#s-graph', el)) {
      const g = res.graph;
      $('#s-graph', el).innerHTML = '<canvas class="mini" data-g="0" style="height:260px"></canvas><button class="secondary" id="s-og" style="margin-top:8px">' + IC.graph + ' افتح في شاشة الرسم</button>';
      const exprs = (g.exprs || []).filter(e => typeof e === 'string');
      mountPlots($('#s-graph', el), [g]);
      $('#s-og', el).onclick = () => go('graph', { fns: exprs.length ? exprs : [] });
    }
    $$('.check canvas[data-g]', el).length && mountPlots($('.check', el), gref);
    $$('[data-sim]', el).forEach(b => b.onclick = () => solveAndShow(b.dataset.sim));
    const favB = $('#s-fav', el);
    if (favB) favB.onclick = () => {
      const key = p.circuit ? 'circuit:' + JSON.stringify(p.circuit) : raw;
      const h = history_.find(x => (p.phys ? JSON.stringify(x.phys) === JSON.stringify(p.phys) : x.raw === key));
      if (!h) return; h.fav = !h.fav; save(KEYS.history, history_); favB.innerHTML = h.fav ? IC.starOn : IC.star; toast(h.fav ? 'اتضافت للمفضلة' : 'اتشالت من المفضلة');
    };
    const plain = () => (raw || res.title || '') + '\n' + (res.answer || []).map(texPlain).join('\n') + '\n— حلّال';
    $('#s-copy', el).onclick = async () => { try { await navigator.clipboard.writeText(plain()); toast('اتنسخ ✓'); } catch (e) { toast('النسخ مش متاح هنا'); } };
    $('#s-share', el).onclick = async () => { if (navigator.share) { try { await navigator.share({ title: 'حل من حلّال', text: plain() }); } catch (e) { /* */ } } else { try { await navigator.clipboard.writeText(plain()); toast('اتنسخ، الصقه في أي مكان'); } catch (e) { toast('المشاركة مش متاحة'); } } };
    $('#s-edit', el).onclick = () => { if (p.phys) go('formula', { id: p.phys.id, u: p.phys.u, vals: p.phys.vals }); else if (p.circuit) go('circuit', { c: p.circuit }); else go('input', { text: raw }); };
    $$('canvas[data-cir]', el).forEach(cv => drawCircuit(cv, cirRef[Number(cv.dataset.cir)]));
    if (res.reaction) stoichUI($('#s-stoich', el), res.reaction);
  };

  function stoichUI(box, rx) {
    const all = [...rx.L, ...rx.R];
    box.innerHTML = `<div class="subh">حاسبة الكميات (الحسابات الكيميائية)${HallalHelp.btn('stoich')}</div><div class="card">
      <div class="field"><label for="st-s">المادة المعروفة كتلتها</label><select id="st-s" class="ltr">${all.map((f, i) => '<option value="' + i + '">' + esc(f) + '</option>').join('')}</select></div>
      <div class="field"><label for="st-g">الكتلة بالجرام</label><div class="inrow"><input id="st-g" type="number" inputmode="decimal" value="10"></div></div>
      <div id="st-out"></div></div>`;
    const calc = () => {
      const i = Number($('#st-s', box).value), g = Number($('#st-g', box).value);
      if (!isFinite(g) || g <= 0 || !rx.masses[i]) { $('#st-out', box).innerHTML = ''; return; }
      const r = Chem.stoich(rx, i, g);
      $('#st-out', box).innerHTML = '<div class="t" style="font-size:14px;color:var(--ink2)">عدد مولات ' + esc(all[i]) + ' = ' + g + ' ÷ ' + rx.masses[i] + ' = ' + Core.round(r.n0, 4) + ' مول، وبنسبة المعاملات:</div><div class="tbwrap"><table class="tb"><tr><th>المادة</th><th>النسبة</th><th>المولات</th><th>الكتلة (g)</th></tr>' + r.rows.map(x => '<tr>' + x.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
    };
    $('#st-s', box).onchange = calc; $('#st-g', box).oninput = calc; calc();
  }

  /* ================= الإدخال بلوحة المفاتيح ================= */
  const KB = {
    'أساسي': [['7', '8', '9', '÷', '(', ')'], ['4', '5', '6', '×', 'x', 'y'], ['1', '2', '3', '−', '^', '√'], ['0', '.', '=', '+', '⌫', 'مسح']],
    'دوال': [['sin', 'cos', 'tan', 'ln', 'log', 'eˣ'], ['sin⁻¹', 'cos⁻¹', 'tan⁻¹', '|x|', 'n!', 'π'], ['x²', 'x³', '1/x', '∛', ',', ';'], ['←', '→', '<', '>', '≤', '≥']],
    'تفاضل وتكامل': [['مشتقة', 'مشتقة ثانية', '∫', '∫ₐᵇ'], ['lim', 'x→∞', 'dx', 'عند x ='], ['حلل', 'فك', 'بسط', 'ارسم']],
    'حروف': [['a', 'b', 'c', 'n', 't', 'z'], ['i', 'e', '∞', '%', '[', ']'], ['gcd', 'lcm', 'احصاء', 'deg', '°', '→']]
  };
  const KEYMAP = { '÷': '/', '×': '*', '−': '-', '√': 'sqrt(', 'sin': 'sin(', 'cos': 'cos(', 'tan': 'tan(', 'ln': 'ln(', 'log': 'log(', 'eˣ': 'e^(', 'sin⁻¹': 'asin(', 'cos⁻¹': 'acos(', 'tan⁻¹': 'atan(', '|x|': 'abs(', 'n!': '!', 'π': 'pi', 'x²': '^2', 'x³': '^3', '1/x': '1/(', '∛': 'cbrt(', '≤': '<=', '≥': '>=', 'مشتقة': 'مشتقة ', 'مشتقة ثانية': 'مشتقة ثانية ', '∫': '∫ ', '∫ₐᵇ': '∫_0^1 ', 'lim': 'lim x->0 ', 'x→∞': 'x->Infinity ', 'dx': ' dx', 'عند x =': ' عند x = ', 'حلل': 'حلل ', 'فك': 'فك ', 'بسط': 'بسط ', 'ارسم': 'ارسم ', '∞': 'Infinity', 'gcd': 'gcd(', 'lcm': 'lcm(', 'احصاء': 'احصاء ', 'deg': ' deg', '→': ' -> ' };
  const CAT_EX = {
    'chem-balance': { title: 'وزن معادلة كيميائية', ph: 'Fe + O2 -> Fe2O3', ex: ['H2 + O2 -> H2O', 'Fe + O2 -> Fe2O3', 'C3H8 + O2 -> CO2 + H2O', 'Al + HCl -> AlCl3 + H2', 'Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O', 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O', 'Cu + Ag^+ -> Cu^2+ + Ag'] },
    'chem-mass': { title: 'الكتلة المولية', ph: 'H2SO4', ex: ['H2SO4', 'Ca(OH)2', 'CuSO4·5H2O', 'C6H12O6', 'NaHCO3', 'Al2(SO4)3', 'Fe'] },
    'chem-emp': { title: 'الصيغة الأولية من النسب', ph: 'C 40%, H 6.7%, O 53.3%', ex: ['C 40%, H 6.7%, O 53.3%', 'Fe 69.9%, O 30.1%', 'C 85.6%, H 14.4%'] }
  };
  views.input = (el, p) => {
    const ce = CAT_EX[p.cat];
    const cats = Object.keys(Solver.examples);
    let exCat = p.mcat && Solver.examples[p.mcat] ? p.mcat : cats[0];
    let kb = 'أساسي';
    el.innerHTML = top(ce ? ce.title : 'اكتب المسألة') + `<div class="pad">
      <div class="editor">
        <textarea id="i-t" dir="ltr" placeholder="${esc(ce ? ce.ph : 'x^2 - 5x + 6 = 0')}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="المسألة"></textarea>
        <div class="preview ltr" id="i-pv"></div>
      </div>
      ${p.mcat === 'القسمة المطوّلة' ? '<div class="card" style="font-size:14px;color:var(--ink2);margin-top:12px">اكتب «قسمة مطولة» وبعدها القسمة.' + HallalHelp.btn('longdiv') + '</div>' : ''}
      ${ce ? '' : `<div class="kbd"><div class="tabs" id="i-kt">${Object.keys(KB).map(k => '<button class="tab' + (k === kb ? ' on' : '') + '" data-k="' + k + '">' + k + '</button>').join('')}</div><div id="i-keys"></div></div>`}
      <div class="subh">أمثلة</div>
      ${ce ? '' : `<div class="tabs" id="i-ec">${cats.map(c => '<button class="tab' + (c === exCat ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('')}</div>`}
      <div class="chips" id="i-ex"></div>
      <div class="solvebar"><button class="primary" id="i-go">حُلّ خطوة بخطوة</button></div>
    </div>`;
    const ta = $('#i-t', el);
    ta.value = p.text != null ? p.text : (ce ? '' : load(KEYS.draft, ''));
    let caret = ta.value.length;
    const upd = () => {
      const t = ta.value;
      $('#i-pv', el).innerHTML = t.trim() ? km(previewTex(t), true) : '<span class="muted" style="font-size:13px">المعاينة هتظهر هنا</span>';
      $('#i-go', el).disabled = !t.trim();
      if (!ce) save(KEYS.draft, t);
    };
    ta.addEventListener('input', () => { caret = ta.selectionStart; upd(); });
    ta.addEventListener('click', () => { caret = ta.selectionStart; });
    ta.addEventListener('keyup', () => { caret = ta.selectionStart; });
    const ins = (s) => {
      const v = ta.value;
      if (s === '⌫') { if (caret > 0) { ta.value = v.slice(0, caret - 1) + v.slice(caret); caret--; } }
      else if (s === 'مسح') { ta.value = ''; caret = 0; }
      else if (s === '←') caret = Math.max(0, caret - 1);
      else if (s === '→') caret = Math.min(v.length, caret + 1);
      else { const t = KEYMAP[s] != null ? KEYMAP[s] : s; ta.value = v.slice(0, caret) + t + v.slice(caret); caret += t.length; if (/\($/.test(t) && !/^(1\/\(|∫)/.test(t)) { ta.value = ta.value.slice(0, caret) + ')' + ta.value.slice(caret); } }
      try { ta.setSelectionRange(caret, caret); } catch (e) { /* */ }
      upd();
    };
    const drawKeys = () => {
      const box = $('#i-keys', el); if (!box) return;
      const rows = KB[kb];
      const cols = Math.max(...rows.map(r => r.length));
      box.innerHTML = '<div class="keys" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))">' + rows.flat().map(k => '<button class="key' + (/[÷×−+=^]/.test(k) && k.length === 1 ? ' op' : '') + (k.length > 4 ? '" style="font-size:13px' : '') + '" data-key="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>';
      $$('[data-key]', box).forEach(b => b.onclick = (e) => { e.preventDefault(); ins(b.dataset.key); });
      $$('[data-key]', box).forEach(b => b.onmousedown = (e) => e.preventDefault());
    };
    $$('#i-kt .tab', el).forEach(b => b.onclick = () => { kb = b.dataset.k; $$('#i-kt .tab', el).forEach(x => x.classList.toggle('on', x === b)); drawKeys(); });
    const drawEx = () => {
      const list = ce ? ce.ex : Solver.examples[exCat];
      $('#i-ex', el).innerHTML = list.map(s => '<button class="chip" data-ex="' + esc(s) + '">' + km(previewTex(s) || s, false) + '</button>').join('');
      $$('[data-ex]', el).forEach(b => b.onclick = () => { ta.value = b.dataset.ex; caret = ta.value.length; upd(); });
    };
    $$('#i-ec .tab', el).forEach(b => b.onclick = () => { exCat = b.dataset.c; $$('#i-ec .tab', el).forEach(x => x.classList.toggle('on', x === b)); drawEx(); });
    $('#i-go', el).onclick = () => { const t = ta.value.trim(); if (t) solveAndShow(t); };
    drawKeys(); drawEx(); upd();
    if (ce) setTimeout(() => ta.focus(), 50);
  };

  /* ================= أقسام المواد ================= */
  views.math = (el) => {
    const icons = { 'معادلات': 'x=?', 'متباينات': '<', 'أنظمة معادلات': '{ }', 'أسية ولوغاريتمية': 'log', 'قيمة مطلقة وجذور': '|x|', 'مثلثات': 'sin', 'تفاضل': "f'", 'تكامل': '∫', 'نهايات': 'lim', 'تحليل وتبسيط': '( )( )', 'كسور وعمليات': '½', 'مصفوفات': '[ ]', 'إحصاء': 'x̄', 'دوال ورسم': 'f(x)' };
    el.innerHTML = top('الرياضيات') + '<div class="pad"><div class="list">' + Object.keys(Solver.examples).map(c => `<button class="item" data-c="${esc(c)}"><span class="ico m ltr" style="font-size:14px">${esc(icons[c] || '∑')}</span><span class="tx"><span class="tt">${esc(c)}</span><span class="ts ltr" style="text-align:right">${esc(Solver.examples[c][0])}</span></span>${IC.chev}</button>`).join('') + '</div></div>';
    $('.list', el).insertAdjacentHTML('beforeend', '<button class="item" id="m-geo"><span class="ico m">△</span><span class="tx"><span class="tt">الهندسة والأشكال</span><span class="ts">مساحات · محيطات · أحجام · فيثاغورس · قانون الجيوب وجيب التمام</span></span>' + IC.chev + '</button>');
    $('#m-geo', el).onclick = () => go('physics', { geo: 1 });
    $$('[data-c]', el).forEach(b => b.onclick = () => b.dataset.c === 'دوال ورسم' ? go('graph') : go('input', { mcat: b.dataset.c, text: '' }));
  };
  views.physics = (el, p) => {
    const chem = !!p.chem, geo = !!p.geo;
    const cats = Phys.cats.filter(c => geo ? c.startsWith('هندسة') : (c.startsWith('كيمياء') === chem && !c.startsWith('هندسة')));
    el.innerHTML = top(geo ? 'الهندسة والأشكال' : chem ? 'قوانين الكيمياء' : 'الفيزياء') + '<div class="pad">' +
      (chem || geo ? '' : '<div class="card" style="font-size:14px;color:var(--ink2)">اختار القانون، حدد المطلوب، واكتب المعطيات بأي وحدة — التطبيق بيحوّل الوحدات ويوريك الحل خطوة بخطوة.</div>') +
      '<div class="list">' + cats.map(c => { const fs = Phys.formulas.filter(f => f.cat === c); return `<button class="item" data-c="${esc(c)}"><span class="ico ${chem ? 'c' : geo ? 'm' : 'p'}">${fs.length}</span><span class="tx"><span class="tt">${esc(c.replace('كيمياء: ', '').replace('هندسة: ', ''))}</span><span class="ts">${esc(fs.map(f => f.name).join(' · '))}</span></span>${IC.chev}</button>`; }).join('') +
      (chem || geo ? '' : '<button class="item" data-go="circuit"><span class="ico p">Ω</span><span class="tx"><span class="tt">الدوائر الكهربية</span><span class="ts">المقاومة/السعة المكافئة بين أي نقطتين · قنطرة · التيار في كل فرع</span></span>' + IC.chev + '</button><button class="item" data-go="units"><span class="ico p">⇄</span><span class="tx"><span class="tt">تحويل الوحدات</span><span class="ts">km/h ↔ m/s · atm ↔ Pa · J ↔ cal …</span></span>' + IC.chev + '</button><button class="item" data-go="constants"><span class="ico p">c</span><span class="tx"><span class="tt">الثوابت الفيزيائية</span><span class="ts">سرعة الضوء · ثابت بلانك · أفوجادرو …</span></span>' + IC.chev + '</button>') +
      '</div></div>';
    $$('[data-c]', el).forEach(b => b.onclick = () => go('physcat', { cat: b.dataset.c }));
    bindGo(el);
  };
  views.physcat = (el, p) => {
    const fs = Phys.formulas.filter(f => f.cat === p.cat);
    el.innerHTML = top(p.cat.replace('كيمياء: ', '').replace('هندسة: ', '')) + '<div class="pad"><div class="list">' + fs.map(f => `<button class="item" data-f="${f.id}"><span class="tx"><span class="tt">${esc(f.name)}</span><span class="ts ltr" style="text-align:right">${km(Phys.texEq(f.eq))}</span></span>${IC.chev}</button>`).join('') + '</div></div>';
    $$('[data-f]', el).forEach(b => b.onclick = () => go('formula', { id: b.dataset.f }));
  };
  views.formula = (el, p) => {
    const f = Phys.get(p.id);
    if (!f) return go('physics', {}, true);
    const syms = Object.keys(f.vars);
    let u = p.u && f.vars[p.u] ? p.u : syms[0];
    const vals = Object.assign({}, p.vals || {});
    const draw = () => {
      el.innerHTML = top(f.name, '', 'formula') + `<div class="pad">
        <div class="card problem ltr">${km(Phys.texEq(f.eq), true)}</div>
        <div class="field"><label>المطلوب (المجهول)</label><div class="seg">${syms.map(s => '<button data-u="' + s + '" class="' + (s === u ? 'on' : '') + '"><span class="ltr">' + km(Phys.vt(s)) + '</span> ' + esc(f.vars[s][0]) + '</button>').join('')}</div></div>
        <div class="card" style="padding-bottom:4px">
        ${syms.filter(s => s !== u).map(s => { const spec = f.vars[s]; const units = Phys.units[spec[1]] || ['']; const v = vals[s] || {}; const def = spec[2] && spec[2].def != null ? spec[2].def : ''; return `<div class="field"><label for="f-${s}">${esc(spec[0])} <span class="ltr muted">(${km(Phys.vt(s))})</span></label><div class="inrow"><input id="f-${s}" data-s="${s}" type="text" inputmode="decimal" dir="ltr" placeholder="${def !== '' ? def : 'اكتب القيمة'}" value="${esc(v.v != null ? v.v : (def !== '' ? def : ''))}">${spec[1] !== 'none' ? '<select data-su="' + s + '" aria-label="الوحدة">' + units.map(x => '<option value="' + esc(x) + '"' + ((v.unit || (spec[1] === 'angle' ? 'deg' : units[0])) === x ? ' selected' : '') + '>' + esc(x.replace('deg', '°').replace(/^degC$/, '°C').replace('ohm', 'Ω')) + '</option>').join('') + '</select>' : ''}</div></div>`; }).join('')}
        </div>
        ${f.tip ? '<div class="tips" style="margin-top:0;margin-bottom:12px"><h3>' + IC.bulb + ' معلومة</h3><div style="font-size:14px">' + esc(f.tip) + '</div></div>' : ''}
        <button class="primary" id="f-go">احسب ${esc(f.vars[u][0])}</button></div>`;
      $$('[data-u]', el).forEach(b => b.onclick = () => { collect(); u = b.dataset.u; draw(); });
      $('#f-go', el).onclick = () => {
        collect();
        const vv = {};
        for (const s of syms) if (s !== u) {
          const raw = (vals[s] && vals[s].v != null ? String(vals[s].v) : '').trim();
          let n = raw === '' ? null : Core.evalNum(Core.normalize(raw.replace(/×\s*10\^?/g, 'e').replace(/,/g, '.')));
          if (raw !== '' && !isFinite(n)) { toast('القيمة "' + raw + '" مش رقم'); return; }
          vv[s] = { v: n, unit: vals[s] && vals[s].unit };
        }
        const missing = syms.filter(s => s !== u && (vv[s].v == null) && !(f.vars[s][2] && f.vars[s][2].def != null));
        if (missing.length) { toast('اكتب ' + f.vars[missing[0]][0]); return; }
        go('solution', { phys: { id: f.id, u, vals: vv } });
      };
    };
    const collect = () => { $$('[data-s]', el).forEach(i => { vals[i.dataset.s] = Object.assign(vals[i.dataset.s] || {}, { v: i.value }); }); $$('[data-su]', el).forEach(s => { vals[s.dataset.su] = Object.assign(vals[s.dataset.su] || {}, { unit: s.value }); }); };
    draw();
  };
  views.chem = (el) => {
    el.innerHTML = top('الكيمياء') + `<div class="pad"><div class="list">
      <button class="item" data-x="chem-balance"><span class="ico c ltr" style="font-size:12px">→</span><span class="tx"><span class="tt">وزن المعادلات الكيميائية</span><span class="ts">بطريقتين + نوع التفاعل + حاسبة الكميات</span></span>${IC.chev}</button>
      <button class="item" data-x="chem-mass"><span class="ico c ltr">M</span><span class="tx"><span class="tt">الكتلة المولية والنسب المئوية</span><span class="ts ltr" style="text-align:right">H2SO4 · Ca(OH)2 · CuSO4·5H2O</span></span>${IC.chev}</button>
      <button class="item" data-go="ptable"><span class="ico c ltr">Fe</span><span class="tx"><span class="tt">الجدول الدوري</span><span class="ts">118 عنصر بالتوزيع الإلكتروني</span></span>${IC.chev}</button>
      <button class="item" data-x="chem-emp"><span class="ico c">%</span><span class="tx"><span class="tt">الصيغة الأولية من النسب</span><span class="ts ltr" style="text-align:right">C 40%, H 6.7%, O 53.3%</span></span>${IC.chev}</button>
      <button class="item" id="c-laws"><span class="ico c">n</span><span class="tx"><span class="tt">قوانين الكيمياء</span><span class="ts">المول · التركيز · التخفيف · pH · الغازات</span></span>${IC.chev}</button>
    </div></div>`;
    $$('[data-x]', el).forEach(b => b.onclick = () => go('input', { cat: b.dataset.x, text: '' }));
    $('#c-laws', el).onclick = () => go('physics', { chem: 1 });
    bindGo(el);
  };
  views.ptable = (el) => {
    const E = Chem.elements;
    const cells = [];
    for (const e of E) {
      if (e.group) cells.push({ e, row: e.period, col: e.group });
      else cells.push({ e, row: e.period === 6 ? 9 : 10, col: 3 + e.f });
    }
    const grid = cells.map(({ e, row, col }) => `<button class="el ${e.cat}" style="grid-row:${row};grid-column:${col}" data-el="${e.sym}" aria-label="${esc(e.ar)}"><span>${e.z}</span><b>${e.sym}</b></button>`).join('');
    const cats = [['a', 'قلوية'], ['e', 'قلوية أرضية'], ['t', 'انتقالية'], ['p', 'بعد انتقالية'], ['m', 'أشباه فلزات'], ['n', 'لافلزات'], ['h', 'هالوجينات'], ['g', 'غازات نبيلة'], ['l', 'لانثانيدات'], ['c', 'أكتينيدات']];
    el.innerHTML = top('الجدول الدوري', '', 'ptable') + `<div class="pad"><input class="search" id="pt-q" placeholder="دوّر باسم العنصر أو رمزه" aria-label="بحث"><div id="pt-r" class="list" style="margin-bottom:10px"></div>
      <div class="card" style="overflow-x:auto;padding:10px;direction:ltr"><div class="ptable" style="grid-template-rows:repeat(10,auto)">${grid}<div style="grid-row:8;grid-column:1/19;height:8px"></div></div></div>
      <div class="legend">${cats.map(([k, n]) => '<span><i class="el ' + k + '" style="aspect-ratio:auto"></i>' + n + '</span>').join('')}</div></div>`;
    $$('[data-el]', el).forEach(b => b.onclick = () => go('solution', { element: b.dataset.el }));
    $('#pt-q', el).oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      const r = q ? E.filter(x => x.sym.toLowerCase() === q || x.ar.includes(e.target.value.trim()) || String(x.z) === q).slice(0, 6) : [];
      $('#pt-r', el).innerHTML = r.map(x => `<button class="item" data-el="${x.sym}"><span class="ico c ltr">${x.sym}</span><span class="tx"><span class="tt">${esc(x.ar)}</span><span class="ts">العدد الذري ${x.z} · ${x.mass}</span></span>${IC.chev}</button>`).join('');
      $$('#pt-r [data-el]', el).forEach(b => b.onclick = () => go('solution', { element: b.dataset.el }));
    };
  };

  /* ================= الدوائر الكهربية ================= */
  function drawCircuit(cv, d) {
    if (!d) return;
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); try { ctx.direction = 'ltr'; } catch (e) { /* */ }
    const W = r.width, H = r.height, css = (v, f) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || f;
    const ink = css('--ink', '#111'), ac = css('--ac', '#4338CA'), muted = css('--muted', '#666');
    ctx.fillStyle = css('--card', '#fff'); ctx.fillRect(0, 0, W, H);
    const items = d.items.map(e => ({ a: String(e.a).toUpperCase(), b: String(e.b).toUpperCase(), v: e.v, name: e.name }));
    const A = String(d.from).toUpperCase(), B = String(d.to).toUpperCase();
    const nodes = [...new Set(items.flatMap(e => [e.a, e.b]))];
    // مستويات بالبحث من A
    const lvl = { [A]: 0 }, q = [A];
    while (q.length) { const n = q.shift(); items.forEach(e => { const o = e.a === n ? e.b : e.b === n ? e.a : null; if (o && lvl[o] == null && o !== B) { lvl[o] = lvl[n] + 1; q.push(o); } }); }
    nodes.forEach(n => { if (lvl[n] == null && n !== B) lvl[n] = 1; });
    const maxL = Math.max(1, ...Object.values(lvl)); lvl[B] = maxL + 1;
    const cols = {}; nodes.forEach(n => (cols[lvl[n]] = cols[lvl[n]] || []).push(n));
    const pos = {};
    Object.entries(cols).forEach(([l, ns]) => ns.forEach((n, i) => { pos[n] = [38 + (W - 76) * Number(l) / (maxL + 1), (n === A || n === B) && ns.length === 1 ? H / 2 : 30 + (H - 60) * (i + 0.5) / ns.length]; }));
    const pairCount = {};
    ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    items.forEach((e, i) => {
      const key = [e.a, e.b].sort().join('|'); const k = pairCount[key] = (pairCount[key] || 0) + 1;
      const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b];
      const off = (k - 1) * 26 * (k % 2 ? 1 : -1);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const mx = (x1 + x2) / 2 + nx * off, my = (y1 + y2) / 2 + ny * off;
      ctx.strokeStyle = ink; ctx.lineWidth = 2;
      // سلك لحد العنصر
      const ux = dx / L, uy = dy / L, half = Math.min(18, L / 4);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(mx - ux * half, my - uy * half); ctx.moveTo(mx + ux * half, my + uy * half); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.beginPath();
      if (d.kind === 'C') {
        for (const sgn of [-1, 1]) { const cx = mx + ux * 4 * sgn, cy = my + uy * 4 * sgn; ctx.moveTo(cx - nx * 10, cy - ny * 10); ctx.lineTo(cx + nx * 10, cy + ny * 10); }
        ctx.moveTo(mx - ux * half, my - uy * half); ctx.lineTo(mx - ux * 4, my - uy * 4); ctx.moveTo(mx + ux * 4, my + uy * 4); ctx.lineTo(mx + ux * half, my + uy * half);
      } else {
        ctx.moveTo(mx - ux * half, my - uy * half);
        for (let t = 1; t <= 6; t++) { const s = -half + 2 * half * t / 6, a = (t % 2 ? 7 : -7) * (t === 6 ? 0 : 1); ctx.lineTo(mx + ux * s + nx * a, my + uy * s + ny * a); }
      }
      ctx.stroke();
      ctx.fillStyle = ac; ctx.fillText((e.name || ((d.kind === 'C' ? 'C' : 'R') + (i + 1))) + '=' + e.v, mx + nx * 18, my + ny * 18);
    });
    nodes.forEach(n => { const [x, y] = pos[n]; const t = n === A || n === B; ctx.fillStyle = t ? ac : ink; ctx.beginPath(); ctx.arc(x, y, t ? 7 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = t ? ac : muted; ctx.font = '700 13px system-ui, sans-serif'; ctx.fillText(n, x, y - 16); ctx.font = '600 11px system-ui, sans-serif'; });
  }

  views.circuit = (el, p) => {
    let c = JSON.parse(JSON.stringify(p.c || { kind: 'R', from: 'A', to: 'B', V: '', items: [{ a: 'A', b: 'C', v: '' }, { a: 'C', b: 'B', v: '' }] }));
    const draw = () => {
      const isC = c.kind === 'C', u = isC ? 'µF' : 'Ω';
      el.innerHTML = top('الدوائر الكهربية', '', 'circuit') + `<div class="pad">
        <div class="card" style="font-size:14px;color:var(--ink2)">سمّي كل نقطة (عقدة) في الدائرة بحرف (A، B، C…)، واكتب كل ${isC ? 'مكثف' : 'مقاومة'}: من أنهي نقطة لأنهي نقطة وقيمتها. السلك اللي من غير مقاومة معناه إن النقطتين نفس النقطة، فاديهم نفس الحرف.</div>
        <div class="grid2" style="margin-bottom:12px"><button class="obtn" id="cr-cam">${IC.cam} صوّر الدائرة</button><button class="obtn" id="cr-gal">${IC.img} صورة من المعرض</button></div>
        <div class="seg" style="margin-bottom:12px"><button data-k="R" class="${!isC ? 'on' : ''}">مقاومات</button><button data-k="C" class="${isC ? 'on' : ''}">مكثفات</button></div>
        <div class="subh" style="margin-top:0">أمثلة جاهزة</div><div class="chips" style="margin-bottom:12px">${HallalCircuit.presets.map((pr, i) => '<button class="chip" style="direction:rtl" data-pr="' + i + '">' + esc(pr.name) + '</button>').join('')}</div>
        <div class="card"><div class="tbwrap"><table class="tb" style="width:100%" id="cr-t"><tr><th>العنصر</th><th>من</th><th>إلى</th><th>القيمة (${u})</th><th></th></tr>
        ${c.items.map((it, i) => `<tr><td>${isC ? 'C' : 'R'}${i + 1}</td><td><input data-i="${i}" data-f="a" value="${esc(it.a)}" style="width:44px;height:40px;text-align:center;border:1.5px solid var(--line);border-radius:10px;background:var(--soft);text-transform:uppercase" maxlength="3" aria-label="من"></td><td><input data-i="${i}" data-f="b" value="${esc(it.b)}" style="width:44px;height:40px;text-align:center;border:1.5px solid var(--line);border-radius:10px;background:var(--soft);text-transform:uppercase" maxlength="3" aria-label="إلى"></td><td><input data-i="${i}" data-f="v" value="${esc(it.v)}" inputmode="decimal" style="width:58px;height:40px;text-align:center;border:1.5px solid var(--line);border-radius:10px;background:var(--soft)" aria-label="القيمة"></td><td><button class="iconbtn" style="width:34px;height:34px" data-del="${i}" aria-label="حذف">${IC.x}</button></td></tr>`).join('')}
        </table></div><button class="secondary" id="cr-add" style="margin-top:10px">${IC.plus} زوّد ${isC ? 'مكثف' : 'مقاومة'}</button></div>
        <div class="card"><canvas id="cr-c" style="width:100%;height:240px;display:block;border-radius:12px"></canvas></div>
        <div class="card"><div class="grid2"><div class="field"><label for="cr-f">من النقطة</label><input id="cr-f" value="${esc(c.from)}" style="text-transform:uppercase;text-align:center" maxlength="3"></div><div class="field"><label for="cr-to">إلى النقطة</label><input id="cr-to" value="${esc(c.to)}" style="text-transform:uppercase;text-align:center" maxlength="3"></div></div>
        <div class="field" style="margin-bottom:0"><label for="cr-v">جهد المصدر بين النقطتين (اختياري، بالفولت) — عشان أحسب ${isC ? 'الشحنة على كل مكثف' : 'التيار في كل مقاومة'}</label><div class="inrow"><input id="cr-v" value="${esc(c.V || '')}" inputmode="decimal" placeholder="مثلاً 12"></div></div></div>
        <button class="primary" id="cr-go">احسب ${isC ? 'السعة' : 'المقاومة'} المكافئة</button><div style="height:12px"></div></div>`;
      const sync = () => {
        $$('#cr-t input', el).forEach(i => { const it = c.items[Number(i.dataset.i)]; it[i.dataset.f] = i.dataset.f === 'v' ? i.value : i.value.toUpperCase(); });
        c.from = $('#cr-f', el).value.toUpperCase(); c.to = $('#cr-to', el).value.toUpperCase(); c.V = $('#cr-v', el).value;
        const ok = c.items.filter(it => it.a && it.b && Number(it.v) > 0);
        drawCircuit($('#cr-c', el), { kind: c.kind, from: c.from || 'A', to: c.to || 'B', items: ok.length ? ok.map((it, i) => Object.assign({ name: (c.kind === 'C' ? 'C' : 'R') + (c.items.indexOf(it) + 1) }, it)) : [] });
      };
      $$('input', el).forEach(i => i.oninput = sync);
      $$('[data-k]', el).forEach(b => b.onclick = () => { sync(); c.kind = b.dataset.k; draw(); });
      $$('[data-pr]', el).forEach(b => b.onclick = () => { c = JSON.parse(JSON.stringify(HallalCircuit.presets[Number(b.dataset.pr)])); draw(); });
      $$('[data-del]', el).forEach(b => b.onclick = () => { sync(); c.items.splice(Number(b.dataset.del), 1); if (!c.items.length) c.items.push({ a: '', b: '', v: '' }); draw(); });
      $('#cr-cam', el).onclick = () => go('camera', { target: 'circuit' });
      $('#cr-gal', el).onclick = () => pickImage('circuit');
      $('#cr-add', el).onclick = () => { sync(); const last = c.items[c.items.length - 1]; c.items.push({ a: last ? last.b : 'A', b: '', v: '' }); draw(); const ins = $$('#cr-t input[data-f="b"]', el); ins[ins.length - 1].focus(); };
      $('#cr-go', el).onclick = () => {
        sync();
        const items = c.items.map(it => ({ a: it.a, b: it.b, v: Number(String(it.v).replace(',', '.')) })).filter(it => it.a && it.b && it.v > 0);
        if (!items.length) return toast('اكتب العناصر الأول');
        go('solution', { circuit: { kind: c.kind, from: c.from, to: c.to, V: c.V ? Number(String(c.V).replace(',', '.')) : null, items: items.map((it, i) => Object.assign({ name: (c.kind === 'C' ? 'C' : 'R') + (i + 1) }, it)) } });
      };
      setTimeout(sync, 30);
    };
    draw();
  };

  /* ================= قراءة الدائرة من صورة ================= */
  views.ctrace = (el, p) => {
    if (!traceImg) { go('circuit', {}, true); return; }
    const st = { nodes: [], edges: [], nums: [], sel: null, del: false, kind: p.kind || 'R', zoom: 1 };
    const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    el.innerHTML = top('اقرا الدائرة من الصورة', '', 'ctrace') + `<div class="pad">
      <div class="card" style="font-size:13.5px;color:var(--ink2);padding:12px 14px;min-height:132px" id="t-help">بقرا الحروف والأرقام اللي في الصورة…</div>
      <div class="seg" style="margin-bottom:8px"><button data-k="R" class="${st.kind === 'R' ? 'on' : ''}">مقاومات</button><button data-k="C" class="${st.kind === 'C' ? 'on' : ''}">مكثفات</button><button id="t-del">🗑 وضع الحذف</button><button id="t-zi">＋ تكبير</button><button id="t-zo">－</button></div>
      <div class="cropwrap" style="padding:8px;background:#fff;overflow:auto"><div id="t-box" style="position:relative;width:100%;margin:0 auto;touch-action:manipulation"><img id="t-img" alt="صورة الدائرة" style="display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none"><svg id="t-svg" style="position:absolute;inset:0;width:100%;height:100%"></svg></div></div>
      <div class="altbox hidden" id="t-val" style="margin-top:10px;direction:rtl"></div>
      <div class="subh">العناصر (<span id="t-n">0</span>)</div><div id="t-list" class="list"></div>
      <div class="card" style="margin-top:12px"><div class="grid2"><div class="field" style="margin-bottom:0"><label for="t-f">من النقطة</label><select id="t-f" class="ltr"></select></div><div class="field" style="margin-bottom:0"><label for="t-to">إلى النقطة</label><select id="t-to" class="ltr"></select></div></div></div>
      <button class="primary" id="t-go" disabled>احسب</button>
      <button class="secondary" id="t-ed" style="margin-top:8px">${IC.edit} افتح في محرر الدائرة</button><div style="height:12px"></div></div>`;
    const img = $('#t-img', el), svg = $('#t-svg', el);
    const help = (t) => { $('#t-help', el).innerHTML = t; };
    const R = () => Math.max(img.naturalWidth, img.naturalHeight) / 60;
    const nextLetter = () => LET.split('').find(l => !st.nodes.some(n => n.t === l)) || ('N' + st.nodes.length);
    const draw = () => {
      const W = img.naturalWidth, H = img.naturalHeight, r = R();
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      let h = '';
      st.nums.forEach(n => { h += '<rect x="' + (n.x - n.h * 0.9) + '" y="' + (n.y - n.h * 0.75) + '" width="' + (n.h * 1.8) + '" height="' + (n.h * 1.5) + '" rx="' + (n.h * 0.3) + '" fill="rgba(245,185,66,.28)" stroke="#F5B942" stroke-width="' + (r * 0.12) + '"/>'; });
      st.edges.forEach((e, i) => {
        const a = st.nodes.find(n => n.t === e.a), b = st.nodes.find(n => n.t === e.b); if (!a || !b) return;
        h += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#4338CA" stroke-width="' + (r * 0.35) + '" stroke-dasharray="' + r + ' ' + (r * 0.5) + '" opacity=".8"/>';
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        h += '<g data-e="' + i + '"><rect x="' + (mx - r * 1.9) + '" y="' + (my - r * 0.85) + '" width="' + (r * 3.8) + '" height="' + (r * 1.7) + '" rx="' + (r * 0.5) + '" fill="#4338CA"/><text x="' + mx + '" y="' + (my + r * 0.45) + '" text-anchor="middle" font-size="' + (r * 1.15) + '" font-weight="700" fill="#fff" font-family="system-ui">' + esc(e.v === '' ? '?' : e.v) + '</text></g>';
      });
      st.nodes.forEach(n => {
        const on = st.sel === n.t, term = n.t === $('#t-f', el).value || n.t === $('#t-to', el).value;
        h += '<g data-n="' + esc(n.t) + '"><circle cx="' + n.x + '" cy="' + n.y + '" r="' + (r * 1.15) + '" fill="' + (on ? '#F5B942' : term ? '#4338CA' : '#1C1B22') + '" stroke="#fff" stroke-width="' + (r * 0.25) + '"/><text x="' + n.x + '" y="' + (n.y + r * 0.45) + '" text-anchor="middle" font-size="' + (r * 1.25) + '" font-weight="800" fill="#fff" font-family="system-ui">' + esc(n.t) + '</text></g>';
      });
      svg.innerHTML = h;
      // القوائم
      const opts = (sel) => st.nodes.map(n => '<option' + (n.t === sel ? ' selected' : '') + '>' + esc(n.t) + '</option>').join('');
      const f0 = $('#t-f', el).value || (st.nodes.find(n => n.t === 'A') || st.nodes[0] || {}).t, t0 = $('#t-to', el).value || (st.nodes.find(n => n.t === 'B') || st.nodes[st.nodes.length - 1] || {}).t;
      $('#t-f', el).innerHTML = opts(f0); $('#t-to', el).innerHTML = opts(t0);
      $('#t-n', el).textContent = st.edges.length;
      const u = st.kind === 'C' ? 'µF' : 'Ω';
      $('#t-list', el).innerHTML = st.edges.map((e, i) => '<div class="item" style="padding:8px 12px"><span class="ico p" style="width:38px;height:38px">' + (st.kind === 'C' ? 'C' : 'R') + (i + 1) + '</span><span class="tx"><span class="tt ltr" style="text-align:right">' + esc(e.a) + ' ⟷ ' + esc(e.b) + '</span></span><input data-ev="' + i + '" value="' + esc(e.v) + '" inputmode="decimal" placeholder="القيمة" style="width:78px;height:42px;border-radius:11px;border:1.5px solid ' + (e.v === '' ? 'var(--bad)' : 'var(--line)') + ';background:var(--soft);text-align:center;font-size:16px"><span class="muted" style="font-size:13px">' + u + '</span><button class="iconbtn" style="width:36px;height:36px" data-ed="' + i + '" aria-label="حذف">' + IC.x + '</button></div>').join('') || '<div class="empty" style="padding:16px">لسه مفيش عناصر. دوس على نقطتين في الصورة.</div>';
      $$('[data-ev]', el).forEach(i => i.oninput = () => { st.edges[Number(i.dataset.ev)].v = i.value.trim(); i.style.borderColor = i.value.trim() ? '' : 'var(--bad)'; drawSvgOnly(); check(); });
      $$('[data-ed]', el).forEach(b => b.onclick = () => { st.edges.splice(Number(b.dataset.ed), 1); draw(); });
      check();
    };
    const drawSvgOnly = () => { const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.ev : null; const list = $('#t-list', el); const html = list.innerHTML; draw(); if (keep != null) { const i = $('[data-ev="' + keep + '"]', el); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } };
    const check = () => { $('#t-go', el).disabled = !(st.edges.length && st.edges.every(e => Number(e.v) > 0) && $('#t-f', el).value && $('#t-to', el).value && $('#t-f', el).value !== $('#t-to', el).value); };
    const askValue = (e) => {
      const a = st.nodes.find(n => n.t === e.a), b = st.nodes.find(n => n.t === e.b);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const used = new Set(st.edges.filter(x => x !== e).map(x => x.src));
      const cands = st.nums.map((n, i) => ({ n, i, d: Math.hypot(n.x - mx, n.y - my) + (used.has(i) ? 1e5 : 0) })).sort((x, y) => x.d - y.d).slice(0, 6);
      const box = $('#t-val', el); box.classList.remove('hidden');
      box.innerHTML = '<div style="width:100%;font-size:13px;font-weight:700">قيمة ' + (st.kind === 'C' ? 'المكثف' : 'المقاومة') + ' بين ' + esc(e.a) + ' و ' + esc(e.b) + ':</div>' + cands.map(c => '<button class="sym" data-c="' + c.i + '">' + esc(c.n.t) + '</button>').join('') + '<input id="t-vi" inputmode="decimal" placeholder="اكتبها" style="width:90px;height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--soft);text-align:center;font-size:17px;direction:ltr"><button class="sym" id="t-vok" style="font-family:inherit;font-size:14px;background:var(--ac);color:var(--acink)">تمام</button>';
      const done = (v) => { e.v = String(v); box.classList.add('hidden'); draw(); };
      $$('[data-c]', box).forEach(b => b.onclick = () => { e.src = Number(b.dataset.c); done(st.nums[e.src].t); });
      $('#t-vok', box).onclick = () => done($('#t-vi', box).value.trim());
      $('#t-vi', box).onkeydown = (ev) => { if (ev.key === 'Enter') done($('#t-vi', box).value.trim()); };
      if (!cands.length) setTimeout(() => $('#t-vi', box).focus(), 50);
    };
    const toImg = (ev) => { const r = img.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * img.naturalWidth, (ev.clientY - r.top) / r.height * img.naturalHeight]; };
    $('#t-box', el).addEventListener('click', (ev) => {
      if (!img.naturalWidth) return;
      const eg = ev.target.closest && ev.target.closest('[data-e]');
      if (eg) { const e = st.edges[Number(eg.dataset.e)]; if (st.del) { st.edges.splice(Number(eg.dataset.e), 1); draw(); } else askValue(e); return; }
      const [x, y] = toImg(ev), r = R();
      const hit = st.nodes.find(n => Math.hypot(n.x - x, n.y - y) < r * 1.8);
      if (st.del) { if (hit) { st.nodes = st.nodes.filter(n => n !== hit); st.edges = st.edges.filter(e => e.a !== hit.t && e.b !== hit.t); draw(); } return; }
      if (hit) {
        if (st.sel && st.sel !== hit.t) {
          const e = { a: st.sel, b: hit.t, v: '' }; st.edges.push(e); st.sel = null; draw(); askValue(e);
          help('كمّل: دوس على نقطتين لكل ' + (st.kind === 'C' ? 'مكثف' : 'مقاومة') + ' تانية. لما تخلّص اختار الطرفين تحت ودوس احسب.');
        } else { st.sel = st.sel === hit.t ? null : hit.t; draw(); if (st.sel) help('اختارت ' + st.sel + '. دوس على النقطة التانية اللي ' + (st.kind === 'C' ? 'المكثف' : 'المقاومة') + ' متوصلة بيها.'); }
        return;
      }
      // نقطة جديدة
      const t = nextLetter(); st.nodes.push({ t, x, y }); st.sel = null; draw();
      help('زوّدت النقطة ' + t + '. دوس عليها مرتين عشان تشيلها في وضع الحذف، أو كمّل.');
    });
    $$('[data-k]', el).forEach(b => b.onclick = () => { st.kind = b.dataset.k; $$('[data-k]', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $('#t-del', el).onclick = () => { st.del = !st.del; $('#t-del', el).classList.toggle('on', st.del); help(st.del ? 'وضع الحذف: دوس على أي نقطة أو قيمة عشان تشيلها.' : 'دوس على نقطتين عشان تحط عنصر بينهم.'); };
    const setZoom = (z) => { st.zoom = Math.max(1, Math.min(4, z)); $('#t-box', el).style.width = (st.zoom * 100) + '%'; };
    $('#t-zi', el).onclick = () => setZoom(st.zoom * 1.5); $('#t-zo', el).onclick = () => setZoom(st.zoom / 1.5);
    $('#t-f', el).onchange = () => { draw(); }; $('#t-to', el).onchange = () => { draw(); };
    const build = () => ({ kind: st.kind, from: $('#t-f', el).value, to: $('#t-to', el).value, V: null, items: st.edges.map((e, i) => ({ a: e.a, b: e.b, v: Number(String(e.v).replace(',', '.')), name: (st.kind === 'C' ? 'C' : 'R') + (i + 1) })) });
    $('#t-go', el).onclick = () => go('solution', { circuit: build() });
    $('#t-ed', el).onclick = () => { const c = build(); c.items = c.items.map(it => Object.assign({}, it, { v: isFinite(it.v) && it.v > 0 ? it.v : '' })); if (!c.items.length) c.items = [{ a: 'A', b: 'B', v: '' }]; go('circuit', { c }); };
    img.onload = async () => {
      draw();
      const L = showLoading('بقرا حروف النقط والأرقام…');
      try {
        const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight; cv.getContext('2d').drawImage(img, 0, 0);
        const lab = await OCR.readLabels(cv, L.progress);
        L.close();
        lab.letters.forEach(l => { if (!st.nodes.some(n => n.t === l.t)) st.nodes.push({ t: l.t, x: l.x, y: l.y, auto: true }); });
        st.nums = lab.numbers;
        draw();
        help((lab.letters.length ? 'لقيت النقط: <b class="ltr">' + lab.letters.map(l => l.t).join(' ، ') + '</b>' : 'ماقدرتش أقرا حروف النقط') + (lab.numbers.length ? ' والقيم (متعلّمة بالأصفر): <b class="ltr">' + lab.numbers.map(n => n.t).join(' ، ') + '</b>' : '') +
          '.<br>١) لو في نقطة ناقصة دوس مكانها في الصورة. ٢) دوس على نقطتين عشان تحط ' + (st.kind === 'C' ? 'مكثف' : 'مقاومة') + ' بينهم واختار قيمتها. ٣) اختار الطرفين ودوس احسب.');
      } catch (e) { L.close(); console.error(e); help('دوس على الصورة عشان تحط النقط، وبعدين دوس على كل نقطتين بينهم عنصر.'); }
    };
    img.src = traceImg;
  };

  /* ================= الرسم البياني ================= */
  views.graph = (el, p) => {
    let fns = p.fns && p.fns.length ? p.fns.slice(0, 6) : load(KEYS.graph, ['x^2 - 4', 'sin(x)']);
    el.innerHTML = top('الرسم البياني', '<button class="iconbtn" id="g-rs" aria-label="إعادة الضبط">' + IC.home + '</button>', 'graph') + `<div class="pad">
      <div class="plotbox"><canvas id="g-c"></canvas><div class="trace" id="g-tr">المس المنحنى عشان تشوف الإحداثيات · اسحب للتحريك · قرّب بصباعين</div></div>
      <div class="grid3" style="margin-top:8px"><button class="obtn" id="g-zi" aria-label="تكبير">${IC.plus}</button><button class="obtn" id="g-zo" aria-label="تصغير">${IC.minus}</button><button class="obtn" id="g-an">تحليل</button></div>
      <div class="subh">الدوال</div><div id="g-fns"></div>
      <button class="secondary" id="g-add">${IC.plus} زوّد دالة</button>
      <div id="g-res" style="margin-top:12px"></div></div>`;
    const plot = new HallalPlot($('#g-c', el), { onTrace: (t) => { $('#g-tr', el).textContent = (t.label ? t.label + ' : ' : '') + '(' + Core.round(t.x, 3) + ', ' + Core.round(t.y, 3) + ')'; } });
    const norm = (s) => Core.normalize(String(s).replace(/^\s*(?:y|f\(x\))\s*=\s*/, ''));
    const valid = (s) => { try { const f = Core.fn(norm(s), 'x'); return [0.5, 1, 2, -1].some(x => isFinite(f(x))); } catch (e) { return false; } };
    const redraw = () => { plot.setData({ exprs: fns.filter(s => s.trim() && valid(s)).map(norm) }); save(KEYS.graph, fns); };
    const drawFns = () => {
      $('#g-fns', el).innerHTML = fns.map((f, i) => `<div class="fnrow"><span class="dot" style="background:${HallalPlot.COLORS[i % 6]}"></span><span class="ltr muted" style="font-size:14px">y =</span><input data-i="${i}" value="${esc(f)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="دالة ${i + 1}"><button class="iconbtn" data-del="${i}" aria-label="حذف">${IC.x}</button></div>`).join('');
      $$('#g-fns input', el).forEach(inp => inp.oninput = () => { fns[Number(inp.dataset.i)] = inp.value; inp.style.borderColor = inp.value.trim() && !valid(inp.value) ? 'var(--bad)' : ''; redraw(); });
      $$('[data-del]', el).forEach(b => b.onclick = () => { fns.splice(Number(b.dataset.del), 1); if (!fns.length) fns.push(''); drawFns(); redraw(); });
    };
    $('#g-add', el).onclick = () => { if (fns.length >= 6) return toast('أقصى حاجة 6 دوال'); fns.push(''); drawFns(); const ins = $$('#g-fns input', el); ins[ins.length - 1].focus(); };
    $('#g-zi', el).onclick = () => plot.zoom(0.7); $('#g-zo', el).onclick = () => plot.zoom(1.4); $('#g-rs', el).onclick = () => plot.reset();
    $('#g-an', el).onclick = () => {
      const a = plot.analyze();
      plot.points = a.map(x => [x.x, x.y]); plot.draw();
      $('#g-res', el).innerHTML = a.length ? '<div class="card"><div class="tbwrap"><table class="tb"><tr><th>النوع</th><th>الدالة</th><th>x</th><th>y</th></tr>' + a.map(x => '<tr><td>' + bidi(x.type) + '</td><td>' + (x.fn2 != null ? (x.fn + 1) + ' و ' + (x.fn2 + 1) : x.fn + 1) + '</td><td>' + Core.round(x.x, 4) + '</td><td>' + Core.round(x.y, 4) + '</td></tr>').join('') + '</table></div><p class="note">النقط محسوبة في الجزء الظاهر من الرسم بس. حرّك أو صغّر عشان تشوف أكتر.</p></div>' : '<div class="empty">مفيش نقط مميزة في المدى الظاهر</div>';
    };
    drawFns(); setTimeout(redraw, 30);
  };

  /* ================= الكاميرا ================= */
  function pickImage(target) { const f = $('#filepick'); f.value = ''; f.onchange = () => { const file = f.files && f.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => go('crop', { src: r.result, full: true, target: typeof target === 'string' ? target : null }); r.readAsDataURL(file); }; f.click(); }
  views.camera = (el, cp) => {
    let stream = null, track = null, torch = false;
    el.innerHTML = `<div id="camwrap"><video id="cv" playsinline autoplay muted></video>
      <div class="camtop"><button class="iconbtn" data-back aria-label="قفل">${IC.x}</button><button class="iconbtn hidden" id="c-fl" aria-label="الفلاش">${IC.flash}</button></div>
      <div class="guide" id="c-g"><span>${cp.target === 'circuit' ? 'خلي الدائرة كلها جوّه الإطار' : 'خلي المسألة جوّه الإطار'}</span></div>
      <div class="hsl"><span>سطر</span><input type="range" id="c-h" min="12" max="55" value="22" aria-label="ارتفاع الإطار"><span>صفحة</span></div>
      <div class="camctl"><button class="iconbtn" id="c-gal" aria-label="المعرض">${IC.img}</button><button class="shutter" id="c-sh" aria-label="التقاط"></button><button class="iconbtn" id="c-kb" aria-label="اكتب">${IC.kbd}</button></div></div>`;
    const video = $('#cv', el), guide = $('#c-g', el);
    $('#c-h', el).oninput = (e) => { const h = Number(e.target.value); guide.style.height = h + '%'; guide.style.top = (50 - h / 2 - 6) + '%'; };
    $('#c-gal', el).onclick = () => pickImage(cp.target);
    $('#c-kb', el).onclick = () => go(cp.target === 'circuit' ? 'circuit' : 'input', {}, true);
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        video.srcObject = stream; track = stream.getVideoTracks()[0];
        const caps = track.getCapabilities ? track.getCapabilities() : {};
        if (caps.torch) { const b = $('#c-fl', el); b.classList.remove('hidden'); b.onclick = async () => { torch = !torch; try { await track.applyConstraints({ advanced: [{ torch }] }); } catch (e) { /* */ } }; }
        if (caps.focusMode && caps.focusMode.includes('continuous')) { try { await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { /* */ } }
      } catch (e) {
        el.querySelector('#camwrap').insertAdjacentHTML('beforeend', '<div style="position:absolute;top:40%;left:10%;right:10%;color:#fff;text-align:center;z-index:3;background:rgba(0,0,0,.7);padding:16px;border-radius:16px">مش قادر أفتح الكاميرا. اسمح للتطبيق باستخدام الكاميرا من إعدادات المتصفح، أو اختار صورة من المعرض.</div>');
      }
    };
    $('#c-sh', el).onclick = () => {
      if (!video.videoWidth) return pickImage(cp.target);
      const vw = video.videoWidth, vh = video.videoHeight;
      const r = video.getBoundingClientRect(), g = guide.getBoundingClientRect();
      const sc = Math.max(r.width / vw, r.height / vh);
      const ox = (r.width - vw * sc) / 2, oy = (r.height - vh * sc) / 2;
      // نصوّر مساحة أكبر شوية من الإطار عشان نقدر نظبط القص
      const padX = g.width * 0.04, padY = g.height * 0.25;
      let x0 = (g.left - r.left - ox - padX) / sc, y0 = (g.top - r.top - oy - padY) / sc, x1 = (g.right - r.left - ox + padX) / sc, y1 = (g.bottom - r.top - oy + padY) / sc;
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(vw, x1); y1 = Math.min(vh, y1);
      const c = document.createElement('canvas'); c.width = Math.round(x1 - x0); c.height = Math.round(y1 - y0);
      c.getContext('2d').drawImage(video, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
      const inner = { x: padX / sc / c.width, y: padY / sc / c.height };
      go('crop', { src: c.toDataURL('image/jpeg', 0.92), inner, target: cp.target }, true);
    };
    start();
    return () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
  };

  let cropImg = null, traceImg = null;
  views.crop = (el, p) => {
    if (!p.src) return go('home', {}, true);
    el.innerHTML = top('حدد المسألة', '<button class="iconbtn" id="c-ok" aria-label="موافق" style="background:var(--ac);color:var(--acink);border-color:var(--ac)">' + IC.check + '</button>', 'crop') + `<div class="pad"><p class="note" style="margin-top:0">${p.target === 'circuit' ? 'اسحب الأركان عشان الدائرة كلها بحروفها وأرقامها تبقى جوّه المربع.' : 'اسحب الأركان عشان المعادلة بس تبقى جوّه المربع. مسألة واحدة في المرة بتطلع أدق.'}</p>
      <div class="cropwrap"><div class="cropbox" id="cb"><img id="ci" alt="الصورة الملتقطة"><div class="crect" id="cr"></div><div class="hdl" data-h="0"></div><div class="hdl" data-h="1"></div><div class="hdl" data-h="2"></div><div class="hdl" data-h="3"></div></div></div>
      <p class="note">الكاميرا بتقرا المعادلات والأرقام والرموز. الرسومات زي الدوائر الكهربية والأشكال الهندسية لسه مش بتتقري — اكتب أرقامها في الأدوات المناسبة.</p>
      <div class="actbar"><button class="primary" id="c-read">${IC.check} ${p.target === 'circuit' ? 'موافق — اقرا الدائرة' : 'موافق — اقرا المسألة'}</button>
      <div class="grid2" style="margin-top:8px"><button class="secondary" id="c-rot">⟳ لف الصورة</button><button class="secondary" id="c-again">${IC.cam} صوّر تاني</button></div></div></div>`;
    const img = $('#ci', el), box = $('#cb', el), rect = $('#cr', el);
    let R = p.inner ? { x0: p.inner.x * 0.6, y0: p.inner.y * 0.6, x1: 1 - p.inner.x * 0.6, y1: 1 - p.inner.y * 0.6 } : (p.full ? { x0: 0.04, y0: 0.2, x1: 0.96, y1: 0.8 } : { x0: 0.02, y0: 0.05, x1: 0.98, y1: 0.95 });
    let src = p.src;
    const place = () => {
      rect.style.left = (R.x0 * 100) + '%'; rect.style.top = (R.y0 * 100) + '%'; rect.style.width = ((R.x1 - R.x0) * 100) + '%'; rect.style.height = ((R.y1 - R.y0) * 100) + '%';
      const pts = [[R.x0, R.y0], [R.x1, R.y0], [R.x1, R.y1], [R.x0, R.y1]];
      $$('.hdl', el).forEach((h, i) => { h.style.left = (pts[i][0] * 100) + '%'; h.style.top = (pts[i][1] * 100) + '%'; });
    };
    img.onload = place; img.src = src;
    let drag = null;
    box.onpointerdown = (e) => {
      const b = box.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      const hi = e.target.dataset && e.target.dataset.h;
      drag = hi != null ? { h: Number(hi) } : (x > R.x0 && x < R.x1 && y > R.y0 && y < R.y1 ? { move: true, x, y, R: Object.assign({}, R) } : null);
      if (drag) box.setPointerCapture(e.pointerId);
    };
    box.onpointermove = (e) => {
      if (!drag) return;
      const b = box.getBoundingClientRect(); const x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
      const m = 0.05;
      if (drag.move) { const dx = x - drag.x, dy = y - drag.y, w = drag.R.x1 - drag.R.x0, hh = drag.R.y1 - drag.R.y0; R.x0 = Math.min(1 - w, Math.max(0, drag.R.x0 + dx)); R.y0 = Math.min(1 - hh, Math.max(0, drag.R.y0 + dy)); R.x1 = R.x0 + w; R.y1 = R.y0 + hh; }
      else { const h = drag.h; if (h === 0 || h === 3) R.x0 = Math.min(x, R.x1 - m); else R.x1 = Math.max(x, R.x0 + m); if (h === 0 || h === 1) R.y0 = Math.min(y, R.y1 - m); else R.y1 = Math.max(y, R.y0 + m); }
      place();
    };
    box.onpointerup = box.onpointercancel = () => { drag = null; };
    $('#c-rot', el).onclick = () => {
      const c = document.createElement('canvas'); c.width = img.naturalHeight; c.height = img.naturalWidth;
      const ctx = c.getContext('2d'); ctx.translate(c.width / 2, c.height / 2); ctx.rotate(Math.PI / 2); ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      src = c.toDataURL('image/jpeg', 0.92); R = { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.96 }; img.src = src;
    };
    $('#c-again', el).onclick = () => go('camera', { target: p.target }, true);
    $('#c-ok', el).onclick = () => $('#c-read', el).click();
    $('#c-read', el).onclick = async () => {
      const W = img.naturalWidth, H = img.naturalHeight;
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round((R.x1 - R.x0) * W)); c.height = Math.max(1, Math.round((R.y1 - R.y0) * H));
      c.getContext('2d').drawImage(img, R.x0 * W, R.y0 * H, c.width, c.height, 0, 0, c.width, c.height);
      if (p.target === 'circuit') { traceImg = c.toDataURL('image/jpeg', 0.92); go('ctrace', {}, true); return; }
      const L = showLoading('بقرا المسألة…');
      try {
        const r = await OCR.readImage(c, L.progress);
        L.close();
        cropImg = c.toDataURL('image/jpeg', 0.85);
        go('review', { text: r.text, from: 'camera', free: r.free, word: r.word, topic: r.topic, numbers: r.numbers });
      } catch (e) { L.close(); console.error(e); toast('مقدرتش أقرا الصورة. جرّب صورة أوضح أو اكتبها بنفسك'); go('review', { text: '', from: 'camera' }); }
    };
  };

  function showLoading(msg) {
    const d = document.createElement('div'); d.className = 'loading';
    d.innerHTML = '<div class="box"><div class="spin"></div><div style="font-weight:700" id="ld-t">' + esc(msg) + '</div><div class="bar"><i id="ld-b"></i></div><div class="note" id="ld-n">أول مرة بس بتاخد ثواني لتجهيز محرك القراءة</div></div>';
    document.body.appendChild(d);
    const MAP = { 'loading tesseract core': 'تجهيز محرك القراءة', 'initializing tesseract': 'تجهيز محرك القراءة', 'loading language traineddata': 'تحميل بيانات الحروف', 'initializing api': 'خلاص قربنا', 'recognizing text': 'بقرا المسألة' };
    return { progress: (s, p) => { const t = d.querySelector('#ld-t'), b = d.querySelector('#ld-b'); if (MAP[s]) t.textContent = MAP[s] + '…'; b.style.width = Math.round((p || 0) * 100) + '%'; }, close: () => d.remove() };
  }

  views.review = (el, p) => {
    const topic = p.topic;
    el.innerHTML = top('راجع المسألة') + `<div class="pad">
      ${p.from === 'camera' && cropImg ? '<div class="card" style="padding:8px"><img src="' + cropImg + '" alt="الصورة" style="width:100%;max-height:34vh;object-fit:contain;border-radius:12px;display:block"></div>' : ''}
      ${p.word ? `<div class="tips" style="margin-top:0;margin-bottom:12px"><h3>${IC.bulb} دي مسألة كلامية${topic ? ' عن ' + esc(topic.label.replace(/^(أداة|قوانين|قسم) /, '')) : ''}</h3>
        <div style="font-size:14px">حلّال بيقرا المعادلات والأرقام من الصورة، لكن مش بيفهم الكلام والرسومات (زي الدوائر والأشكال) من غير نت. ${topic ? 'افتح الأداة المناسبة واكتب فيها الأرقام دي:' : 'اكتب المعادلة بنفسك، أو اختار القانون المناسب من الفيزياء أو الكيمياء.'}</div>
        ${p.numbers && p.numbers.length ? '<div class="chips ltr" style="margin-top:8px">' + p.numbers.map(n => '<span class="chip">' + esc(n) + '</span>').join('') + '</div>' : ''}
        ${topic && topic.view === 'circuit' && cropImg ? '<button class="primary" id="r-trace" style="margin-top:10px">' + IC.cam + ' اقرا الدائرة من الصورة دي</button>' : ''}
        ${topic ? '<button class="' + (topic.view === 'circuit' && cropImg ? 'secondary' : 'primary') + '" id="r-topic" style="margin-top:10px">افتح ' + esc(topic.label) + '</button>' : ''}
        <details style="margin-top:10px"><summary style="cursor:pointer;font-size:13px;font-weight:700">النص اللي اتقرا من الصورة</summary><div class="ltr" style="white-space:pre-wrap;font-size:13px;margin-top:6px;text-align:left">${esc(p.free || '')}</div></details></div>` : ''}
      <div class="card" style="font-size:14px;color:var(--ink2)" id="r-msg"></div>
      <div class="editor"><textarea id="r-t" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="النص المقروء" placeholder="${p.word ? 'لو فيه معادلة في المسألة اكتبها هنا' : ''}"></textarea><div class="preview ltr" id="r-pv"></div></div>
      <div class="chips" style="margin-top:10px">${['^', '(', ')', '/', '*', '=', 'x', 'sqrt(', '∫ ', 'مشتقة ', ' dx'].map(k => '<button class="chip" data-k="' + esc(k) + '">' + esc(k.trim()) + '</button>').join('')}</div>
      <div style="height:12px"></div><button class="primary" id="r-go">حُلّ خطوة بخطوة</button>
      <div class="grid2" style="margin-top:10px"><button class="secondary" id="r-again">${p.from === 'draw' ? IC.pen + ' اكتب تاني' : IC.cam + ' صوّر تاني'}</button><button class="secondary" id="r-kb">${IC.kbd} لوحة المفاتيح</button></div></div>`;
    const ta = $('#r-t', el); ta.value = p.text || '';
    const upd = () => {
      const v = ta.value.trim(), ok = v && (OCR.parses(Core.digitsToLatin(v)) || /^(مشتقة|∫|lim|حلل|فك|بسط|تكامل|نهاية)/.test(v) || Chem.looksChemical(v));
      $('#r-pv', el).innerHTML = v && ok ? km(previewTex(ta.value), true) : '';
      $('#r-msg', el).innerHTML = !v ? (p.word ? 'مالقيتش معادلة جاهزة في الصورة.' : 'مقدرتش أقرا حاجة واضحة. قرّب الكاميرا من المعادلة بس، أو اكتبها بنفسك.') : ok ? 'ده اللي قريته. اتأكد إنه مطابق للمسألة وعدّل أي رمز غلط قبل الحل.' : '<span style="color:var(--bad);font-weight:700">النص ده مش معادلة مفهومة.</span> صلّحه هنا، أو صوّر المعادلة لوحدها من قريب.';
      $('#r-go', el).disabled = !ok;
    };
    ta.oninput = upd; upd();
    $$('[data-k]', el).forEach(b => b.onclick = () => { const s = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, s) + b.dataset.k + ta.value.slice(s); ta.focus(); ta.setSelectionRange(s + b.dataset.k.length, s + b.dataset.k.length); upd(); });
    $('#r-go', el).onclick = () => { const t = ta.value.replace(/□/g, '').trim(); if (t) solveAndShow(t); else toast('اكتب المسألة الأول'); };
    $('#r-again', el).onclick = () => go(p.from === 'draw' ? 'draw' : 'camera', {}, true);
    $('#r-kb', el).onclick = () => go('input', { text: ta.value });
    const tb = $('#r-topic', el); if (tb) tb.onclick = () => go(topic.view, topic.params || {});
    const tr = $('#r-trace', el); if (tr) tr.onclick = () => { traceImg = cropImg; go('ctrace', { kind: topic.params && topic.params.c ? 'C' : 'R' }); };
  };

  /* ================= الكتابة بخط اليد ================= */
  views.draw = (el) => {
    el.innerHTML = top('اكتب بإيدك', '', 'draw') + `<div class="pad">
      <div class="board"><canvas id="d-c"></canvas><span class="hint">اكتب المسألة في سطر واحد، وسيب مسافة بين كل رمز والتاني</span></div>
      <div class="tools"><button class="obtn" id="d-u">${IC.undo} تراجع</button><button class="obtn" id="d-x">${IC.trash} مسح</button></div>
      <div class="editor" style="margin-top:12px">
        <div style="font-size:13px;font-weight:700;color:var(--ink2)">اتقرا كده — لو رمز غلط دوس عليه واختار الصح:</div>
        <div class="symrow" id="d-sy"><span class="muted" style="font-size:13px">ابدأ اكتب وهيظهر هنا على طول</span></div>
        <div class="altbox hidden" id="d-alt"></div>
        <div class="preview ltr" id="d-pv"></div>
        <input id="d-t" class="ltr" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="المسألة كنص" placeholder="أو عدّل النص هنا" style="height:46px;border-radius:13px;border:1.5px solid var(--line);background:var(--soft);padding:0 12px;font-size:16px;text-align:left">
      </div>
      <div style="height:10px"></div><button class="primary" id="d-go" disabled>حُلّ خطوة بخطوة</button>
      <p class="note">نصايح: اكتب الأس صغير وفوق الرقم شوية، والكسر بخط عرضي طويل والبسط فوقه والمقام تحته. التعرّف بيتم على جهازك من غير نت.</p></div>`;
    const c = $('#d-c', el), ctx = c.getContext('2d');
    const strokes = []; let cur = null, res = null, sel = -1, edited = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const size = () => { const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); redraw(); };
    const css = (v, d) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || d;
    const redraw = () => {
      const r = c.getBoundingClientRect(); ctx.clearRect(0, 0, r.width, r.height);
      if (res && sel >= 0 && res.order[sel]) { const b = res.order[sel].b; ctx.fillStyle = css('--act', '#EEF2FF'); ctx.strokeStyle = css('--ac', '#4338CA'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b.x0 - 8, b.y0 - 8, b.w + 16, b.h + 16, 8) : ctx.rect(b.x0 - 8, b.y0 - 8, b.w + 16, b.h + 16); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = css('--ink', '#000'); ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const s of strokes.concat(cur ? [cur] : [])) { ctx.beginPath(); s.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]); ctx.stroke(); }
    };
    const show = () => {
      const t = $('#d-t', el);
      if (!res || !res.order.length) { $('#d-sy', el).innerHTML = '<span class="muted" style="font-size:13px">ابدأ اكتب وهيظهر هنا على طول</span>'; if (!edited) t.value = ''; }
      else {
        $('#d-sy', el).innerHTML = res.order.map((g, i) => '<button class="sym' + (i === sel ? ' on' : '') + '" data-i="' + i + '">' + esc(g.ch === '/' && g.bar ? '—' : g.ch) + '</button>').join('');
        $$('#d-sy .sym', el).forEach(b => b.onclick = () => { sel = sel === Number(b.dataset.i) ? -1 : Number(b.dataset.i); show(); redraw(); });
        if (!edited) t.value = OCR.relayout(res.groups, res.charH);
      }
      const alt = $('#d-alt', el);
      if (res && sel >= 0 && res.order[sel]) {
        const g = res.order[sel];
        alt.classList.remove('hidden');
        alt.innerHTML = g.alts.filter(a => a !== g.ch).slice(0, 24).map(a => '<button class="sym" data-a="' + esc(a) + '">' + esc(a) + '</button>').join('') + '<button class="sym del" data-a="⌫">حذف</button>';
        $$('[data-a]', alt).forEach(b => b.onclick = () => { g.ch = b.dataset.a; if (g.ch === '⌫') g.ch = ''; g.fixed = true; edited = false; sel = -1; show(); redraw(); });
      } else alt.classList.add('hidden');
      $('#d-pv', el).innerHTML = t.value.trim() ? km(previewTex(t.value), true) : '';
      $('#d-go', el).disabled = !t.value.trim();
    };
    const recognize = async () => {
      if (!strokes.length) { res = null; sel = -1; show(); return; }
      try {
        const r = await OCR.readStrokes(strokes.map(s => s.slice()));
        // نحافظ على تصحيحات المستخدم للرموز اللي ماتغيرتش
        const old = res ? res.order : [];
        r.order = r.groups.filter(g => g.ch !== undefined).slice().sort((a, b) => a.b.cx - b.b.cx);
        r.order.forEach(g => { const o = old.find(x => x.fixed && Math.abs(x.b.cx - g.b.cx) < 3 && Math.abs(x.b.cy - g.b.cy) < 3 && x.st.length === g.st.length); if (o) { g.ch = o.ch; g.fixed = true; } });
        res = r; sel = -1; edited = false; show(); redraw();
      } catch (e) { console.error(e); }
    };
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); cur = [pos(e)]; sel = -1; redraw(); };
    c.onpointermove = (e) => { if (!cur) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of evs) cur.push(pos(ev)); redraw(); };
    let tmr = null;
    c.onpointerup = c.onpointercancel = () => { if (cur) { strokes.push(cur); cur = null; redraw(); clearTimeout(tmr); tmr = setTimeout(recognize, 350); } };
    $('#d-u', el).onclick = () => { strokes.pop(); recognize(); redraw(); };
    $('#d-x', el).onclick = () => { strokes.length = 0; res = null; sel = -1; edited = false; $('#d-t', el).value = ''; show(); redraw(); };
    $('#d-t', el).oninput = () => { edited = true; $('#d-pv', el).innerHTML = $('#d-t', el).value.trim() ? km(previewTex($('#d-t', el).value), true) : ''; $('#d-go', el).disabled = !$('#d-t', el).value.trim(); };
    $('#d-go', el).onclick = () => { const t = $('#d-t', el).value.replace(/□|\?/g, '').trim(); if (t) solveAndShow(t); };
    // لما المستخدم يختار رمز صح نعلّمه عشان مايتغيرش مع الكتابة
    setTimeout(size, 20);
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(c);
    return () => { if (ro) ro.disconnect(); clearTimeout(tmr); };
  };

  /* ================= الأدوات ================= */
  views.tools = (el) => {
    el.innerHTML = '<div class="top"><h1 style="padding-inline-start:6px">الأدوات</h1></div><div class="pad"><div class="list">' + [
      ['circuit', 'p', 'Ω', 'الدوائر الكهربية', 'مقاومة وسعة مكافئة · تيار وجهد كل عنصر'], ['units', 'p', '⇄', 'تحويل الوحدات', 'طول · كتلة · سرعة · ضغط · طاقة · حرارة'], ['constants', 'p', 'c', 'الثوابت الفيزيائية والكيميائية', 'سرعة الضوء · بلانك · أفوجادرو'], ['ptable', 'c', 'Fe', 'الجدول الدوري', '118 عنصر'],
      ['graph', 'g', 'f(x)', 'الرسم البياني', 'لحد 6 دوال مع التحليل'], ['physics', 'p', 'F', 'قوانين الفيزياء', Phys.formulas.length + ' قانون'], ['math', 'm', '∑', 'أنواع مسائل الرياضيات', 'أمثلة جاهزة لكل نوع'], ['help', 'm', '؟', 'إزاي أكتب المسائل', 'دليل الكتابة والأوامر']
    ].map(([v, c, i, t, s]) => `<button class="item" data-go="${v}"><span class="ico ${c} ltr" style="font-size:14px">${i}</span><span class="tx"><span class="tt">${t}</span><span class="ts">${s}</span></span>${IC.chev}</button>`).join('') + '</div></div>';
    bindGo(el);
  };
  views.units = (el) => {
    const fam = { 'الطول': 'length', 'الكتلة': 'mass', 'الزمن': 'time', 'السرعة': 'speed', 'العجلة': 'accel', 'القوة': 'force', 'الطاقة': 'energy', 'القدرة': 'power', 'الضغط': 'pressure', 'الحجم': 'volume', 'المساحة': 'area', 'درجة الحرارة': 'temp', 'الكثافة': 'density', 'الشحنة': 'charge', 'التيار': 'current', 'الجهد': 'voltage', 'التردد': 'freq', 'الزوايا': 'angle' };
    const extra = { length: ['in', 'ft', 'mi', 'yd'], mass: ['lb', 'oz'], speed: ['mi/h', 'ft/s'], temp: ['degF'], volume: ['gal'], pressure: ['psi'], energy: ['Wh'] };
    let f = 'length';
    el.innerHTML = top('تحويل الوحدات') + `<div class="pad"><div class="card">
      <div class="field"><label for="u-f">النوع</label><select id="u-f">${Object.entries(fam).map(([n, k]) => '<option value="' + k + '">' + n + '</option>').join('')}</select></div>
      <div class="field"><label for="u-v">القيمة</label><div class="inrow"><input id="u-v" type="text" inputmode="decimal" value="1"><select id="u-a"></select></div></div>
      <div class="field"><label for="u-b">إلى</label><div class="inrow"><input id="u-r" readonly aria-label="الناتج"><select id="u-b"></select></div></div>
      <div id="u-all"></div></div></div>`;
    const opts = () => { const list = (Phys.units[f] || []).concat(extra[f] || []).filter(Boolean); ['#u-a', '#u-b'].forEach((s, i) => { $(s, el).innerHTML = list.map(u => '<option value="' + u + '">' + u.replace(/^degC$/, '°C').replace('degF', '°F').replace('ohm', 'Ω') + '</option>').join(''); if (i) $(s, el).selectedIndex = Math.min(1, list.length - 1); }); conv(); };
    const conv = () => {
      const v = Number(String($('#u-v', el).value).replace(',', '.')), a = $('#u-a', el).value, b = $('#u-b', el).value;
      if (!isFinite(v)) { $('#u-r', el).value = ''; return; }
      try {
        $('#u-r', el).value = Phys.fmtSci(math.unit(v, a).toNumber(b));
        const list = (Phys.units[f] || []).concat(extra[f] || []);
        $('#u-all', el).innerHTML = '<div class="tbwrap"><table class="tb">' + list.map(u => '<tr><td>' + u.replace(/^degC$/, '°C').replace('degF', '°F') + '</td><td>' + Phys.fmtSci(math.unit(v, a).toNumber(u)) + '</td></tr>').join('') + '</table></div>';
      } catch (e) { $('#u-r', el).value = '—'; }
    };
    $('#u-f', el).onchange = (e) => { f = e.target.value; opts(); };
    ['#u-v', '#u-a', '#u-b'].forEach(s => { $(s, el).oninput = conv; $(s, el).onchange = conv; });
    opts();
  };
  views.constants = (el) => {
    el.innerHTML = top('الثوابت') + '<div class="pad"><div class="card"><div class="tbwrap"><table class="tb" style="width:100%"><tr><th>الثابت</th><th>الرمز</th><th>القيمة</th><th>الوحدة</th></tr>' + Phys.constants.map(r => '<tr><td style="text-align:right;direction:rtl">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>').join('') + '</table></div></div></div>';
  };
  views.help = (el) => {
    const rows = [['معادلة', '2x + 5 = 13'], ['أسس', 'x^2  أو  x²'], ['ضرب', '3x  أو  3*x  أو  2(x+1)'], ['كسر', '(x+1)/(x-2)'], ['جذر', 'sqrt(x)  أو  √x'], ['نظام معادلات', '2x + y = 7, x - y = 2'], ['متباينة', 'x^2 - 4 < 0'], ['مشتقة', 'مشتقة x^3 sin(x)'], ['مشتقة عند نقطة', 'مشتقة x^2 عند x = 3'], ['تكامل', '∫ x e^x dx'], ['تكامل محدد', '∫_0^2 x^2 dx  أو  تكامل من 0 إلى 2 x^2'], ['نهاية', 'lim x->2 (x^2-4)/(x-2)'], ['تحليل', 'حلل x^2 - 9'], ['فك أقواس', 'فك (x+3)^2'], ['لوغاريتم', 'log(100) عشري ، ln(x) طبيعي ، log_2(8)'], ['مثلثات', 'sin(30°)  أو  جا س = ٠.٥'], ['مصفوفة', '[[1,2],[3,4]]'], ['إحصاء', '4, 8, 15, 16, 23'], ['ق.م.أ', 'gcd(12, 18)'], ['وحدات', '72 km/h to m/s'], ['كيمياء', 'Fe + O2 -> Fe2O3  أو  H2SO4'], ['رسم', 'ارسم sin(x), x^2']];
    el.innerHTML = top('إزاي أكتب المسائل') + '<div class="pad"><div class="card" style="font-size:14px">التطبيق بيفهم الرموز العربية كمان: س، ص، جا، جتا، ظا، لو، والأرقام العربية ١٢٣.</div><div class="card"><div class="tbwrap"><table class="tb" style="width:100%">' + rows.map(r => '<tr><td style="text-align:right;direction:rtl;font-weight:700">' + esc(r[0]) + '</td><td class="ltr">' + esc(r[1]) + '</td></tr>').join('') + '</table></div></div></div>';
  };

  /* ================= السجل ================= */
  views.history = (el) => {
    let q = '', onlyFav = false;
    el.innerHTML = '<div class="top"><h1 style="padding-inline-start:6px">السجل</h1></div><div class="pad"><input class="search" id="h-s" placeholder="دوّر في حلولك" aria-label="بحث"><div class="seg" style="margin-bottom:10px"><button class="on" data-f="0">الكل</button><button data-f="1">المفضلة ★</button></div><div class="list" id="h-l"></div></div>';
    const draw = () => {
      const list = history_.filter(h => (!onlyFav || h.fav) && (!q || (h.raw + ' ' + (h.kindAr || '') + ' ' + (h.title || '')).toLowerCase().includes(q.toLowerCase())));
      $('#h-l', el).innerHTML = list.length ? list.slice(0, 200).map(histItem).join('') : '<div class="empty">' + (history_.length ? 'مفيش نتايج' : 'لسه ماحلّيتش مسائل. ابدأ من الرئيسية!') + '</div>';
      bindHist(el);
    };
    $('#h-s', el).oninput = (e) => { q = e.target.value.trim(); draw(); };
    $$('[data-f]', el).forEach(b => b.onclick = () => { onlyFav = b.dataset.f === '1'; $$('[data-f]', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  };

  /* ================= الإعدادات ================= */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  views.settings = (el) => {
    const seg = (key, opts) => '<div class="seg" data-key="' + key + '">' + opts.map(([v, n]) => '<button data-v="' + v + '" class="' + (String(settings[key]) === String(v) ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
    el.innerHTML = '<div class="top"><h1 style="padding-inline-start:6px">الإعدادات</h1></div><div class="pad">' +
      '<div class="card"><div class="field"><label>عدد الأرقام العشرية</label>' + seg('decimals', [[2, '2'], [3, '3'], [4, '4'], [6, '6']]) + '</div>' +
      '<div class="field"><label>وحدة الزوايا في المثلثات' + HallalHelp.btn('angle') + '</label>' + seg('angle', [['rad', 'راديان'], ['deg', 'درجات °']]) + '</div>' +
      '<div class="field" style="margin-bottom:0"><label>المظهر</label>' + seg('theme', [['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'غامق']]) + '</div></div>' +
      '<div class="card"><div class="row"><div><div style="font-weight:700">العمل بدون إنترنت' + HallalHelp.btn('offline') + '</div><div class="note" id="st-off" style="margin:0">بيتأكد…</div></div></div>' +
      '<div class="row" id="st-inst-row"><div><div style="font-weight:700">ثبّت التطبيق على الشاشة الرئيسية</div><div class="note" style="margin:0">يفتح زي أي تطبيق ومن غير متصفح</div></div><button class="obtn" id="st-inst" style="min-height:42px">تثبيت</button></div></div>' +
      '<div class="card"><div style="font-weight:700;margin-bottom:4px">بياناتك</div><div class="note" style="margin-top:0">كل حاجة محفوظة على الجهاز ده بس (' + history_.length + ' حل في السجل). مفيش أي رفع لأي سيرفر.</div>' +
      '<div class="grid2" style="margin-top:10px"><button class="secondary" id="st-exp">نسخة احتياطية</button><button class="secondary" id="st-imp">استرجاع نسخة</button></div>' +
      '<button class="secondary" id="st-clr" style="margin-top:8px;color:var(--bad)">' + IC.trash + ' مسح السجل</button></div>' +
      '<div class="card" style="text-align:center"><div style="font-weight:800;font-size:18px">حلّال</div><div class="note" style="margin:2px 0">نسخة ' + VERSION + '</div><div class="note">رياضيات · فيزياء · كيمياء — بالكاميرا وخط الإيد ولوحة المفاتيح، وكله على جهازك.</div></div></div>';
    $$('.seg[data-key] button', el).forEach(b => b.onclick = () => {
      const k = b.parentElement.dataset.key; let v = b.dataset.v; if (k === 'decimals') v = Number(v);
      settings[k] = v; save(KEYS.settings, settings); applySettings();
      $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b));
    });
    // حالة العمل بدون نت
    (async () => {
      const t = $('#st-off', el);
      try {
        if (!('caches' in window)) { t.textContent = 'المتصفح ده مش بيدعم الحفظ بدون نت'; return; }
        const core = await caches.match('vendor/math.js'), ocr = await caches.match('vendor/ocr/eng.traineddata.gz');
        t.textContent = core && ocr ? '✓ جاهز تماماً — الحل والكاميرا وخط الإيد شغالين من غير نت' : core ? '✓ الحل شغال من غير نت · ملفات الكاميرا بتتحمل…' : 'افتح التطبيق مرة وانت متصل عشان يتحفظ';
      } catch (e) { t.textContent = '—'; }
    })();
    const ib = $('#st-inst', el);
    if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) $('#st-inst-row', el).classList.add('hidden');
    ib.onclick = async () => { if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* */ } installEvt = null; } else toast('من قايمة المتصفح (⋮) اختار "إضافة للشاشة الرئيسية"'); };
    $('#st-exp', el).onclick = () => {
      const data = { app: 'hallal', version: VERSION, date: new Date().toISOString(), history: history_, settings, graph: load(KEYS.graph, []) };
      const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'hallal-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('اتحفظت النسخة في التنزيلات');
    };
    $('#st-imp', el).onclick = () => {
      const f = $('#backuppick'); f.value = '';
      f.onchange = () => { const file = f.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => {
        try {
          const d = JSON.parse(r.result); if (d.app !== 'hallal' || !Array.isArray(d.history)) throw 0;
          const ids = new Set(history_.map(h => h.id)); let n = 0;
          d.history.forEach(h => { if (h && h.id && !ids.has(h.id)) { history_.push(h); n++; } });
          history_.sort((a, b) => b.ts - a.ts); save(KEYS.history, history_);
          if (d.graph) save(KEYS.graph, d.graph);
          toast('اترجع ' + n + ' حل'); render('settings', {});
        } catch (e) { toast('الملف ده مش نسخة احتياطية من حلّال'); }
      }; r.readAsText(file); };
      f.click();
    };
    $('#st-clr', el).onclick = () => { if (!history_.length) return; if (confirm('متأكد إنك عايز تمسح كل السجل؟ المفضلة هتتمسح كمان.')) { history_ = []; save(KEYS.history, history_); toast('اتمسح السجل'); render('settings', {}); } };
  };

  /* ================= بداية ================= */
  const st = history.state;
  if (st && st.v && views[st.v] && st.v !== 'camera' && st.v !== 'crop') render(st.v, st.p); else go('home', {}, true);

  // Service Worker
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('sw.js');
        reg.addEventListener('updatefound', () => { const w = reg.installing; if (!w) return; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('في تحديث جديد — اقفل التطبيق وافتحه تاني'); }); });
      } catch (e) { /* */ }
    });
  }
})();
