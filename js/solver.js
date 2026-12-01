/* حلّال — الموجّه: يتعرّف على نوع المسألة ويبعتها للمحرك المناسب */
(function (G) {
  'use strict';
  const math = G.math || require('mathjs');
  const C = G.Core || require('./core.js');
  const A = () => G.HallalAlg, K = () => G.HallalCalc, CH = () => G.HallalChem;
  const T = C.tex;

  const Solver = {};

  function stripCmd(s, re) { const m = re.exec(s); return m ? s.slice(m[0].length).trim() : null; }

  /** يحوّل حدود التكامل والمتغير */
  function parseIntegral(raw) {
    let s = raw.trim(), lo = null, hi = null, v = 'x';
    let m;
    if ((m = /^(?:∫|integrate|int|تكامل|كامل)\s*/i.exec(s))) s = s.slice(m[0].length);
    if ((m = /^_\{?([^}\s^]+)\}?\s*\^\{?([^}\s]+)\}?\s*/.exec(s))) { lo = m[1]; hi = m[2]; s = s.slice(m[0].length); }
    else if ((m = /^\[\s*([^,\]]+)\s*,\s*([^\]]+)\]\s*/.exec(s))) { lo = m[1]; hi = m[2]; s = s.slice(m[0].length); }
    else if ((m = /^من\s+(\S+)\s+(?:إلى|الى|ل|لـ)\s+(\S+)\s*/.exec(s))) { lo = m[1]; hi = m[2]; s = s.slice(m[0].length); }
    if ((m = /\s*(?:من\s+(\S+)\s+(?:إلى|الى|ل|لـ)\s+(\S+))\s*$/.exec(s))) { lo = m[1]; hi = m[2]; s = s.slice(0, m.index); }
    if ((m = /\s*,\s*(-?[^,]+)\s*,\s*(-?[^,]+)\s*\)?\s*$/.exec(s)) && /^\(/.test(s)) { lo = m[1]; hi = m[2]; s = s.slice(1, m.index); }
    if ((m = /\s*d([a-z])\s*$/.exec(s))) { v = m[1]; s = s.slice(0, m.index); }
    s = s.replace(/^\((.*)\)$/, (a, b) => (C.matchParen(a, 0) === a.length - 1 ? b : a));
    return { expr: C.normalize(s), lo: lo != null ? C.evalNum(C.normalize(lo)) : null, hi: hi != null ? C.evalNum(C.normalize(hi)) : null, v };
  }

  function parseLimit(raw) {
    let s = raw.trim(), v = 'x', a = '0', m;
    s = s.replace(/^(?:lim|limit|نهاية|نها)\s*_?\s*/i, '');
    if ((m = /^\(?\s*([a-z])\s*(?:->|→|to|يقترب من|تؤول إلى)\s*([^)\s]+)\s*\)?\s*/.exec(s))) { v = m[1]; a = m[2]; s = s.slice(m[0].length); }
    if ((m = /\s*(?:عندما|when|as|,)\s*([a-z])\s*(?:->|→|to|=)\s*(\S+)\s*$/.exec(s))) { v = m[1]; a = m[2]; s = s.slice(0, m.index); }
    a = C.normalize(a).replace(/^\+?inf(inity)?$|^∞$|^oo$/i, 'Infinity').replace(/^-inf(inity)?$/i, '-Infinity');
    return { expr: C.normalize(s), v, a };
  }

  Solver.solve = function (rawInput) {
    let raw = C.digitsToLatin(String(rawInput || '')).trim();
    if (!raw) return { ok: false, error: 'اكتب المسألة الأول.' };
    try {
      const res = route(raw);
      if (!res) return { ok: false, error: 'مش قادر أفهم المسألة. اتأكد من الكتابة، أو جرّب واحدة من الأمثلة.' };
      res.ok = res.ok !== false;
      res.raw = rawInput;
      if (!res.inputTex) { try { res.inputTex = guessTex(raw); } catch (e) { res.inputTex = ''; } }
      res.subject = res.subject || 'math';
      res.similar = (res.similar || []).slice(0, 6);
      return res;
    } catch (e) {
      console.error(e);
      return { ok: false, error: 'حصلت مشكلة وأنا بحل المسألة دي. راجع الكتابة (الأقواس، علامات الضرب) وجرّب تاني.', detail: String(e && e.message) };
    }
  };

  function guessTex(raw, normalized) {
    const s = normalized ? raw : C.normalize(raw);
    const cmp = A().splitCmp(s);
    if (cmp) { const op = { '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge', '!=': '\\ne' }[cmp.op]; return T(C.parse(cmp.l)) + ' ' + op + ' ' + T(C.parse(cmp.r)); }
    return T(C.parse(s));
  }

  function route(raw) {
    const low = raw.toLowerCase();
    let m, rest;

    // كيمياء
    if (CH() && CH().looksChemical(raw)) { const r = CH().auto(raw); if (r) return r; }

    // تحويل وحدات
    if ((m = /^(.+?)\s+(?:to|in|إلى|الى|ل)\s+([a-zA-Z°/^0-9*\s]+)$/.exec(raw)) && /[a-zA-Z]/.test(m[1])) {
      try {
        const u = math.evaluate(C.digitsToLatin(m[1]).replace(/×/g, '*') + ' to ' + m[2].trim());
        if (u && u.toNumber) return unitResult(m[1], m[2].trim(), u);
      } catch (e) { /* مش وحدات */ }
    }

    // مشتقة
    if ((rest = stripCmd(low, /^(?:d\/d[a-z]|d\^?2\/d[a-z]\^?2|مشتقة ثانية|المشتقة الثانية|second derivative|مشتقه|مشتقة|المشتقة|اشتق|diff|derivative|deriv)\s*/i)) != null) {
      const order = /^(?:d\^?2|مشتقة ثانية|المشتقة الثانية|second)/i.test(low) ? 2 : 1;
      const v = (/^d\^?2?\/d([a-z])/.exec(low) || [0, 'x'])[1];
      let at = null;
      const am = /\s*(?:at|عند|عندما)\s*[a-z]?\s*=?\s*(-?[\d./]+)\s*$/.exec(rest);
      if (am) { at = C.evalNum(am[1]); rest = rest.slice(0, am.index); }
      rest = rest.replace(/^\((.*)\)$/, (a, b) => (C.matchParen(a, 0) === a.length - 1 ? b : a)).replace(/^(?:y|f\(x\))\s*=\s*/, '');
      return K().derivative(C.normalize(rest), v, order, at);
    }
    if ((m = /^(?:y|f\(x\))\s*=\s*(.+?)\s*[,;]?\s*(?:y'|f'\(x\)|dy\/dx)\s*\??$/.exec(low))) return K().derivative(C.normalize(m[1]), 'x', 1, null);

    // تكامل
    if (/^(?:∫|integrate|int\b|تكامل|كامل)/i.test(raw)) {
      const p = parseIntegral(raw);
      return K().integral(p.expr, p.v, p.lo, p.hi);
    }
    // نهاية
    if (/^(?:lim|limit|نهاية|نها)/i.test(raw)) {
      const p = parseLimit(raw);
      return K().limit(p.expr, p.v, p.a);
    }
    // القسمة المطوّلة
    if ((rest = stripCmd(raw, /^(?:القسمة المطو[ّ]?لة|قسمة مطو[ّ]?لة|القسمه المطوله|قسمه مطوله|قسمة طويلة|long division|اقسم)\s*:?\s*/i)) != null) {
      const r0 = C.digitsToLatin(rest).replace(/÷|:/g, '/').replace(/\s+على\s+/g, '/').trim();
      const nm = /^\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s*$/.exec(r0);
      if (nm) return A().longDivision(nm[1], nm[2]);
      const pd = splitDiv(C.normalize(r0));
      if (pd) { const v = C.vars(C.parse(pd[0] + '+' + pd[1]))[0] || 'x'; const n = C.polyCoeffs(C.parse(pd[0]), v), d = C.polyCoeffs(C.parse(pd[1]), v); if (n && d) { const r = A().polyLongDivision(n, d, v); if (r) return r; } }
      return { ok: false, error: 'اكتب القسمة كده: قسمة مطولة 7584 / 12 ، أو: قسمة مطولة (x^3 - 1)/(x - 1)' };
    }
    // ق.م.أ و م.م.أ
    if ((m = /^(?:gcd|hcf|lcm|ق\.?م\.?أ|م\.?م\.?أ|القاسم المشترك الأكبر|المضاعف المشترك الأصغر)\s*\(?([\d\s,،]+)\)?$/i.exec(raw))) {
      const nums = m[1].split(/[,،\s]+/).filter(Boolean).map(Number);
      if (nums.length >= 2) return A().gcdLcm(nums);
    }
    // تحليل/تبسيط/فك
    if ((rest = stripCmd(low, /^(?:حلل لعوامل أولية|عوامل أولية|prime factor(?:s|ize)?|حلل|حلّل|تحليل|factor(?:ise|ize)?)\s*/i)) != null) {
      const s = C.normalize(rest);
      if (/^\d+$/.test(s)) { const f = A().primeFactor(Number(s)); return { kind: 'numbers', kindAr: 'تحليل لعوامل أولية', inputTex: s, answer: [s + ' = ' + f.tex], methods: [{ name: 'شجرة/سُلّم القسمة', steps: f.steps }], tips: ['ابدأ بأصغر عدد أولي (2) وكمّل لحد ما ما يقبلش القسمة، وبعدين 3، 5، 7…', 'كل عدد صحيح أكبر من 1 ليه تحليل وحيد لعوامل أولية.'], similar: ['حلل 360', 'حلل 1001', 'حلل 2024'] }; }
      return A().expression(s, 'factor');
    }
    if ((rest = stripCmd(low, /^(?:فك|افكك|انشر|expand)\s*/i)) != null) return A().expression(C.normalize(rest), 'expand');
    if ((rest = stripCmd(low, /^(?:بسط|بسّط|تبسيط|اختصر|simplify)\s*/i)) != null) return A().expression(C.normalize(rest), 'simplify');
    // رسم
    if ((rest = stripCmd(low, /^(?:ارسم|رسم|plot|graph)\s*/i)) != null) {
      const fns = rest.split(/[,;،]|\s+و\s+/).map(x => C.normalize(x.replace(/^(?:y|f\(x\))\s*=\s*/, ''))).filter(Boolean);
      return { kind: 'graph', kindAr: 'رسم بياني', openGraph: fns, inputTex: fns.map(f => 'y = ' + T(C.parse(f))).join(',\\ '), answer: [], methods: [] };
    }
    // مصفوفات
    if (/\[\s*\[/.test(raw)) {
      const s = C.normalize(raw).replace(/^(det|inv|inverse|transpose|محدد|معكوس)\s*/i, '');
      try {
        const v = math.evaluate(s);
        const arr = v && v.toArray ? v.toArray() : v;
        if (Array.isArray(arr) && Array.isArray(arr[0])) {
          if (/[*+\-]/.test(s.replace(/\[[^\]]*\]/g, ''))) return matrixOp(s, arr);
          return A().matrix(arr.map(r => r.map(Number)));
        }
      } catch (e) { /* */ }
    }
    // إحصاء
    const statsCmd = /^(?:احصاء|إحصاء|stats|statistics|mean|average|متوسط|المتوسط)\s*:?\s*/i;
    if ((rest = stripCmd(raw, statsCmd)) != null || /^\s*-?\d+(\.\d+)?(\s*[,،]\s*-?\d+(\.\d+)?){2,}\s*$/.test(raw)) {
      const xs = (rest != null ? rest : raw).split(/[,،\s]+/).filter(Boolean).map(Number).filter(isFinite);
      if (xs.length >= 2) return A().stats(xs);
    }

    let s = C.normalize(raw.replace(/^(?:حل|حل المعادلة|اوجد|أوجد|solve)\s*:?\s*/i, ''));
    // أنظمة: كذا معادلة
    const parts = s.split(/\s*[;\n]\s*|\s*,\s*(?=[^,]*=)/).map(x => x.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.every(p => /=/.test(p))) {
      const r = A().system(parts);
      if (r) return r;
    }
    const cmp = A().splitCmp(s);
    if (cmp) {
      if (cmp.op !== '=') return A().inequality(s);
      // y = f(x) → تحليل دالة
      if (/^(?:y|f\(x\)|f\*\(x\)|f|g\*\(x\))$/.test(cmp.l.replace(/\s/g, '')) && /x/.test(cmp.r) && !/y/.test(cmp.r)) return functionAnalysis(cmp.r);
      const E = C.parse('(' + cmp.l + ')-(' + cmp.r + ')');
      const vars = C.vars(E);
      if (!vars.length) {
        const l = C.evalNum(cmp.l), r = C.evalNum(cmp.r);
        return { kind: 'check', kindAr: 'تحقق', answer: [Math.abs(l - r) < 1e-9 ? '\\text{صحيحة } \\checkmark' : '\\text{غلط: } ' + C.numTex(l) + ' \\ne ' + C.numTex(r)], methods: [{ name: 'الحساب', steps: [{ t: 'نحسب كل طرف:', m: C.numTex(l) + ' \\;\\text{و}\\; ' + C.numTex(r) }] }] };
      }
      let v = vars[0];
      // لو فيه متغير "x" والباقي ثوابت حرفية → نحل بدلالة x رمزياً لو خطية
      if (vars.length > 1) {
        const lin = literalLinear(E, cmp, v);
        if (lin) return lin;
        const q = literalQuadratic(E, cmp, v);
        if (q) return q;
        return { ok: false, error: 'المعادلة فيها أكتر من متغير (' + vars.join('، ') + ')، ومحتاج قيم للمتغيرات التانية عشان أحلها. اكتب قيمهم بدل الحروف، أو اكتب المعادلة بمتغير واحد.' };
      }
      const res = A().solveEqStr(s, v);
      if (res) { res.inputTex = guessTex(s, true); return res; }
    }
    // تعبير
    if (!/[0-9+\-*/^=()<>!|\[\]]/.test(s) && s.replace(/[^a-z]/gi, '').length > 2) return null;
    const node = C.parse(s);
    const vars = C.vars(node);
    if (!vars.length) {
      const nm = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(s);
      if (nm && Number(nm[1]) >= Number(nm[2]) && Number(nm[2]) > 1 && !Number.isInteger(Number(nm[1]) / Number(nm[2])) || (nm && Number(nm[1]) >= 100)) {
        const ar = A().arithmetic(s), ld = A().longDivision(nm[1], nm[2]);
        if (ld) { ar.methods = ld.methods.concat(ar.methods); ar.answer = ld.answer; ar.kindAr = 'قسمة'; ar.tips = ld.tips; ar.similar = ld.similar; }
        return ar;
      }
      return A().arithmetic(s);
    }
    if (vars.length === 1) {
      const pd = splitDiv(s);
      if (pd) {
        const n = C.polyCoeffs(C.parse(pd[0]), vars[0]), d = C.polyCoeffs(C.parse(pd[1]), vars[0]);
        if (n && d && d.length >= 2 && n.length >= d.length) {
          const ex = A().expression(s, 'simplify'), ld = A().polyLongDivision(n, d, vars[0]);
          if (ld) { ex.methods = ld.methods.concat(ex.methods.filter(m => m.name !== 'التحقق')); ex.answer = ld.answer.concat(ex.answer.slice(0, 1)); ex.kindAr = ld.kindAr; ex.tips = ld.tips.concat(ex.tips.slice(0, 1)); ex.similar = ld.similar; }
          return ex;
        }
      }
    }
    return A().expression(s, 'simplify');
  }

  /** يفصل (بسط)/(مقام) على المستوى الأعلى */
  function splitDiv(s) {
    s = s.trim(); let depth = 0;
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') depth++; else if (c === ')') depth--; else if (c === '/' && depth === 0) { const a = s.slice(0, i).trim(), b = s.slice(i + 1).trim(); const un = (x) => (x.startsWith('(') && C.matchParen(x, 0) === x.length - 1 ? x.slice(1, -1) : x); return a && b ? [un(a), un(b)] : null; } }
    return null;
  }

  function literalQuadratic(E, cmp, v) {
    try {
      let Pn = E, den = null;
      try { const r = math.rationalize(E, {}, true); if (r && r.numerator) { Pn = r.numerator; den = r.denominator || null; } } catch (e) { /* */ }
      const d1 = math.derivative(Pn, v), d2 = math.derivative(d1, v), d3 = math.simplify(math.derivative(d2, v));
      if (!(d3.isConstantNode && d3.value === 0)) return null;
      const A = math.simplify(math.parse('(' + d2.toString() + ')/2'));
      if (C.vars(A).includes(v) || (A.isConstantNode && A.value === 0)) return null;
      const at0 = (n) => math.simplify(n.transform(q => q.isSymbolNode && q.name === v ? new math.ConstantNode(0) : q));
      const B = at0(d1), Cc = at0(Pn);
      const D = math.simplify(math.parse('(' + B + ')^2 - 4*(' + A + ')*(' + Cc + ')'));
      const sol = (sg) => C.simplify('(-(' + B + ') ' + sg + ' sqrt(' + D + '))/(2*(' + A + '))');
      const T = C.tex;
      const steps = [];
      if (den) steps.push({ t: 'نضرب الطرفين في المقام ونجمع كل الحدود في طرف واحد:', m: T(math.simplify(Pn)) + ' = 0' });
      steps.push({ t: 'دي معادلة تربيعية في ' + v + '، نرتّبها على الصورة a' + v + '² + b' + v + ' + c = 0:', m: '\\left(' + T(A) + '\\right)' + v + '^2 + \\left(' + T(B) + '\\right)' + v + ' + \\left(' + T(Cc) + '\\right) = 0' });
      steps.push({ t: 'المميّز:', m: '\\Delta = b^2 - 4ac = ' + T(D) });
      steps.push({ t: 'بالقانون العام:', m: v + ' = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} = \\frac{' + T(math.simplify('-(' + B + ')')) + ' \\pm \\sqrt{' + T(D) + '}}{' + T(math.simplify('2*(' + A + ')')) + '}' });
      if (den) steps.push({ t: 'شرط: المقام مايساويش صفر:', m: T(den) + ' \\ne 0' });
      return { kind: 'literal', kindAr: 'معادلة حرفية تربيعية (بدلالة ' + v + ')', inputTex: T(C.parse(cmp.l)) + ' = ' + T(C.parse(cmp.r)),
        answer: [v + ' = \\frac{' + T(math.simplify('-(' + B + ')')) + ' \\pm \\sqrt{' + T(D) + '}}{' + T(math.simplify('2*(' + A + ')')) + '}'],
        methods: [{ name: 'القانون العام', steps }],
        tips: ['الحروف التانية بنعاملها كأنها أرقام ثابتة.', 'لو عايز قيمة رقمية، عوّض بقيم الحروف التانية واكتب المعادلة تاني.'], similar: ['a*x^2 + b*x + c = 0', 'x^2 - 2*m*x + m^2 - 1 = 0'] };
    } catch (e) { return null; }
  }

  function literalLinear(E, cmp, v) {
    try {
      const d = math.simplify(math.derivative(E, v));
      if (C.vars(d).includes(v)) return null;
      const rest = math.simplify(E.transform(n => n.isSymbolNode && n.name === v ? new math.ConstantNode(0) : n));
      const sol = math.simplify('-(' + rest.toString() + ')/(' + d.toString() + ')');
      return { kind: 'literal', kindAr: 'معادلة حرفية (بدلالة ' + v + ')', inputTex: T(C.parse(cmp.l)) + ' = ' + T(C.parse(cmp.r)),
        answer: [v + ' = ' + T(sol)], methods: [{ name: 'عزل المتغير', steps: [
          { t: 'ننقل كل الحدود اللي فيها ' + v + ' لطرف، والباقي للطرف التاني:', m: '\\left(' + T(d) + '\\right)' + v + ' = ' + T(math.simplify('-(' + rest + ')')) },
          { t: 'نقسم على معامل ' + v + ':', m: v + ' = ' + T(sol) }] }],
        tips: ['عامل الحروف التانية كأنها أرقام عادية.', 'اتأكد إن معامل المتغير ≠ صفر قبل القسمة.'], similar: ['a*x + b = c', 'v = u + a*t', 'P*V = n*R*T'] };
    } catch (e) { return null; }
  }

  function functionAnalysis(expr) {
    const s = C.normalize(expr);
    const node = C.parse(s);
    const f = C.fn(node, 'x');
    const d1 = math.simplify(math.derivative(node, 'x'));
    const d2 = math.simplify(math.derivative(d1, 'x'));
    const roots = A().numericRoots(f, -12, 12).filter(r => Math.abs(f(r)) < 1e-6).slice(0, 8);
    const crit = A().numericRoots(C.fn(d1, 'x'), -12, 12).slice(0, 8);
    const st = [
      { t: 'المشتقة الأولى (لمعرفة التزايد والتناقص):', m: "f'(x) = " + T(d1) },
      { t: 'المشتقة التانية (لمعرفة التقعر):', m: "f''(x) = " + T(d2) },
      { t: 'نقطة التقاطع مع محور y:', m: 'f(0) = ' + C.numTex(f(0)) },
      { t: 'نقط التقاطع مع محور x (الأصفار):', m: roots.length ? 'x = ' + roots.map(r => C.numTex(r)).join(',\\ ') : '\\text{مفيش}' }
    ];
    const ext = crit.map(x => { const y = f(x), dd = C.evalNum(d2, { x }); return { x, y, type: dd > 0 ? 'صغرى محلية' : dd < 0 ? 'عظمى محلية' : 'نقطة حرجة' }; });
    if (ext.length) st.push({ t: 'النقط الحرجة (f′ = 0):', table: { head: ['x', 'f(x)', 'النوع'], rows: ext.map(e => [C.approx(e.x), C.approx(e.y), e.type]) } });
    const pts = roots.map(r => [r, 0]).concat(ext.map(e => [e.x, e.y]));
    return { kind: 'function', kindAr: 'دراسة دالة', inputTex: 'f(x) = ' + T(node), answer: ['f(x) = ' + T(node)].concat(roots.length ? ['\\text{الأصفار: } x = ' + roots.map(r => C.numTex(r)).join(',\\ ')] : []),
      methods: [{ name: 'دراسة الدالة', steps: st }, { name: 'الرسم', steps: [{ graph: { exprs: [s], points: pts } }] }],
      tips: ['f′ > 0 الدالة متزايدة، f′ < 0 متناقصة.', 'f″ > 0 المنحنى مقعّر لفوق (صغرى)، f″ < 0 مقعّر لتحت (عظمى).', 'الأصفار هي حلول f(x) = 0.'],
      similar: ['y = x^3 - 3x', 'y = x^2 - 4x + 3', 'y = sin(x)', 'y = e^x - 2'], graph: { exprs: [s], points: pts } };
  }

  function matrixOp(s, arr) {
    const mat = (X) => '\\begin{bmatrix}' + X.map(r => r.map(x => C.numTex(C.clean(x))).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    return { kind: 'matrix', kindAr: 'عمليات على المصفوفات', inputTex: T(C.parse(s)), answer: ['= ' + mat(arr)], methods: [{ name: 'الحساب', steps: [{ t: 'الضرب: كل عنصر = (صف من الأولى) · (عمود من التانية). الجمع: عنصر مع عنصر.', m: '= ' + mat(arr) }] }], tips: ['عشان تضرب A×B لازم عدد أعمدة A = عدد صفوف B.', 'ضرب المصفوفات مش إبدالي: AB ≠ BA غالباً.'], similar: ['[[1,2],[3,4]] * [[5,6],[7,8]]', '[[2,0],[1,3]] + [[1,1],[1,1]]'] };
  }

  function unitResult(from, to, u) {
    const v = u.toNumber(to);
    return { kind: 'units', kindAr: 'تحويل وحدات', subject: 'physics', inputTex: '\\text{' + from + '} \\to \\text{' + to + '}',
      answer: ['\\text{' + from.trim() + '} = ' + C.approx(v) + '\\ \\text{' + to + '}'],
      methods: [{ name: 'معامل التحويل', steps: [{ t: 'نضرب في معامل التحويل بين الوحدتين:', m: '1\\ \\text{' + from.replace(/^[\d.\s]+/, '') + '} = ' + C.approx(math.evaluate('1 ' + from.replace(/^[\d.\s]+/, '') + ' to ' + to).toNumber(to)) + '\\ \\text{' + to + '}' }, { t: 'الناتج:', m: C.approx(v) + '\\ \\text{' + to + '}' }] }],
      tips: ['من وحدة كبيرة لصغيرة: اضرب. من صغيرة لكبيرة: اقسم.', 'km/h → m/s: اقسم على 3.6.'], similar: ['72 km/h to m/s', '5 kg to g', '1 atm to Pa', '100 degF to degC'] };
  }

  Solver.examples = {
    'معادلات': ['2x + 5 = 13', '3(x - 2) = 2x + 7', 'x^2 - 5x + 6 = 0', '2x^2 + 3x - 2 = 0', 'x^2 + 4x + 13 = 0', 'x^3 - 6x^2 + 11x - 6 = 0', 'x^4 - 5x^2 + 4 = 0'],
    'متباينات': ['2x - 5 > 7', '-3x + 1 <= 10', 'x^2 - 4x - 5 < 0', '(x - 1)/(x + 2) >= 0'],
    'أنظمة معادلات': ['2x + y = 7, x - y = 2', 'x + y + z = 6, 2x - y + z = 3, x + 2y - z = 2', 'x^2 + y^2 = 25, x + y = 7'],
    'أسية ولوغاريتمية': ['2^x = 32', '3^(x + 1) = 81', 'log_2(x) = 5', 'ln(x) = 2', 'e^(2x) = 7'],
    'قيمة مطلقة وجذور': ['|2x - 3| = 7', 'sqrt(x + 7) = x + 1'],
    'مثلثات': ['sin(x) = 1/2', 'cos(2x) = 0', 'tan(x) = 1', 'sin(30°) + cos(60°)'],
    'تفاضل': ['مشتقة x^3 sin(x)', 'مشتقة (x^2 + 1)/(x - 1)', 'مشتقة e^(3x) cos(x)', 'مشتقة ln(x^2 + 1)', 'مشتقة ثانية x^4 - 2x^2', 'مشتقة x^2 عند x = 3'],
    'تكامل': ['∫ 3x^2 + 2x dx', '∫ x e^x dx', '∫ 2x cos(x^2) dx', '∫_0^2 x^2 dx', '∫ 1/(x^2 - 1) dx', '∫ sin(x)^2 dx', '∫ ln(x) dx'],
    'نهايات': ['lim x->2 (x^2 - 4)/(x - 2)', 'lim x->0 sin(x)/x', 'lim x->Infinity (3x^2 + 1)/(x^2 - 5)', 'lim x->1 (x^3 - 1)/(x - 1)'],
    'تحليل وتبسيط': ['حلل x^2 - 9', 'حلل 2x^2 + 7x + 3', 'حلل x^3 - 6x^2 + 11x - 6', 'فك (x + 3)^2', 'بسط (x^2 - 1)/(x - 1)', 'حلل 360'],
    'القسمة المطوّلة': ['قسمة مطولة 7584 / 12', 'قسمة مطولة 125 / 8', 'قسمة مطولة 1000 / 7', 'قسمة مطولة 45.6 / 1.2', 'قسمة مطولة (x^3 - 6x^2 + 11x - 6)/(x - 1)', 'قسمة مطولة (2x^3 + 3x^2 - 5)/(x + 2)', 'قسمة مطولة (x^4 - 1)/(x^2 + 1)'],
    'كسور وعمليات': ['2/3 + 5/6', '3 + 4 * (6 - 2)^2', '(3/4) / (9/8)', '15% * 240', 'gcd(24, 36)'],
    'مصفوفات': ['[[2,1],[5,3]]', '[[1,2,3],[0,1,4],[5,6,0]]'],
    'إحصاء': ['4, 8, 15, 16, 23, 42', '12, 15, 11, 18, 15, 20, 15'],
    'دوال ورسم': ['y = x^3 - 3x', 'ارسم sin(x), cos(x)', 'y = x^2 - 4x + 3']
  };

  G.HallalSolver = Solver;
  if (typeof module !== 'undefined') module.exports = Solver;
})(typeof globalThis !== 'undefined' ? globalThis : window);
