/* حلّال — قراءة المسائل من الصور وخط اليد (بدون إنترنت) */
(function (G) {
  'use strict';
  const OCR = {};
  let worker = null, workerPromise = null, mode = null;

  OCR.ready = () => !!worker;
  OCR.init = function (onProgress) {
    if (worker) return Promise.resolve(worker);
    if (workerPromise) return workerPromise;
    workerPromise = (async () => {
      const base = new URL('vendor/ocr/', location.href).href;
      const w = await Tesseract.createWorker('eng', 1, {
        workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true, workerBlobURL: false,
        logger: (m) => { if (onProgress && m && typeof m.progress === 'number') onProgress(m.status, m.progress); }
      });
      worker = w;
      return w;
    })().catch((e) => { workerPromise = null; throw e; });
    return workerPromise;
  };

  async function setMode(m) {
    if (mode === m) return;
    if (m === 'line' || m === 'block') await worker.setParameters({ tessedit_pageseg_mode: m === 'line' ? '7' : '6', tessedit_char_whitelist: '0123456789xyzabcnt+-=*/^().,<>[]|%!:' , preserve_interword_spaces: '1' });
    if (m === 'sparse') await worker.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.Ω', preserve_interword_spaces: '0' });
    if (m === 'free') await worker.setParameters({ tessedit_pageseg_mode: '3', tessedit_char_whitelist: '', preserve_interword_spaces: '0' });
    if (m === 'glyphs') await worker.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789xyabcnt()/' });
    mode = m;
  }

  /* ---------- تجهيز الصورة ---------- */
  /** رمادي + عتبة متكيفة (ساوفولا مبسطة) + تكبير */
  OCR.preprocess = function (src, targetH = 1100) {
    const w0 = src.width, h0 = src.height;
    const k = Math.min(4, targetH / h0);
    const W = Math.round(w0 * k), H = Math.round(h0 * k);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, W, H);
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    const g = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    // صورة تكاملية
    const S = new Float64Array((W + 1) * (H + 1)), S2 = new Float64Array((W + 1) * (H + 1));
    for (let y = 1; y <= H; y++) { let r = 0, r2 = 0; for (let x = 1; x <= W; x++) { const v = g[(y - 1) * W + x - 1]; r += v; r2 += v * v; S[y * (W + 1) + x] = S[(y - 1) * (W + 1) + x] + r; S2[y * (W + 1) + x] = S2[(y - 1) * (W + 1) + x] + r2; } }
    const R = Math.max(8, Math.round(Math.min(W, H) / 22));
    let dark = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
      const n = (x1 - x0) * (y1 - y0);
      const s = S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0];
      const s2 = S2[y1 * (W + 1) + x1] - S2[y0 * (W + 1) + x1] - S2[y1 * (W + 1) + x0] + S2[y0 * (W + 1) + x0];
      const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m));
      const t = m * (1 + 0.2 * (sd / 128 - 1));
      const v = g[y * W + x] < t - 4 ? 0 : 255;
      if (!v) dark++;
      const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    // لو الخلفية غامقة (سبورة) نعكس
    if (dark > W * H * 0.5) for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 255 - d[i]; }
    ctx.putImageData(img, 0, 0);
    return cv;
  };

  /** رمادي + شد التباين + تكبير (من غير عتبة) */
  OCR.gray = function (src, targetH = 1100, minCh) {
    const k = Math.min(4, targetH / src.height);
    const W = Math.round(src.width * k), H = Math.round(src.height * k);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, W, H);
    const img = ctx.getImageData(0, 0, W, H), d = img.data, hist = new Array(256).fill(0);
    for (let i = 0; i < d.length; i += 4) { const g = minCh ? Math.min(d[i], d[i + 1], d[i + 2]) : Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); d[i] = g; hist[g]++; }
    const n = W * H; let lo = 0, hi = 255, acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.01) { lo = i; break; } }
    acc = 0; for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.01) { hi = i; break; } }
    let mean = 0; for (let i = 0; i < d.length; i += 4) mean += d[i]; mean /= n;
    const inv = mean < 110;
    for (let i = 0; i < d.length; i += 4) { let v = Math.max(0, Math.min(255, (d[i] - lo) * 255 / Math.max(1, hi - lo))); if (inv) v = 255 - v; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    return cv;
  };

  /* ---------- تصحيح النص ---------- */
  OCR.cleanText = function (t) {
    let s = String(t || '').replace(/\n+/g, '\n').trim();
    s = s.replace(/[“”"'`’]/g, '').replace(/—|–/g, '-').replace(/×/g, '*');
    // حروف شبه أرقام وسط أرقام
    s = s.replace(/(?<=\d)[oO](?=\d|\b)/g, '0').replace(/(?<=\d)[lI|](?=\d)/g, '1').replace(/\b[lI](?=\d)/g, '1')
         .replace(/(?<=\d)S(?=\d)/g, '5').replace(/(?<=[0-9])\s*X\s*(?=[0-9])/g, '*').replace(/X/g, 'x').replace(/Y/g, 'y');
    s = s.replace(/\s*([=+\-<>])\s*/g, ' $1 ').replace(/ +/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')');
    s = s.replace(/^\s*[.,:;]+|[.,:;]+\s*$/g, '');
    return s.trim();
  };

  /** نبني النص مع اكتشاف الأسس من أماكن الحروف */
  function fromSymbols(data) {
    const lines = [];
    for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
      const syms = [];
      for (const w of l.words || []) { for (const s of w.symbols || []) syms.push(s); syms.push({ space: true }); }
      const real = syms.filter(s => !s.space && s.text && s.bbox);
      if (!real.length) continue;
      const hs = real.filter(s => /[0-9a-z(]/i.test(s.text)).map(s => s.bbox.y1 - s.bbox.y0).sort((a, b) => a - b);
      const medH = hs.length ? hs[Math.floor(hs.length / 2)] : 20;
      const bases = real.filter(s => /[0-9acenmrsuvwxz]/.test(s.text)).map(s => s.bbox.y1).sort((a, b) => a - b);
      const base = bases.length ? bases[Math.floor(bases.length / 2)] : Math.max(...real.map(s => s.bbox.y1));
      let out = '', inSup = false;
      for (const s of syms) {
        if (s.space) { if (!inSup) out += ' '; continue; }
        const h = s.bbox.y1 - s.bbox.y0;
        const sup = s.bbox.y1 < base - medH * 0.32 && h < medH * 0.85 && h > medH * 0.3 && (inSup ? /[0-9a-z+\-]/i.test(s.text) : /[0-9a-z]/i.test(s.text)) && /[0-9a-z)]$/i.test(out.trim());
        if (sup && !inSup) { out = out.replace(/\s+$/, ''); out += '^('; inSup = true; }
        else if (!sup && inSup) { out += ')'; inSup = false; }
        out += s.text;
      }
      if (inSup) out += ')';
      lines.push(out.replace(/\^\((\w)\)/g, '^$1'));
    }
    return lines.join('\n');
  }

  function parses(t) {
    try {
      const n = Core.normalize(t); if (!n || /[\[\]]/.test(n)) return false;
      const parts = n.split(/\n|;/);
      return parts.every(x => { const c = HallalAlg.splitCmp(x); if (c) { math.parse(c.l); math.parse(c.r); return c.l.trim() && c.r.trim(); } math.parse(x); return true; });
    } catch (e) { return false; }
  }

  /** يقرا صورة مسألة (كانفاس مقصوص) */
  OCR.readImage = async function (canvas, onProgress) {
    await OCR.init(onProgress);
    const block = canvas.height > canvas.width * 0.38;
    await setMode(block ? 'block' : 'line');
    // نجرّب كذا حجم ومعالجة، وناخد أوضح قراءة
    const H = block ? [700, 1100] : [90, 130, 190, 280];
    const passes = H.map(h => OCR.gray(canvas, h)).concat([OCR.preprocess(canvas, block ? 900 : 200)]);
    let res = null, best = -1;
    for (const pre of passes) {
      const r = await worker.recognize(pre, {}, { text: true, blocks: true });
      let t = ''; try { t = OCR.cleanText(fromSymbols(r.data)); } catch (e) { t = OCR.cleanText(r.data.text); }
      const sc = r.data.confidence + (parses(t) ? 30 : 0) + Math.min(t.replace(/\s/g, '').length, 24) * 0.8 + (/^[^(]*\)/.test(t) ? -15 : 0);
      if (sc > best) { best = sc; res = r; res._img = pre; }
    }
    const pre = res._img;
    let txt = '';
    try { txt = fromSymbols(res.data); } catch (e) { txt = ''; }
    if (!txt.trim()) txt = res.data.text || '';
    let text = OCR.cleanText(txt);
    // قراءة تانية من غير قيود عشان نعرف لو الصورة فيها كلام (مسألة كلامية أو رسمة)
    let free = '';
    try { await setMode('free'); const r2 = await worker.recognize(OCR.gray(canvas, block ? 1100 : 220)); free = (r2.data.text || '').replace(/[ \t]+/g, ' ').trim(); } catch (e) { free = ''; }
    const words = (free.match(/[A-Za-z]{3,}/g) || []).filter(w => !/^(sin|cos|tan|log|sqrt|lim)$/i.test(w));
    const word = words.length >= 4;
    const topic = OCR.topic(free);
    if (word) { const m = OCR.extractMath(free); text = m || (parses(text) ? text : ''); }
    const numbers = word ? [...new Set((free.match(/\d+(?:\.\d+)?/g) || []))].slice(0, 16) : [];
    return { text, confidence: res.data.confidence, image: pre, free: word ? free : '', word, topic, numbers };
  };

  /** يقرا الحروف (أسماء النقط) والأرقام (القيم) وأماكنهم من صورة دائرة */
  OCR.readLabels = async function (canvas, onProgress) {
    await OCR.init(onProgress);
    const out = { letters: [], numbers: [] };
    const add = (t, x, y, h) => {
      if (/^[A-HKMNPR-Z]$/.test(t)) { if (!out.letters.some(o => o.t === t)) out.letters.push({ t, x, y, h }); }
      else if (/^\d+(\.\d+)?$/.test(t)) { if (!out.numbers.some(o => o.t === t && Math.hypot(o.x - x, o.y - y) < Math.max(10, h))) out.numbers.push({ t, x, y, h }); }
    };
    const maxS = 2600 / Math.max(canvas.width, canvas.height);
    for (const [psm, k, minCh, wl] of [['11', 3, 1, 0], ['6', 3, 1, 0], ['11', 2, 0, 0], ['6', 4, 0, 0], ['11', 3, 2, 1], ['11', 2, 2, 1]]) {
      const k2 = Math.min(k, maxS);
      await worker.setParameters({ tessedit_pageseg_mode: psm, tessedit_char_whitelist: wl ? '0123456789.' : '', preserve_interword_spaces: '0' }); mode = null;
      const src = minCh === 2 ? OCR.preprocess(canvas, canvas.height * k2) : OCR.gray(canvas, canvas.height * k2, minCh);
      const r = await worker.recognize(src, {}, { blocks: true });
      for (const b of r.data.blocks || []) for (const pg of b.paragraphs || []) for (const l of pg.lines || []) for (const w of l.words || []) {
        let t = (w.text || '').replace(/[ΩQ]$/, '').replace(/[^A-Za-z0-9.]/g, '');
        if (!t || w.confidence < 30) continue;
        if (/^[a-z]$/.test(t) && 'cdeb'.includes(t)) t = t.toUpperCase();
        if (/^[Il|]$/.test(t)) t = '1'; if (t === 'O') t = '0'; if (t === 'S') t = '5';
        const x = (w.bbox.x0 + w.bbox.x1) / 2 / k2, y = (w.bbox.y0 + w.bbox.y1) / 2 / k2, h = (w.bbox.y1 - w.bbox.y0) / k2;
        // كلمة طويلة: نشوف لو فيها رقم لوحده
        if (t.length > 4 && !/^\d/.test(t)) continue;
        add(t, x, y, h);
      }
    }
    return out;
  };

  /** نطلّع سطر معادلة من وسط كلام */
  OCR.extractMath = function (free) {
    const cands = [];
    for (const line of free.split(/\n+/)) {
      const ms = line.match(/[0-9xyz()+\-−*/^=.,\s²³]{5,}/g) || [];
      for (let m of ms) { m = OCR.cleanText(m); if (/[=<>]/.test(m) && /[0-9xyz]/.test(m) && parses(m)) cands.push(m); }
    }
    return cands.sort((a, b) => b.length - a.length)[0] || '';
  };
  /** نخمّن موضوع المسألة من الكلام */
  OCR.topic = function (t) {
    const s = String(t || '').toLowerCase();
    const T = [
      [/resist|circuit|ohm|Ω|series|parallel|bridge|wheatstone|equivalent/, { view: 'circuit', label: 'أداة الدوائر الكهربية' }],
      [/capacit|farad/, { view: 'circuit', params: { c: { kind: 'C', from: 'A', to: 'B', items: [{ a: 'A', b: 'C', v: '' }, { a: 'C', b: 'B', v: '' }] } }, label: 'أداة الدوائر (مكثفات)' }],
      [/current|voltage|volt|ampere|charge|coulomb|power dissipat/, { view: 'physcat', params: { cat: 'الكهرباء' }, label: 'قوانين الكهرباء' }],
      [/velocity|speed|accelerat|displacement|distance|projectile|free fall|motion/, { view: 'physcat', params: { cat: 'الحركة' }, label: 'قوانين الحركة' }],
      [/force|newton|friction|weight|mass of|spring|torque/, { view: 'physcat', params: { cat: 'القوى وقوانين نيوتن' }, label: 'قوانين القوى' }],
      [/energy|work done|kinetic|potential|power/, { view: 'physcat', params: { cat: 'الشغل والطاقة' }, label: 'قوانين الشغل والطاقة' }],
      [/pressure|density|fluid|buoyan/, { view: 'physcat', params: { cat: 'الضغط والموائع' }, label: 'قوانين الضغط والموائع' }],
      [/heat|temperature|specific heat|thermal/, { view: 'physcat', params: { cat: 'الحرارة' }, label: 'قوانين الحرارة' }],
      [/gas|boyle|charles/, { view: 'physcat', params: { cat: 'الغازات' }, label: 'قوانين الغازات' }],
      [/wave|frequency|wavelength|lens|refract|pendulum/, { view: 'physcat', params: { cat: 'الموجات والضوء' }, label: 'قوانين الموجات والضوء' }],
      [/mole|molar|balance|reaction|compound|ph\b|concentration/, { view: 'chem', label: 'قسم الكيمياء' }],
      [/area|perimeter|volume|triangle|circle|radius|rectangle|cylinder|sphere|cone/, { view: 'physics', params: { geo: 1 }, label: 'الهندسة والأشكال' }],
      [/derivative|differentiat/, { view: 'input', params: { mcat: 'تفاضل', text: '' }, label: 'التفاضل' }],
      [/integra/, { view: 'input', params: { mcat: 'تكامل', text: '' }, label: 'التكامل' }]
    ];
    for (const [re, v] of T) if (re.test(s)) return v;
    return null;
  };
  OCR.parses = (t) => parses(t);

  /* ---------- خط اليد: تقسيم الضربات لرموز ---------- */
  const bbox = (pts) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
  const merge = (a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), get w() { return this.x1 - this.x0; }, get h() { return this.y1 - this.y0; }, get cx() { return (this.x0 + this.x1) / 2; }, get cy() { return (this.y0 + this.y1) / 2; } });
  const isHLine = (st, b) => b.w > 8 && b.h < Math.max(6, b.w * 0.28);
  function straightness(pts, b) {
    const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1]; const L = Math.hypot(bx - ax, by - ay) || 1;
    let mx = 0; for (const [x, y] of pts) mx = Math.max(mx, Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / L);
    return mx / Math.max(b.w, b.h, 1);
  }

  function groupStrokes(strokes) {
    const items = strokes.filter(s => s.length > 1).map(s => ({ pts: s, b: bbox(s) }));
    if (!items.length) return [];
    const hs = items.map(i => i.b.h).filter(h => h > 10).sort((a, b) => a - b);
    const charH = hs.length ? hs[Math.floor(hs.length / 2)] : 40;
    const groups = [];
    for (const it of items) {
      const hl = isHLine(it.pts, it.b);
      const wide = hl && it.b.w > charH * 1.1;
      let target = null;
      for (let gi = groups.length - 1; gi >= Math.max(0, groups.length - 3); gi--) {
        const g = groups[gi];
        if (g.bar || g.wideLine || wide) continue;
        const ov = Math.min(g.b.x1, it.b.x1) - Math.max(g.b.x0, it.b.x0);
        const minW = Math.max(4, Math.min(g.b.w, it.b.w));
        const vgap = Math.max(0, Math.max(g.b.y0, it.b.y0) - Math.min(g.b.y1, it.b.y1));
        const contains = (it.b.cx > g.b.x0 - 2 && it.b.cx < g.b.x1 + 2) || (g.b.cx > it.b.x0 - 2 && g.b.cx < it.b.x1 + 2);
        if ((ov > minW * 0.35 || contains) && vgap < charH * 0.6) { target = g; break; }
        // نقطة صغيرة فوق (i)
        if (it.b.w < charH * 0.2 && it.b.h < charH * 0.2 && ov > -charH * 0.2 && vgap < charH * 0.5 && g.b.y0 > it.b.y1) { target = g; break; }
      }
      if (target) { target.st.push(it); target.b = merge(target.b, it.b); }
      else groups.push({ st: [it], b: Object.assign({}, it.b), bar: false, wideLine: wide });
    }
    // خطوط الكسر: خط عريض فوقه وتحته رموز
    for (const g of groups) {
      if (!g.wideLine) continue;
      const above = groups.some(o => o !== g && o.b.cx > g.b.x0 && o.b.cx < g.b.x1 && o.b.y1 < g.b.cy);
      const below = groups.some(o => o !== g && o.b.cx > g.b.x0 && o.b.cx < g.b.x1 && o.b.y0 > g.b.cy);
      if (above && below) g.bar = true;
    }
    // خطين عريضين فوق بعض (ومش كسر) = علامة يساوي
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      const a = groups[i], b = groups[j];
      if (!a || !b || a.bar || b.bar || !a.wideLine || !b.wideLine) continue;
      const ov = Math.min(a.b.x1, b.b.x1) - Math.max(a.b.x0, b.b.x0);
      if (ov > Math.min(a.b.w, b.b.w) * 0.5 && Math.abs(a.b.cy - b.b.cy) < charH * 0.7) { a.st.push(...b.st); a.b = merge(a.b, b.b); a.wideLine = false; groups.splice(j, 1); j--; }
    }
    groups.charH = charH;
    return groups;
  }

  /** تعرّف بالشكل على الرموز السهلة */
  function shapeGuess(g, charH) {
    const st = g.st;
    const lines = st.map(s => ({ s, h: isHLine(s.pts, s.b), v: s.b.w < Math.max(6, s.b.h * 0.3), str: straightness(s.pts, s.b) }));
    if (g.bar) return '/';
    if (st.length === 1) {
      const s = st[0], b = s.b;
      if (lines[0].h) return '-';
      if (b.w < charH * 0.22 && b.h < charH * 0.22) return '.';
      if (b.h > b.w * 1.6) {
        const str = lines[0].str;
        if (str < 0.1 && b.w < b.h * 0.6) { const [ax, ay] = s.pts[0], [bx, by] = s.pts[s.pts.length - 1]; const slope = Math.abs(bx - ax) / Math.max(1, Math.abs(by - ay)); return slope > 0.3 ? '/' : '1'; }
        // قوس: نشوف نقطة النص بالنسبة للأطراف
        const mid = s.pts[Math.floor(s.pts.length / 2)], ends = (s.pts[0][0] + s.pts[s.pts.length - 1][0]) / 2;
        if (str > 0.14 && b.h > charH * 0.9 && b.w < b.h * 0.42) return mid[0] < ends ? '(' : ')';
      }
    }
    if (st.length === 2) {
      const [a, b] = lines;
      if (a.h && b.h) return '=';
      if ((a.h && b.v) || (a.v && b.h)) return '+';
      const diag = (l) => !l.h && !l.v && l.str < 0.12;
      if (diag(a) && diag(b)) {
        const sl = (s) => { const [ax, ay] = s.pts[0], [bx, by] = s.pts[s.pts.length - 1]; return (by - ay) / ((bx - ax) || 1e-6); };
        if (Math.sign(sl(a.s)) !== Math.sign(sl(b.s))) return 'x';
      }
    }
    return null;
  }

  function renderGlyph(g, size = 72) {
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
    const pad = size * 0.18, s = (size - 2 * pad) / Math.max(g.b.w, g.b.h, 1);
    const ox = pad + ((size - 2 * pad) - g.b.w * s) / 2, oy = pad + ((size - 2 * pad) - g.b.h * s) / 2;
    ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(3, size * 0.075); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const it of g.st) { ctx.beginPath(); it.pts.forEach(([x, y], i) => { const X = ox + (x - g.b.x0) * s, Y = oy + (y - g.b.y0) * s; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); }
    return cv;
  }

  const ALL = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', 'y', '+', '-', '=', '(', ')', '/', 'a', 'b', 'c', 'n', 't', '.', '^'];

  /** يتعرّف على خط اليد: strokes = [[ [x,y], … ], …] — كله على الجهاز ومن غير تحميل */
  OCR.readStrokes = async function (strokes) {
    const groups = groupStrokes(strokes);
    if (!groups.length) return { text: '', groups: [], charH: 40 };
    const charH = groups.charH;
    for (const g of groups) {
      const h = shapeGuess(g, charH);
      let list = [];
      if (!g.bar && G.HallalHand) {
        const allowed = h === '-' || h === '=' || h === '.' ? null : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', 'y', '+', '(', ')', '/', 'a', 'b', 'c', 'n', 't'];
        list = G.HallalHand.classify(g.st.map(s => s.pts), allowed).map(r => r.sym);
      }
      // الشكل البسيط (−، =، +، .، x، 1، أقواس) أوثق، والباقي من المطابقة
      const trust = h && (['-', '=', '.', '+', '/'].includes(h) || g.bar || (h === 'x' && list.slice(0, 3).includes('x')) || (h === '1' && list.slice(0, 3).includes('1')) || ((h === '(' || h === ')') && list[0] === h));
      g.ch = trust ? h : (list[0] || h || '?');
      g.alts = [...new Set([g.ch].concat(h ? [h] : [], list.slice(0, 6), ALL))];
    }
    const text = layout(groups.filter(g => g.ch), charH);
    return { text, groups, charH };
  };
  /** بعد ما المستخدم يصلّح رمز */
  OCR.relayout = (groups, charH) => layout(groups.filter(g => g.ch && g.ch !== '⌫'), charH);

  function layout(gs, charH) {
    gs = gs.slice().sort((a, b) => a.b.cx - b.b.cx);
    // الكسور الأول
    const bars = gs.filter(g => g.bar).sort((a, b) => b.b.w - a.b.w);
    const used = new Set();
    const tokens = [];
    for (const bar of bars) {
      if (used.has(bar)) continue;
      const inside = gs.filter(o => o !== bar && !used.has(o) && o.b.cx > bar.b.x0 && o.b.cx < bar.b.x1);
      const num = inside.filter(o => o.b.cy < bar.b.cy), den = inside.filter(o => o.b.cy > bar.b.cy);
      [bar, ...num, ...den].forEach(o => used.add(o));
      tokens.push({ cx: bar.b.cx, b: bar.b, text: '(' + layout(num, charH) + ')/(' + layout(den, charH) + ')', frac: true });
    }
    for (const g of gs) if (!used.has(g)) tokens.push({ cx: g.b.cx, b: g.b, text: g.ch });
    tokens.sort((a, b) => a.cx - b.cx);
    // الأسس: رمز أعلى وأصغر من اللي قبله
    let out = '', prev = null, sup = false;
    for (const t of tokens) {
      const isSmallUp = prev && !t.frac && t.text !== '-' && t.text !== '=' && t.b.y1 < prev.b.y0 + prev.b.h * 0.55 && t.b.h < prev.b.h * 0.85 && /[0-9a-z)]/.test(prev.text.slice(-1));
      if (isSmallUp && !sup) { out += '^('; sup = true; }
      else if (!isSmallUp && sup && !(prev && t.b.cy < prev.b.cy - prev.b.h * 0.2 && t.b.h < prev.b.h * 0.85)) { out += ')'; sup = false; }
      out += t.text;
      if (!sup) prev = t;
    }
    if (sup) out += ')';
    return out.replace(/\^\((\w)\)/g, '^$1').replace(/\.(?=\D)/g, '*');
  }

  G.HallalOCR = OCR;
})(typeof globalThis !== 'undefined' ? globalThis : window);
