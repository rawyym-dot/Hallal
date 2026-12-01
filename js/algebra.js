/* حلّال — الجبر: معادلات، متباينات، أنظمة، تحليل، حساب، مصفوفات، إحصاء */
(function (G) {
  'use strict';
  const math = G.math || require('mathjs');
  const C = G.Core || require('./core.js');
  const T = C.tex, N = C.numTex, S = C.numStr;
  const P = (s) => C.parse(String(s));
  const str = (n) => (typeof n === 'string' ? n : n.toString({ parenthesis: 'auto', implicit: 'show' }));
  const simp = (s) => C.simplify(s);
  const Alg = {};

  /* ---------- كثيرات الحدود ---------- */
  Alg.evalPoly = (c, x) => c.reduce((s, ci, i) => s + ci * Math.pow(x, i), 0);
  /** قسمة تركيبية على (x − r): المعاملات من الأصغر للأكبر */
  Alg.synth = function (c, r) {
    const hi = c.slice().reverse(); const out = [hi[0]];
    for (let i = 1; i < hi.length; i++) out.push(C.clean(hi[i] + out[i - 1] * r));
    const rem = out.pop();
    return { q: out.reverse(), rem, row: hi, out: out.slice().reverse() };
  };
  Alg.polyDiv = function (n, d) {
    n = n.slice(); const q = new Array(Math.max(0, n.length - d.length + 1)).fill(0);
    while (n.length >= d.length && n.some(x => Math.abs(x) > 1e-12)) {
      const k = n[n.length - 1] / d[d.length - 1], sh = n.length - d.length;
      q[sh] = C.clean(k);
      for (let i = 0; i < d.length; i++) n[sh + i] = C.clean(n[sh + i] - k * d[i]);
      n.pop();
    }
    while (n.length > 1 && Math.abs(n[n.length - 1]) < 1e-12) n.pop();
    return { q, r: n };
  };
  const divisors = (n) => { n = Math.abs(Math.round(n)); const d = []; for (let i = 1; i <= n && i <= 10000; i++) if (n % i === 0) d.push(i); return d; };
  /** الجذور النسبية (نظرية الجذر النسبي) */
  Alg.rationalRoots = function (c0) {
    let c = c0.slice();
    // نحوّل لصحيح
    let mul = 1; for (const x of c) { const f = C.toFrac(x); if (!f) return []; mul = C.lcm(mul, f[1]); }
    c = c.map(x => Math.round(x * mul));
    const roots = [];
    while (c.length > 1 && c[0] === 0) { roots.push(0); c.shift(); }
    let guard = 0;
    while (c.length > 1 && guard++ < 20) {
      const p = divisors(c[0]), q = divisors(c[c.length - 1]);
      let found = null;
      outer: for (const pi of p) for (const qi of q) for (const s of [1, -1]) {
        const r = s * pi / qi;
        if (Math.abs(Alg.evalPoly(c, r)) < 1e-9) { found = r; break outer; }
      }
      if (found == null) break;
      roots.push(C.clean(found));
      c = Alg.synth(c, found).q;
    }
    return roots;
  };
  /** كل الجذور عددياً (دوراند–كيرنر) */
  Alg.allRoots = function (c) {
    const n = c.length - 1; if (n < 1) return [];
    const a = c.map(x => x / c[n]);
    let z = []; for (let i = 0; i < n; i++) z.push(math.complex(Math.cos(2 * Math.PI * i / n + 0.4) * 0.9, Math.sin(2 * Math.PI * i / n + 0.4) * 0.9));
    const ev = (x) => { let r = math.complex(1, 0); for (let i = n - 1; i >= 0; i--) r = math.add(math.multiply(r, x), a[i]); return r; };
    for (let it = 0; it < 500; it++) {
      let mx = 0;
      z = z.map((zi, i) => {
        let den = math.complex(1, 0);
        z.forEach((zj, j) => { if (j !== i) den = math.multiply(den, math.subtract(zi, zj)); });
        const nz = math.subtract(zi, math.divide(ev(zi), den));
        mx = Math.max(mx, math.abs(math.subtract(nz, zi)));
        return nz;
      });
      if (mx < 1e-13) break;
    }
    return z.map(w => ({ re: C.clean(+w.re.toFixed(10)), im: C.clean(+w.im.toFixed(10)) }));
  };

  /* ---------- مساعدات ---------- */
  const setTex = (v, xs) => xs.length ? xs.map(x => /^\\approx/.test(x) ? v + ' ' + x : v + ' = ' + x).join(' \\;,\\; ') : '\\text{مفيش حل حقيقي}';
  const solSet = (xs) => 'S = \\left\\{' + xs.join(',\\ ') + '\\right\\}';
  const sub = (node, v, val) => node.transform(n => n.isSymbolNode && n.name === v ? P('(' + S(val) + ')') : n);
  function verifySteps(L, R, v, roots) {
    return roots.filter(r => isFinite(r)).slice(0, 4).map(r => {
      const l = C.evalNum(L, { [v]: r }), rr = C.evalNum(R, { [v]: r });
      const ok = Math.abs(l - rr) < 1e-6 * Math.max(1, Math.abs(l));
      return { t: 'نعوّض بـ ' + v + ' = ' + S(r) + ' في المعادلة الأصلية:', m: T(sub(L, v, r)) + ' = ' + N(l) + (ok ? '\\;\\checkmark' : '\\;\\neq ' + N(rr)) };
    });
  }
  function graphMethod(L, R, v, roots) {
    return { name: 'الحل بالرسم', steps: [
      { t: 'نرسم الطرفين كدالتين، ونقط التقاطع هي الحلول:', m: 'y_1 = ' + T(L) + ',\\quad y_2 = ' + T(R) },
      { t: roots.length ? 'المنحنيين بيتقاطعوا عند ' + v + ' = ' + roots.map(r => C.approx(r)).join(' ، ') : 'المنحنيين مش بيتقاطعوا، يعني مفيش حل حقيقي.', m: '' },
      { graph: { exprs: [str(L), str(R)], labels: ['الطرف الأيمن', 'الطرف الأيسر'], points: roots.filter(isFinite).map(r => [r, C.evalNum(L, { [v]: r })]) } }
    ] };
  }

  /** معادلة خطية / تربيعية / كثيرة حدود */
  function solvePolyEq(L, R, v, coeffs) {
    const deg = coeffs.length - 1;
    const methods = [];
    const prep = [];
    const std = C.polyTex(coeffs, v) + ' = 0';
    if (deg === 1) return solveLinear(L, R, v, coeffs);
    if (deg === 0) {
      const ok = Math.abs(coeffs[0]) < 1e-12;
      return { kind: 'identity', kindAr: 'معادلة', answer: [ok ? '\\text{كل الأعداد الحقيقية حلول}' : '\\text{مفيش حل (المعادلة مستحيلة)}'],
        methods: [{ name: 'التبسيط', steps: [{ t: 'بعد التبسيط المتغير اتشال من الطرفين:', m: N(coeffs[0]) + ' = 0' }, { t: ok ? 'جملة صحيحة دايماً، فأي قيمة تنفع.' : 'جملة غلط، فمفيش أي قيمة تحقق المعادلة.', m: '' }] }] };
    }
    if (str(R).trim() !== '0' || str(L).replace(/\s/g, '') !== C.polyStr(coeffs, v).replace(/\s/g, '')) {
      prep.push({ t: 'ننقل كل الحدود لطرف واحد ونبسّط عشان نوصل للصورة القياسية:', m: std });
    }
    if (deg === 2) return solveQuadratic(L, R, v, coeffs, prep);

    // درجة 3+
    const rr = Alg.rationalRoots(coeffs);
    const roots = [];
    // دالة تربيعية في x² (ثنائية التربيع)
    if (deg === 4 && Math.abs(coeffs[1]) < 1e-12 && Math.abs(coeffs[3]) < 1e-12) {
      const st = prep.slice();
      st.push({ t: 'المعادلة فيها ' + v + '⁴ و ' + v + '² بس، فنعوّض t = ' + v + '²:', m: C.polyTex([coeffs[0], coeffs[2], coeffs[4]], 't') + ' = 0' });
      const q = solveQuadratic(P('0'), P('0'), 't', [coeffs[0], coeffs[2], coeffs[4]], []);
      const ts = q.real || [];
      st.push({ t: 'نحل المعادلة التربيعية في t:', m: ts.length ? 't = ' + ts.map(N).join(' ,\\ ') : '\\text{مفيش حل حقيقي لـ } t' });
      for (const t of ts) {
        if (t > 1e-12) { roots.push(Math.sqrt(t), -Math.sqrt(t)); st.push({ t: v + '² = ' + S(t) + ' → ' + v + ' = ±√' + S(t), m: v + ' = \\pm ' + radTex(t) }); }
        else if (Math.abs(t) < 1e-12) { roots.push(0); st.push({ t: v + '² = 0 → ' + v + ' = 0', m: '' }); }
        else st.push({ t: v + '² = ' + S(t) + ' مرفوضة لأن المربع مايبقاش سالب.', m: '' });
      }
      methods.push({ name: 'التعويض (t = ' + v + '²)', steps: st });
    }
    if (rr.length) {
      const st = prep.slice();
      st.push({ t: 'نظرية الجذر النسبي: الجذور النسبية المحتملة = (قواسم الحد المطلق) ÷ (قواسم المعامل الرئيسي).', m: '\\pm\\frac{p}{q}' });
      let c = coeffs.slice(), z = 0;
      while (c.length > 1 && Math.abs(c[0]) < 1e-12) { c.shift(); z++; }
      if (z) st.push({ t: 'نطلّع ' + v + (z > 1 ? '^' + z : '') + ' عامل مشترك:', m: v + (z > 1 ? '^{' + z + '}' : '') + '\\left(' + C.polyTex(c, v) + '\\right) = 0 \\Rightarrow ' + v + ' = 0' });
      for (const r of rr.filter(x => x !== 0 || !z)) {
        if (c.length <= 3) break;
        const d = Alg.synth(c, r);
        st.push({ t: 'نجرّب ' + v + ' = ' + S(r) + ': نعوّض والناتج صفر، يبقى (' + v + (r < 0 ? ' + ' + S(-r) : ' − ' + S(r)) + ') عامل.', m: 'f(' + N(r) + ') = 0' });
        st.push({ t: 'القسمة التركيبية على ' + S(r) + ':', table: { head: d.row.map((_, i) => ''), rows: [d.row.map(x => S(x)), [''].concat(d.row.slice(1).map((_, i) => S(C.clean(d.out.slice().reverse()[i] * r)))), d.out.slice().reverse().concat([S(d.rem)]).map(x => typeof x === 'number' ? S(x) : x)] } });
        st.push({ t: 'الناتج:', m: C.polyTex(d.q, v) });
        c = d.q;
      }
      const all = [];
      if (z) all.push(0);
      // الجذور اللي اتقسمت
      let cc = coeffs.slice(); while (cc.length > 1 && Math.abs(cc[0]) < 1e-12) cc.shift();
      for (const r of rr.filter(x => x !== 0)) { if (cc.length <= 3) break; all.push(r); cc = Alg.synth(cc, r).q; }
      if (cc.length === 3) {
        const q = solveQuadratic(P('0'), P('0'), v, cc, []);
        st.push({ t: 'فاضل معادلة تربيعية، نحلها:', m: C.polyTex(cc, v) + ' = 0 \\Rightarrow ' + (q.realTex.length ? v + ' = ' + q.realTex.join(',\\ ') : '\\text{مفيش جذور حقيقية}') });
        all.push(...(q.real || []));
      } else if (cc.length === 2) all.push(-cc[0] / cc[1]);
      if (!roots.length) roots.push(...all);
      methods.push({ name: 'نظرية الجذر النسبي والقسمة التركيبية', steps: st });
    }
    const num = Alg.allRoots(coeffs);
    const realNum = num.filter(z => Math.abs(z.im) < 1e-7).map(z => z.re);
    if (!roots.length) roots.push(...realNum);
    const uniq = [...new Set(roots.map(r => C.clean(+r.toFixed(9))))].sort((a, b) => a - b);
    const cplx = num.filter(z => Math.abs(z.im) >= 1e-7);
    methods.push({ name: 'حل عددي', steps: [
      { t: 'نحسب كل الجذور عددياً (طريقة دوراند–كيرنر):', m: num.map(z => Math.abs(z.im) < 1e-7 ? C.approx(z.re) : C.approx(z.re) + (z.im < 0 ? ' - ' : ' + ') + C.approx(Math.abs(z.im)) + 'i').join(',\\ ') },
      { t: 'كثيرة حدود من الدرجة ' + deg + ' ليها ' + deg + ' جذور بالظبط (حقيقية أو مركّبة).', m: '' }
    ] });
    methods.push(graphMethod(L, R, v, uniq));
    return { kind: 'polynomial', kindAr: 'معادلة من الدرجة ' + ['', '', '', 'الثالثة', 'الرابعة', 'الخامسة'][deg] || deg, answer: [setTex(v, uniq.map(N)), solSet(uniq.map(N))].concat(cplx.length ? ['\\text{وجذور مركّبة: } ' + cplx.map(z => C.approx(z.re) + (z.im < 0 ? '-' : '+') + C.approx(Math.abs(z.im)) + 'i').join(',\\ ')] : []),
      methods, check: verifySteps(L, R, v, uniq), roots: uniq,
      tips: ['جرّب الأول قواسم الحد المطلق (±1، ±2…) وعوّض، أي واحد يطلّع صفر يبقى جذر.', 'بعد ما تلاقي جذر، اقسم قسمة تركيبية عشان تنزل درجة المعادلة.', 'لو فيها x⁴ و x² بس، عوّض t = x² وهتبقى تربيعية.', 'جرّب التحليل بالتجميع: قسّم الحدود لمجموعتين وطلّع عامل مشترك من كل مجموعة.'],
      similar: similarPoly(deg), graph: { exprs: [C.polyStr(coeffs, v).replace(new RegExp(v, 'g'), 'x')], points: uniq.map(r => [r, 0]) } };
  }

  function radTex(x) { // √x مبسّط لو صحيح
    const f = C.toFrac(x);
    if (f && f[1] === 1) { const [k, r] = C.simplifySqrt(f[0]); return r === 1 ? String(k) : (k === 1 ? '' : k) + '\\sqrt{' + r + '}'; }
    return '\\sqrt{' + N(x) + '}';
  }

  function solveLinear(L, R, v, coeffs) {
    const [b, a] = coeffs;
    const pl = C.polyCoeffs(L, v) || [0, 0], pr = C.polyCoeffs(R, v) || [0, 0];
    const aL = pl[1] || 0, bL = pl[0] || 0, aR = pr[1] || 0, bR = pr[0] || 0;
    const st = [];
    const lStd = C.polyStr([bL, aL], v), rStd = C.polyStr([bR, aR], v);
    if (str(L).replace(/\s/g, '') !== lStd.replace(/\s/g, '') || str(R).replace(/\s/g, '') !== rStd.replace(/\s/g, ''))
      st.push({ t: 'نفك الأقواس ونجمع الحدود المتشابهة في كل طرف:', m: C.polyTex([bL, aL], v) + ' = ' + C.polyTex([bR, aR], v) });
    if (aR !== 0) st.push({ t: 'ننقل حدود ' + v + ' للطرف الأيمن (بنغيّر إشارتها):', m: C.polyTex([bL, C.clean(aL - aR)], v) + ' = ' + N(bR) });
    if (bL !== 0) st.push({ t: 'ننقل الأرقام للطرف الأيسر (' + (bL > 0 ? 'نطرح ' + S(bL) : 'نجمع ' + S(-bL)) + ' من الطرفين):', m: C.polyTex([0, a], v) + ' = ' + N(C.clean(bR - bL)) });
    const x = C.clean(-b / a);
    if (a !== 1) st.push({ t: 'نقسم الطرفين على معامل ' + v + ' (' + S(a) + '):', m: v + ' = \\frac{' + N(C.clean(bR - bL)) + '}{' + N(a) + '} = ' + N(x) });
    else st.push({ t: 'الناتج:', m: v + ' = ' + N(x) });
    const methods = [{ name: 'نقل الحدود (الميزان)', steps: st }];
    // طريقة تانية: الصيغة المباشرة
    methods.push({ name: 'الصيغة العامة ax + b = 0', steps: [
      { t: 'نكتب المعادلة على الصورة ax + b = 0:', m: C.polyTex(coeffs, v) + ' = 0' },
      { t: 'الحل دايماً x = −b/a:', m: v + ' = -\\frac{' + N(b) + '}{' + N(a) + '} = ' + N(x) }
    ] });
    methods.push(graphMethod(L, R, v, [x]));
    const r = C.round(x, 6);
    return { kind: 'linear', kindAr: 'معادلة من الدرجة الأولى', answer: [v + ' = ' + N(x)].concat(Number.isInteger(x) || !C.toFrac(x) ? [] : [v + ' \\approx ' + C.approx(x)]),
      methods, check: verifySteps(L, R, v, [x]), roots: [x],
      tips: ['أي حد بينقل للناحية التانية بيغيّر إشارته (+ تبقى − والعكس).', 'لو في كسور، اضرب الطرفين في المضاعف المشترك للمقامات الأول وهتخلص منها.', 'فك الأقواس قبل أي حاجة، وخلي بالك من السالب قدام القوس.', 'اتأكد دايماً بالتعويض في المعادلة الأصلية.'],
      similar: similarLinear(), graph: { exprs: [str(L), str(R)], points: [[r, C.evalNum(L, { [v]: r })]] } };
  }

  function solveQuadratic(L, R, v, c, prep) {
    const [cc, b, a] = c;
    const D = C.clean(b * b - 4 * a * cc);
    const methods = [];
    const real = [];
    const realTex = [];
    const allInt = [a, b, cc].every(Number.isInteger);
    // الصيغة العامة
    const st = prep.slice();
    st.push({ t: 'نحدد المعاملات من الصورة a' + v + '² + b' + v + ' + c = 0:', m: 'a = ' + N(a) + ',\\quad b = ' + N(b) + ',\\quad c = ' + N(cc) });
    st.push({ t: 'نحسب المميّز Δ = b² − 4ac:', m: '\\Delta = (' + N(b) + ')^2 - 4(' + N(a) + ')(' + N(cc) + ') = ' + N(D) });
    st.push({ t: D > 0 ? 'Δ > 0 → المعادلة ليها جذرين حقيقيين مختلفين.' : D === 0 ? 'Δ = 0 → جذر واحد مكرر (الجذرين متساويين).' : 'Δ < 0 → مفيش جذور حقيقية، الجذرين مركّبين.', m: '' });
    st.push({ t: 'القانون العام:', m: v + ' = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} = \\frac{' + N(-b) + ' \\pm \\sqrt{' + N(D) + '}}{' + N(2 * a) + '}' });
    if (D >= 0) {
      const r1 = C.clean((-b + Math.sqrt(D)) / (2 * a)), r2 = C.clean((-b - Math.sqrt(D)) / (2 * a));
      const exact = exactRoots(a, b, cc, D);
      if (D === 0) { real.push(r1); realTex.push(N(r1)); st.push({ t: 'الجذر:', m: v + ' = ' + N(r1) }); }
      else {
        real.push(...[r1, r2].sort((x, y) => x - y));
        if (exact) { realTex.push(...exact); st.push({ t: 'نبسّط:', m: v + ' = ' + exact.join(' \\quad \\text{أو} \\quad ' + v + ' = ') }); }
        else realTex.push(...real.map(N));
        st.push({ t: 'القيم:', m: v + '_1 = ' + (C.toFrac(r1) ? N(r1) : '\\approx ' + C.approx(r1)) + ',\\quad ' + v + '_2 = ' + (C.toFrac(r2) ? N(r2) : '\\approx ' + C.approx(r2)) });
      }
    } else {
      const re = C.clean(-b / (2 * a));
      st.push({ t: '√Δ = √(' + S(D) + ') = i√' + S(-D) + '، فالجذرين:', m: v + ' = ' + (re ? N(re) + ' ' : '') + '\\pm ' + imTex(D, a) });
    }
    methods.push({ name: 'القانون العام', steps: st });

    // التحليل
    if (D >= 0 && Number.isInteger(Math.sqrt(D)) && allInt) {
      const ac = a * cc;
      let m = null, n = null;
      for (let i = -Math.abs(ac) - Math.abs(b) - 1; i <= Math.abs(ac) + Math.abs(b) + 1; i++) { if (i === 0 && ac !== 0) continue; if (i !== 0 && ac % i === 0 && i + ac / i === b) { m = i; n = ac / i; break; } if (ac === 0 && (i === 0 || i === b)) { m = 0; n = b; break; } }
      const fs = prep.slice();
      if (m !== null) {
        if (a === 1) {
          fs.push({ t: 'ندوّر على عددين حاصل ضربهم = c (' + S(cc) + ') ومجموعهم = b (' + S(b) + '):', m: '(' + S(m) + ')\\times(' + S(n) + ') = ' + S(cc) + ',\\quad (' + S(m) + ') + (' + S(n) + ') = ' + S(b) });
          fs.push({ t: 'نكتب التحليل:', m: '(' + v + (m < 0 ? ' - ' + S(-m) : ' + ' + S(m)) + ')(' + v + (n < 0 ? ' - ' + S(-n) : ' + ' + S(n)) + ') = 0' });
        } else {
          fs.push({ t: 'طريقة ac: ندوّر على عددين حاصل ضربهم a×c = ' + S(ac) + ' ومجموعهم b = ' + S(b) + ':', m: S(m) + ' , ' + S(n) });
          fs.push({ t: 'نفك الحد الأوسط بالعددين دول:', m: N(a) + v + '^2 ' + (m < 0 ? '- ' + S(-m) : '+ ' + S(m)) + v + (n < 0 ? ' - ' + S(-n) : ' + ' + S(n)) + v + (cc < 0 ? ' - ' + S(-cc) : ' + ' + S(cc)) + ' = 0' });
          const g1 = C.gcd(a, m), g2 = C.gcd(n, cc) * Math.sign(n || 1);
          fs.push({ t: 'نجمّع كل حدين ونطلّع العامل المشترك:', m: N(g1) + v + '(' + N(a / g1) + v + (m / g1 < 0 ? ' - ' + S(-m / g1) : ' + ' + S(m / g1)) + ')' + (g2 < 0 ? ' - ' + S(-g2) : ' + ' + S(g2)) + '(' + N(n / g2) + v + (cc / g2 < 0 ? ' - ' + S(-cc / g2) : ' + ' + S(cc / g2)) + ') = 0' });
        }
        fs.push({ t: 'حاصل ضرب = صفر يبقى كل قوس = صفر:', m: setTex(v, real.map(N)) });
        methods.unshift({ name: 'التحليل', steps: fs });
      }
    }
    // إكمال المربع
    {
      const h = C.clean(b / (2 * a)), k = C.clean(cc / a - h * h);
      const cs = prep.slice();
      if (a !== 1) cs.push({ t: 'نقسم على a = ' + S(a) + ' عشان معامل ' + v + '² يبقى 1:', m: v + '^2 ' + (b / a < 0 ? '- ' + N(-b / a) : '+ ' + N(b / a)) + v + (cc / a < 0 ? ' - ' + N(-cc / a) : ' + ' + N(cc / a)) + ' = 0' });
      cs.push({ t: 'ننقل الحد المطلق للطرف التاني:', m: v + '^2 ' + (b / a < 0 ? '- ' + N(-b / a) : '+ ' + N(b / a)) + v + ' = ' + N(-cc / a) });
      cs.push({ t: 'نضيف مربع نص معامل ' + v + ' للطرفين: (' + S(b / a) + ' ÷ 2)² = ' + S(h * h), m: v + '^2 ' + (b / a < 0 ? '- ' + N(-b / a) : '+ ' + N(b / a)) + v + ' + ' + N(h * h) + ' = ' + N(-cc / a) + ' + ' + N(h * h) });
      cs.push({ t: 'الطرف الأيمن بقى مربع كامل:', m: '\\left(' + v + (h < 0 ? ' - ' + N(-h) : ' + ' + N(h)) + '\\right)^2 = ' + N(-k) });
      if (-k >= 0) {
        cs.push({ t: 'ناخد الجذر التربيعي للطرفين (ما تنساش ±):', m: v + (h < 0 ? ' - ' + N(-h) : ' + ' + N(h)) + ' = \\pm ' + radFracTex(-k) });
        cs.push({ t: 'ننقل ونحسب:', m: setTex(v, realTex.length ? realTex : real.map(N)) });
      } else cs.push({ t: 'المربع مايبقاش سالب، يبقى مفيش حل حقيقي.', m: '' });
      methods.push({ name: 'إكمال المربع', steps: cs });
    }
    const vx = C.clean(-b / (2 * a)), vy = C.clean(a * vx * vx + b * vx + cc);
    const ans = D >= 0 ? [setTex(v, realTex.length ? realTex : real.map(N)), solSet(realTex.length ? realTex : real.map(N))] : [v + ' = ' + (C.clean(-b / (2 * a)) ? N(-b / (2 * a)) + ' ' : '') + '\\pm ' + imTex(D, a), '\\text{مفيش حلول حقيقية (الجذرين مركّبين)}'];
    const info = [
      { t: 'مجموع الجذرين = −b/a ، وحاصل ضربهم = c/a', m: x1x2(a, b, cc, v) },
      { t: 'رأس القطع المكافئ (أعلى/أقل نقطة):', m: '(' + N(vx) + ',\\ ' + N(vy) + ')' + (a > 0 ? '\\ \\text{(أقل قيمة)}' : '\\ \\text{(أكبر قيمة)}') }
    ];
    if (L && str(L) !== '0') methods.push(graphMethod(L, R, v, real));
    return { kind: 'quadratic', kindAr: 'معادلة من الدرجة الثانية', answer: ans, methods, real, realTex,
      check: (L && str(L) !== '0') ? verifySteps(L, R, v, real) : [], extra: info, roots: real,
      tips: ['ابدأ بالتحليل لو المعاملات صغيرة. لو ما لقيتش عددين بسرعة، روح للقانون العام على طول.', 'احسب المميّز Δ الأول: هيقولك عدد الحلول قبل ما تتعب.', 'لو b = 0: انقل c واخد الجذر (x² = k → x = ±√k).', 'لو c = 0: طلّع x عامل مشترك → x(ax + b) = 0.', 'اتأكد: مجموع الجذرين لازم يساوي −b/a.'],
      similar: similarQuad(), graph: { exprs: [C.polyStr(c, v).replace(new RegExp('\\b' + v + '\\b', 'g'), 'x')], points: real.map(r => [r, 0]).concat([[vx, vy]]) } };
  }
  function imTex(D, a) {
    const im = Math.sqrt(-D) / (2 * Math.abs(a));
    if (C.toFrac(im)) return (C.clean(im) === 1 ? '' : N(im)) + 'i';
    if (Number.isInteger(D) && Number.isInteger(a)) { const t = radFracTex(-D / (4 * a * a)); return t + '\\,i'; }
    return C.approx(im) + 'i';
  }
  function x1x2(a, b, c, v) { return v + '_1 + ' + v + '_2 = ' + N(-b / a) + ',\\quad ' + v + '_1 \\cdot ' + v + '_2 = ' + N(c / a); }
  function radFracTex(x) {
    const f = C.toFrac(x);
    if (!f) return '\\sqrt{' + C.approx(x) + '}';
    const [n, d] = f; const sn = C.simplifySqrt(n), sd = C.simplifySqrt(d);
    const part = (k, r) => r === 1 ? String(k) : (k === 1 ? '' : k) + '\\sqrt{' + r + '}';
    return d === 1 ? part(...sn) : '\\frac{' + part(...sn) + '}{' + part(...sd) + '}';
  }
  function exactRoots(a, b, c, D) {
    if (![a, b, c].every(Number.isInteger)) return null;
    const [k, r] = C.simplifySqrt(D);
    if (r === 1) return null; // صحيحة/كسرية تتعرض عادي
    let p = -b, q = k, den = 2 * a;
    const g = C.gcd(C.gcd(Math.abs(p), Math.abs(q)), Math.abs(den)) || 1;
    p /= g; q /= g; den /= g;
    if (den < 0) { p = -p; den = -den; }
    const rad = (q === 1 ? '' : q) + '\\sqrt{' + r + '}';
    const mk = (s) => { const top = (p ? p + ' ' + s + ' ' : (s === '-' ? '-' : '')) + rad; return den === 1 ? top : '\\frac{' + top + '}{' + den + '}'; };
    return [mk('-'), mk('+')];
  }

  /* ---------- معادلات غير كثيرة حدود ---------- */
  function numericRoots(f, lo = -60, hi = 60) {
    const roots = [];
    const step = (hi - lo) / 4000;
    let x0 = lo, y0 = f(x0);
    for (let i = 1; i <= 4000; i++) {
      const x1 = lo + i * step, y1 = f(x1);
      if (isFinite(y0) && isFinite(y1)) {
        if (y0 === 0) roots.push(x0);
        else if (y0 * y1 < 0 && Math.abs(y0 - y1) < 1e3) {
          let a = x0, b = x1, fa = y0;
          for (let k = 0; k < 80; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
          roots.push((a + b) / 2);
        }
      }
      x0 = x1; y0 = y1;
    }
    return [...new Set(roots.map(r => C.clean(+r.toFixed(8))))];
  }
  Alg.numericRoots = numericRoots;

  function solveGeneralEq(L, R, v) {
    const methods = [];
    const E = P('(' + str(L) + ')-(' + str(R) + ')');
    const f = C.fn(E, v);
    let roots = null, special = null, exactTex = null;
    const sL = strip(L), sR = strip(R);
    const isFn = (n, names) => n.isFunctionNode && names.includes(n.fn.name);
    // |f(x)| = g
    if (isFn(sL, ['abs']) && !Calc().has(sR, v) || isFn(sR, ['abs']) && !Calc().has(sL, v)) {
      const [A, B] = isFn(sL, ['abs']) ? [sL, sR] : [sR, sL];
      const k = C.evalNum(B), inner = A.args[0];
      const st = [{ t: 'تعريف القيمة المطلقة: |u| = k معناها u = k أو u = −k (بشرط k ≥ 0).', m: '' }];
      if (k < 0) { st.push({ t: 'الطرف التاني سالب، والقيمة المطلقة مستحيل تبقى سالبة.', m: '\\text{مفيش حل}' }); roots = []; }
      else {
        const s1 = Alg.solveEqStr(str(inner) + '=' + S(k), v), s2 = Alg.solveEqStr(str(inner) + '=' + S(-k), v);
        st.push({ t: 'الحالة الأولى:', m: T(inner) + ' = ' + N(k) + ' \\Rightarrow ' + ((s1 && s1.roots) || []).map(r => v + ' = ' + N(r)).join(',\\ ') });
        st.push({ t: 'الحالة التانية:', m: T(inner) + ' = ' + N(-k) + ' \\Rightarrow ' + ((s2 && s2.roots) || []).map(r => v + ' = ' + N(r)).join(',\\ ') });
        roots = [...new Set([...(s1 && s1.roots || []), ...(s2 && s2.roots || [])].map(C.clean))].sort((a, b) => a - b);
      }
      methods.push({ name: 'تقسيم لحالتين', steps: st });
      special = 'abs';
    }
    // √f = g
    else if (isFn(sL, ['sqrt']) || isFn(sR, ['sqrt'])) {
      const [A, B] = isFn(sL, ['sqrt']) ? [sL, sR] : [sR, sL];
      const sq = P('(' + str(A.args[0]) + ')-(' + str(B) + ')^2');
      const st = [{ t: 'نربّع الطرفين عشان نتخلص من الجذر:', m: T(A.args[0]) + ' = \\left(' + T(B) + '\\right)^2' }];
      const pc = C.polyCoeffs(sq, v);
      let cand = pc ? (pc.length === 3 ? solveQuadratic(P('0'), P('0'), v, pc, []).real : pc.length === 2 ? [-pc[0] / pc[1]] : numericRoots(C.fn(sq, v))) : numericRoots(C.fn(sq, v));
      st.push({ t: 'نحل المعادلة الناتجة:', m: cand.length ? v + ' = ' + cand.map(N).join(',\\ ') : '\\text{مفيش حلول}' });
      roots = [];
      for (const r of cand) {
        const ok = Math.abs(f(r)) < 1e-7;
        st.push({ t: 'نتأكد من ' + v + ' = ' + S(r) + ' في المعادلة الأصلية (التربيع ممكن يدخل حلول غلط):', m: ok ? '\\checkmark\\ \\text{مقبول}' : '\\times\\ \\text{مرفوض}' });
        if (ok) roots.push(r);
      }
      methods.push({ name: 'تربيع الطرفين', steps: st });
      special = 'radical';
    }
    // aᶠ⁽ˣ⁾ = b
    else if (sL.isOperatorNode && sL.op === '^' && !Calc().has(sL.args[0], v) && !Calc().has(sR, v)) {
      const a = C.evalNum(sL.args[0]), b = C.evalNum(sR), ex = sL.args[1];
      const st = [];
      const k = Math.log(b) / Math.log(a);
      if (b <= 0) { st.push({ t: 'الأس لعدد موجب دايماً موجب، فمفيش حل.', m: '' }); roots = []; }
      else {
        if (Number.isInteger(C.clean(k))) { st.push({ t: 'نكتب الطرف التاني بنفس الأساس:', m: N(b) + ' = ' + N(a) + '^{' + C.clean(k) + '}' }); st.push({ t: 'الأساسات متساوية، يبقى الأسس متساوية:', m: T(ex) + ' = ' + C.clean(k) }); }
        else { st.push({ t: 'ناخد اللوغاريتم للطرفين:', m: T(ex) + ' = \\log_{' + N(a) + '}' + N(b) + ' = \\frac{\\ln ' + N(b) + '}{\\ln ' + N(a) + '} \\approx ' + C.approx(k) }); }
        const s = Alg.solveEqStr(str(ex) + '=' + C.numStr(C.clean(k)), v);
        roots = s && s.roots ? s.roots : numericRoots(f);
        st.push({ t: 'نحل:', m: roots.map(r => v + ' = ' + C.ex(r)).join(',\\ ') });
      }
      methods.push({ name: 'توحيد الأساسات / اللوغاريتمات', steps: st });
      special = 'exp';
    }
    // log(f) = c
    else if (isFn(sL, ['log', 'log10']) && !Calc().has(sR, v)) {
      const base = sL.fn.name === 'log10' ? 10 : (sL.args[1] ? C.evalNum(sL.args[1]) : Math.E);
      const c = C.evalNum(sR), inner = sL.args[0];
      const val = Math.pow(base, c);
      const st = [{ t: 'تعريف اللوغاريتم: log_b(u) = c ⟺ u = bᶜ', m: T(inner) + ' = ' + (base === Math.E ? 'e' : N(base)) + '^{' + N(c) + '} = ' + (C.toFrac(val) ? N(val) : C.approx(val)) }];
      const s = Alg.solveEqStr(str(inner) + '=' + C.numStr(val), v);
      roots = (s && s.roots ? s.roots : []).filter(r => C.evalNum(inner, { [v]: r }) > 0);
      st.push({ t: 'نحل ونتأكد إن اللي جوّه اللوغاريتم موجب:', m: roots.length ? roots.map(r => v + ' = ' + C.ex(r)).join(',\\ ') : '\\text{مفيش حل}' });
      methods.push({ name: 'تعريف اللوغاريتم', steps: st });
      special = 'log';
    }
    // دوال مثلثية: trig(ax+b) = k
    else if (isFn(sL, ['sin', 'cos', 'tan']) && !Calc().has(sR, v)) {
      const fn = sL.fn.name, k = C.evalNum(sR), inner = sL.args[0];
      const lin = C.polyCoeffs(inner, v);
      if (lin && lin.length === 2) {
        const deg = C.settings.angle === 'deg';
        const st = [];
        if ((fn !== 'tan') && Math.abs(k) > 1) { st.push({ t: fn + ' قيمتها دايماً بين −1 و 1، و ' + S(k) + ' برّه المدى.', m: '\\text{مفيش حل}' }); roots = []; }
        else {
          const base = fn === 'sin' ? Math.asin(k) : fn === 'cos' ? Math.acos(k) : Math.atan(k);
          const conv = deg ? (x => x * 180 / Math.PI) : (x => x);
          const per = deg ? 360 : 2 * Math.PI, half = deg ? 180 : Math.PI;
          const fmt = (x) => deg ? C.approx(x) + '^\\circ' : piTex(x);
          const p0 = conv(base);
          st.push({ t: 'الزاوية الأساسية (من الآلة أو الجدول):', m: '\\' + fn + '^{-1}(' + N(k) + ') = ' + fmt(p0) });
          let gen;
          if (fn === 'sin') gen = 'u = ' + fmt(p0) + ' + ' + (deg ? '360^\\circ' : '2\\pi') + 'n \\quad \\text{أو} \\quad u = ' + fmt(half - p0) + ' + ' + (deg ? '360^\\circ' : '2\\pi') + 'n';
          else if (fn === 'cos') gen = 'u = \\pm ' + fmt(p0) + ' + ' + (deg ? '360^\\circ' : '2\\pi') + 'n';
          else gen = 'u = ' + fmt(p0) + ' + ' + (deg ? '180^\\circ' : '\\pi') + 'n';
          st.push({ t: 'الحل العام (n أي عدد صحيح)، حيث u = ' + str(inner) + ':', m: gen });
          const us = fn === 'sin' ? [p0, half - p0] : fn === 'cos' ? [p0, -p0] : [p0];
          const P2 = fn === 'tan' ? half : per;
          const xs = [];
          for (const u0 of us) for (let n = -3; n <= 6; n++) { const x = (u0 + n * P2 - (deg ? lin[0] * 180 / Math.PI * 0 + lin[0] : lin[0])) / lin[1]; xs.push(x); }
          const range = deg ? [0, 360] : [0, 2 * Math.PI];
          roots = [...new Set(xs.filter(x => x >= range[0] - 1e-9 && x < range[1] - 1e-9).map(x => C.clean(+x.toFixed(9))))].sort((a, b) => a - b);
          st.push({ t: 'الحلول في الفترة ' + (deg ? '[0°, 360°)' : '[0, 2π)') + ':', m: roots.map(fmt).join(',\\ ') });
          methods.push({ name: 'الحل العام للمعادلات المثلثية', steps: st });
          special = 'trig';
          return finish('trig', 'معادلة مثلثية', roots.map(fmt), methods, roots);
        }
        methods.push({ name: 'المدى', steps: st });
        special = 'trig';
      }
    }
    // كسرية: نوحّد المقامات
    if (!special) {
      try {
        const r = C.rat(E, v);
        if (r.denominator) {
          const numC = C.polyCoeffs(r.numerator, v), den = r.denominator;
          if (numC) {
            const st = [
              { t: 'نوحّد المقامات ونجمع كل حاجة في كسر واحد:', m: '\\frac{' + T(r.numerator) + '}{' + T(den) + '} = 0' },
              { t: 'الكسر يساوي صفر لما البسط = صفر (والمقام ≠ صفر):', m: T(r.numerator) + ' = 0' }
            ];
            const qq = numC.length === 3 ? solveQuadratic(P('0'), P('0'), v, numC, []) : null;
            let cand = qq ? qq.real : numC.length === 2 ? [-numC[0] / numC[1]] : Alg.allRoots(numC).filter(z => Math.abs(z.im) < 1e-7).map(z => z.re);
            const fd = C.fn(den, v);
            roots = [];
            for (const x of cand) { const ok = Math.abs(fd(x)) > 1e-9; st.push({ t: v + ' = ' + S(x) + (ok ? ' مقبول' : ' مرفوض لأنه بيصفّر المقام'), m: '' }); if (ok) roots.push(x); }
            methods.push({ name: 'توحيد المقامات', steps: st });
            special = 'rational';
            if (qq && qq.realTex.length === cand.length && roots.length === cand.length) exactTex = qq.realTex;
          }
        }
      } catch (e) { /* مش كسرية */ }
    }
    if (roots == null) {
      roots = numericRoots(f);
      methods.push({ name: 'حل عددي', steps: [
        { t: 'المعادلة مش من الأنواع اللي ليها قانون مباشر، فنحلها عددياً: ننقل كل حاجة لطرف واحد وندوّر فين الدالة بتساوي صفر.', m: 'f(' + v + ') = ' + T(E) + ' = 0' },
        { t: 'بنقسّم الفترة من −60 لـ 60 ونشوف فين الإشارة بتتغير، وبعدين نضيّق بطريقة التنصيف:', m: roots.length ? roots.map(r => v + ' \\approx ' + C.approx(r)).join(',\\ ') : '\\text{مالقيناش حلول في الفترة دي}' }
      ] });
    }
    methods.push(graphMethod(L, R, v, roots));
    if (exactTex) return finish('rational', 'معادلة كسرية', exactTex, methods, roots, L, R, v);
    return finish(special || 'equation', { abs: 'معادلة قيمة مطلقة', radical: 'معادلة جذرية', exp: 'معادلة أسية', log: 'معادلة لوغاريتمية', trig: 'معادلة مثلثية', rational: 'معادلة كسرية' }[special] || 'معادلة', roots.map(r => C.ex(r)), methods, roots, L, R, v);
  }
  function finish(kind, kindAr, rootsTex, methods, roots, L, R, v) {
    const tips = {
      abs: ['|u| = k بتتقسم لحالتين: u = k و u = −k.', 'لو الطرف التاني سالب يبقى مفيش حل على طول.', 'اتأكد من كل حل بالتعويض.'],
      radical: ['اعزل الجذر لوحده في طرف قبل ما تربّع.', 'التربيع بيدخّل حلول دخيلة، فلازم تتأكد من كل حل في المعادلة الأصلية.'],
      exp: ['حاول تكتب الطرفين بنفس الأساس (8 = 2³، 27 = 3³).', 'لو ما ينفعش، خد ln للطرفين: x = ln b / ln a.'],
      log: ['اللي جوّه اللوغاريتم لازم يبقى موجب، فاستبعد أي حل يخلّيه سالب أو صفر.', 'log a + log b = log(ab) ، log a − log b = log(a/b).'],
      trig: ['اعرف الزاوية الأساسية، وبعدين حدد الأرباع اللي فيها الدالة بالإشارة المطلوبة.', 'sin موجبة في الربع الأول والتاني، cos في الأول والرابع، tan في الأول والتالت.', 'الحل العام: sin و cos بيتكرروا كل 2π، و tan كل π.'],
      rational: ['اضرب الطرفين في المضاعف المشترك للمقامات.', 'استبعد أي قيمة بتصفّر المقام.'],
      equation: ['انقل كل الحدود لطرف واحد واتأكد إذا كانت كثيرة حدود.', 'الرسم بيساعدك تعرف عدد الحلول وأماكنها بالتقريب.']
    }[kind] || [];
    const real = (roots || []).filter(isFinite);
    return { kind, kindAr, answer: rootsTex.length ? [setTex(v || 'x', rootsTex)] : ['\\text{مفيش حل حقيقي}'], methods, roots: real,
      check: L ? verifySteps(L, R, v, real) : [], tips, similar: similarFor(kind),
      graph: L ? { exprs: [str(L), str(R)], points: real.map(r => [r, C.evalNum(L, { [v]: r })]) } : null };
  }
  function piTex(x) {
    let f = null; const q = x / Math.PI;
    for (let d = 1; d <= 24; d++) { const n = Math.round(q * d); if (Math.abs(q * d - n) < 1e-6) { const g = C.gcd(n, d) || 1; f = [n / g, d / g]; break; } }
    if (!f) return C.approx(x);
    const [n, d] = f; if (n === 0) return '0';
    const top = (Math.abs(n) === 1 ? '' : Math.abs(n)) + '\\pi';
    return (n < 0 ? '-' : '') + (d === 1 ? top : '\\frac{' + top + '}{' + d + '}');
  }
  Alg.piTex = piTex;
  const strip = (n) => { while (n && n.isParenthesisNode) n = n.content; return n; };
  const Calc = () => G.HallalCalc;

  /** حل معادلة من نص */
  Alg.solveEqStr = function (s, v) {
    const m = splitCmp(s); if (!m || m.op !== '=') return null;
    const L = P(m.l), R = P(m.r);
    v = v || C.vars(P('(' + m.l + ')-(' + m.r + ')'))[0] || 'x';
    const E = P('(' + m.l + ')-(' + m.r + ')');
    const pc = C.polyCoeffs(E, v);
    if (pc) return solvePolyEq(L, R, v, pc);
    return solveGeneralEq(L, R, v);
  };

  function splitCmp(s) {
    const m = /(<=|>=|!=|<|>|=)/.exec(s);
    if (!m) return null;
    return { l: s.slice(0, m.index).trim() || '0', r: s.slice(m.index + m[0].length).trim() || '0', op: m[0] };
  }
  Alg.splitCmp = splitCmp;

  /* ---------- المتباينات ---------- */
  Alg.inequality = function (s, v) {
    const m = splitCmp(s);
    const L = P(m.l), R = P(m.r);
    const E = P('(' + m.l + ')-(' + m.r + ')');
    v = v || C.vars(E)[0] || 'x';
    const opTex = { '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge', '!=': '\\ne' }[m.op];
    const pc = C.polyCoeffs(E, v);
    const methods = [];
    const strict = m.op === '<' || m.op === '>';
    const want = (y) => m.op === '<' ? y < 0 : m.op === '>' ? y > 0 : m.op === '<=' ? y <= 1e-12 : m.op === '>=' ? y >= -1e-12 : Math.abs(y) > 1e-12;
    // نقط حرجة
    let crit = [], den = null;
    if (pc) {
      if (pc.length === 2) {
        const [b, a] = pc, x = C.clean(-b / a);
        const flip = a < 0;
        const nop = flip ? { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[m.op] : m.op;
        const st = [{ t: 'ننقل الحدود زي المعادلة بالظبط:', m: C.polyTex([0, a], v) + ' ' + opTex + ' ' + N(-b) }];
        st.push({ t: flip ? 'نقسم على ' + S(a) + ' (عدد سالب) ← لازم نقلب علامة المتباينة!' : 'نقسم على ' + S(a) + ' (عدد موجب، العلامة زي ما هي):', m: v + ' ' + { '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' }[nop] + ' ' + N(x) });
        methods.push({ name: 'نقل الحدود', steps: st });
      }
      crit = Alg.allRoots(pc).filter(z => Math.abs(z.im) < 1e-7).map(z => z.re);
    } else {
      try {
        const r = C.rat(E, v);
        const nc = C.polyCoeffs(r.numerator, v), dc = r.denominator ? C.polyCoeffs(r.denominator, v) : null;
        if (nc) crit = Alg.allRoots(nc).filter(z => Math.abs(z.im) < 1e-7).map(z => z.re);
        if (dc) { den = Alg.allRoots(dc).filter(z => Math.abs(z.im) < 1e-7).map(z => C.clean(+z.re.toFixed(9))); crit.push(...den); }
      } catch (e) { crit = numericRoots(C.fn(E, v)); }
    }
    crit = [...new Set(crit.map(x => C.clean(+x.toFixed(9))))].sort((a, b) => a - b);
    const f = C.fn(E, v);
    const pts = [-Infinity, ...crit, Infinity];
    const rows = [];
    const good = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const t = !isFinite(a) && !isFinite(b) ? 0 : !isFinite(a) ? b - 1 : !isFinite(b) ? a + 1 : (a + b) / 2;
      const y = f(t);
      rows.push([intervalTex(a, b, true, true), C.numStr(C.round(t, 3)), y > 0 ? '+' : y < 0 ? '−' : '0', want(y) ? '✓' : '✗']);
      if (want(y)) good.push([a, b]);
    }
    // ضم النقط الحرجة لو ≤ أو ≥
    const incl = (x) => !strict && !(den || []).some(d => Math.abs(d - x) < 1e-9) && Math.abs(f(x)) < 1e-9;
    const merged = [];
    for (const [a, b] of good) {
      const last = merged[merged.length - 1];
      if (last && Math.abs(last[1] - a) < 1e-12 && incl(a)) last[1] = b;
      else merged.push([a, b]);
    }
    const isolated = !strict ? crit.filter(x => incl(x) && !merged.some(([a, b]) => x >= a - 1e-12 && x <= b + 1e-12)) : [];
    const parts = merged.map(([a, b]) => intervalTex(a, b, incl(a), incl(b)));
    isolated.forEach(x => parts.push('\\{' + N(x) + '\\}'));
    const st = [
      { t: 'ننقل كل الحدود لطرف واحد:', m: T(E) + ' ' + opTex + ' 0' },
      { t: 'نجيب النقط اللي التعبير بيساوي عندها صفر' + (den && den.length ? ' أو بيبقى غير معرّف' : '') + ':', m: crit.length ? v + ' = ' + crit.map(N).join(',\\ ') : '\\text{مفيش نقط}' },
      { t: 'نعمل جدول إشارات: نختار رقم من كل فترة ونعوّض:', table: { head: ['الفترة', 'رقم تجربة', 'الإشارة', 'تحقق؟'], rows } },
      { t: 'ناخد الفترات اللي بتحقق المتباينة' + (strict ? ' (من غير الأطراف لأن العلامة < أو >)' : ' (مع الأطراف لأن العلامة ≤ أو ≥)') + ':', m: parts.length ? v + ' \\in ' + parts.join(' \\cup ') : '\\varnothing' }
    ];
    methods.push({ name: 'جدول الإشارات', steps: st });
    methods.push({ name: 'الحل بالرسم', steps: [{ t: 'نرسم y = ' + str(E) + ' ونشوف الأجزاء اللي ' + (m.op.includes('<') ? 'تحت' : 'فوق') + ' محور x:', m: '' }, { graph: { exprs: [str(E)], points: crit.map(x => [x, 0]) } }] });
    return { kind: 'inequality', kindAr: 'متباينة', answer: [parts.length ? v + ' \\in ' + parts.join(' \\cup ') : '\\text{مفيش حل}'], methods,
      inputTex: T(L) + ' ' + opTex + ' ' + T(R),
      tips: ['حل المتباينة زي المعادلة بالظبط، بس لو ضربت أو قسمت على رقم سالب اقلب العلامة.', 'في المتباينات التربيعية: هات الجذور وارسم جدول إشارات.', 'الأقواس ( ) معناها الطرف مش داخل، والأقواس [ ] معناها داخل.', 'المقام عمره ما يدخل في الحل، حتى لو العلامة ≤.'],
      similar: ['2x - 5 > 7', '-3x + 4 <= 10', 'x^2 - 4x - 5 < 0', 'x^2 >= 9', '(x-1)/(x+2) > 0'], graph: { exprs: [str(E)], points: crit.map(x => [x, 0]) } };
  };
  function intervalTex(a, b, ia, ib) {
    return (isFinite(a) && ia ? '[' : '(') + N(a) + ',\\ ' + N(b) + (isFinite(b) && ib ? ']' : ')');
  }

  /* ---------- أنظمة المعادلات ---------- */
  Alg.system = function (eqs) {
    const parsed = eqs.map(e => { const m = splitCmp(e); return { L: P(m.l), R: P(m.r), E: P('(' + m.l + ')-(' + m.r + ')') }; });
    let vars = [...new Set(parsed.flatMap(p => C.vars(p.E)))].sort();
    if (vars.includes('x')) vars = ['x', 'y', 'z', ...vars.filter(v => !'xyz'.includes(v))].filter(v => vars.includes(v));
    const n = vars.length;
    // خطي؟
    const zero = Object.fromEntries(vars.map(v => [v, 0]));
    let linear = true;
    const A = [], B = [];
    for (const p of parsed) {
      const row = [];
      for (const v of vars) {
        const d = math.derivative(p.E, v);
        if (C.vars(d).length) { linear = false; break; }
        row.push(C.clean(C.evalNum(d)));
      }
      if (!linear) break;
      A.push(row); B.push(C.clean(-C.evalNum(p.E, zero)));
    }
    const methods = [];
    const eqTex = (r, b) => C.tex(P(r.map((a, i) => a ? (a < 0 ? '-' : '+') + (Math.abs(a) === 1 ? '' : S(Math.abs(a)) + '*') + vars[i] : '').join('').replace(/^\+/, '') || '0')) + ' = ' + N(b);
    if (linear && A.length === n && (n === 2 || n === 3)) {
      const det = C.clean(math.det(A));
      const std = [{ t: 'نرتب المعادلات على الصورة القياسية:', m: A.map((r, i) => eqTex(r, B[i])).join(' \\\\ ') }];
      if (Math.abs(det) < 1e-12) {
        // لا نهائي أو مفيش
        const rk = rank(A), rk2 = rank(A.map((r, i) => [...r, B[i]]));
        const msg = rk === rk2 ? 'عدد لا نهائي من الحلول (المعادلات مش مستقلة)' : 'مفيش حل (المعادلات متعارضة / الخطوط متوازية)';
        std.push({ t: 'محدد المعاملات = 0، يبقى ' + msg, m: '' });
        return { kind: 'system', kindAr: 'نظام معادلات خطية', answer: ['\\text{' + msg + '}'], methods: [{ name: 'تحليل النظام', steps: std }], tips: tipsSystem, similar: similarSystem(), graph: n === 2 ? sysGraph(parsed, vars) : null };
      }
      const sol = math.lusolve(A, B).map(r => C.clean(r[0]));
      if (n === 2) {
        methods.push({ name: 'الحذف', steps: std.concat(elimination2(A, B, vars, sol)) });
        methods.push({ name: 'التعويض', steps: std.concat(substitution2(A, B, vars, sol)) });
      } else methods.push({ name: 'الحذف (جاوس)', steps: std.concat(gauss(A, B, vars)) });
      methods.push({ name: 'كرامر (المحددات)', steps: cramer(A, B, vars, sol) });
      if (n === 2) methods.push({ name: 'الحل بالرسم', steps: [{ t: 'كل معادلة خط مستقيم، ونقطة تقاطعهم هي الحل:', m: '(' + sol.map(N).join(',\\ ') + ')' }, { graph: sysGraph(parsed, vars, sol) }] });
      const check = parsed.map(p => ({ t: 'نعوّض في ' + str(p.L) + ' = ' + str(p.R) + ':', m: N(C.evalNum(p.L, Object.fromEntries(vars.map((v, i) => [v, sol[i]])))) + ' = ' + N(C.evalNum(p.R, Object.fromEntries(vars.map((v, i) => [v, sol[i]])))) + '\\ \\checkmark' }));
      return { kind: 'system', kindAr: 'نظام ' + (n === 2 ? 'معادلتين' : 'ثلاث معادلات') + ' خطية', inputTex: '\\begin{cases}' + parsed.map(p => T(p.L) + ' = ' + T(p.R)).join(' \\\\ ') + '\\end{cases}',
        answer: [vars.map((v, i) => v + ' = ' + N(sol[i])).join(',\\quad ')], methods, check, tips: tipsSystem, similar: similarSystem(), graph: n === 2 ? sysGraph(parsed, vars, sol) : null };
    }
    // غير خطي: تعويض لو في معادلة خطية، أو نيوتن
    if (n === 2 && parsed.length === 2) {
      const sols = newton2(parsed, vars);
      const st = [{ t: 'النظام مش خطي، فنحله عددياً (طريقة نيوتن من نقط بداية كتير) ونأكد بالرسم.', m: '' },
        { t: 'الحلول:', m: sols.length ? sols.map(s => '(' + s.map(x => C.toFrac(x) ? N(x) : C.approx(x)).join(',\\ ') + ')').join(',\\ ') : '\\text{مالقيناش حلول}' }];
      const lin = parsed.find(p => vars.every(v => !C.vars(math.derivative(p.E, v)).length));
      if (lin) st.unshift({ t: 'نصيحة: المعادلة ' + str(lin.L) + ' = ' + str(lin.R) + ' خطية، فممكن نطلّع منها متغير ونعوّض في التانية.', m: '' });
      methods.push({ name: 'حل عددي', steps: st });
      methods.push({ name: 'الحل بالرسم', steps: [{ graph: sysGraph(parsed, vars, sols[0]) }] });
      return { kind: 'system', kindAr: 'نظام معادلات غير خطي', inputTex: '\\begin{cases}' + parsed.map(p => T(p.L) + ' = ' + T(p.R)).join(' \\\\ ') + '\\end{cases}',
        answer: sols.length ? sols.map(s => '(' + vars.join(',') + ') = (' + s.map(x => C.toFrac(x) ? N(x) : C.approx(x)).join(',\\ ') + ')') : ['\\text{مفيش حلول حقيقية}'], methods, tips: tipsSystem, similar: similarSystem(), graph: sysGraph(parsed, vars, sols[0]) };
    }
    return null;
  };
  const tipsSystem = ['الحذف: اضرب معادلة في رقم عشان معامل متغير يبقى نفسه بإشارة عكسية، وبعدين اجمع.', 'التعويض أسهل لو في متغير معامله 1.', 'لو المحدد = صفر يبقى يا مفيش حل يا حلول لا نهائية.', 'اتأكد بالتعويض في المعادلتين مش واحدة بس.'];
  function rank(M) { const m = M.map(r => r.slice()); let rk = 0; const cols = m[0].length; for (let c = 0; c < cols && rk < m.length; c++) { let p = rk; while (p < m.length && Math.abs(m[p][c]) < 1e-10) p++; if (p === m.length) continue; [m[rk], m[p]] = [m[p], m[rk]]; for (let r = 0; r < m.length; r++) if (r !== rk) { const f = m[r][c] / m[rk][c]; for (let k = 0; k < cols; k++) m[r][k] -= f * m[rk][k]; } rk++; } return rk; }
  function sysGraph(parsed, vars, sol) {
    // نرسم y بدلالة x لكل معادلة (لو خطية في y)
    const exprs = [];
    for (const p of parsed) {
      const d = math.derivative(p.E, vars[1] || 'y');
      if (!C.vars(d).length) { const k = C.evalNum(d); const rest = P('(' + str(p.E) + ')-(' + k + ')*' + (vars[1] || 'y')); exprs.push(str(simp('-(' + str(rest) + ')/(' + k + ')')).replace(new RegExp('\\b' + vars[0] + '\\b', 'g'), 'x')); }
      else exprs.push({ implicit: str(p.E), vars });
    }
    return { exprs, points: sol ? [sol] : [] };
  }
  function elimination2(A, B, v, sol) {
    const [[a1, b1], [a2, b2]] = A, [c1, c2] = B;
    const st = [];
    // نحذف y
    const l = C.lcm(Math.abs(Math.round(b1)) || 1, Math.abs(Math.round(b2)) || 1);
    const k1 = Number.isInteger(b1) && Number.isInteger(b2) && b1 && b2 ? l / Math.abs(b1) : 1, k2 = Number.isInteger(b1) && Number.isInteger(b2) && b1 && b2 ? l / Math.abs(b2) : 1;
    const s = Math.sign(b1) === Math.sign(b2) ? -1 : 1;
    st.push({ t: 'عشان نحذف ' + v[1] + ': نضرب المعادلة الأولى في ' + S(k1) + ' والتانية في ' + S(s * k2) + ':', m: C.tex(P(S(a1 * k1) + '*' + v[0] + '+(' + S(b1 * k1) + ')*' + v[1])) + ' = ' + N(c1 * k1) + ' \\\\ ' + C.tex(P(S(s * a2 * k2) + '*' + v[0] + '+(' + S(s * b2 * k2) + ')*' + v[1])) + ' = ' + N(s * c2 * k2) });
    const A1 = C.clean(a1 * k1 + s * a2 * k2), C1 = C.clean(c1 * k1 + s * c2 * k2);
    st.push({ t: 'نجمع المعادلتين، فـ ' + v[1] + ' تتشال:', m: N(A1) + v[0] + ' = ' + N(C1) });
    st.push({ t: 'نقسم:', m: v[0] + ' = ' + N(sol[0]) });
    st.push({ t: 'نعوّض بقيمة ' + v[0] + ' في المعادلة الأولى:', m: N(a1) + '(' + N(sol[0]) + ') + ' + N(b1) + v[1] + ' = ' + N(c1) + ' \\Rightarrow ' + v[1] + ' = ' + N(sol[1]) });
    return st;
  }
  function substitution2(A, B, v, sol) {
    const [[a1, b1], [a2, b2]] = A, [c1, c2] = B;
    const st = [];
    if (b1 !== 0) {
      st.push({ t: 'من المعادلة الأولى نطلّع ' + v[1] + ' بدلالة ' + v[0] + ':', m: v[1] + ' = ' + C.tex(simp('(' + S(c1) + '-(' + S(a1) + ')*' + v[0] + ')/(' + S(b1) + ')')) });
      st.push({ t: 'نعوّض في المعادلة التانية:', m: N(a2) + v[0] + ' + ' + N(b2) + '\\left(' + C.tex(simp('(' + S(c1) + '-(' + S(a1) + ')*' + v[0] + ')/(' + S(b1) + ')')) + '\\right) = ' + N(c2) });
      st.push({ t: 'نحل المعادلة في ' + v[0] + ' لوحده:', m: v[0] + ' = ' + N(sol[0]) });
      st.push({ t: 'نرجع نعوّض عشان نجيب ' + v[1] + ':', m: v[1] + ' = ' + N(sol[1]) });
    }
    return st;
  }
  function cramer(A, B, v, sol) {
    const det = C.clean(math.det(A));
    const mat = (M) => '\\begin{vmatrix}' + M.map(r => r.map(N).join(' & ')).join(' \\\\ ') + '\\end{vmatrix}';
    const st = [{ t: 'نحسب محدد المعاملات Δ:', m: '\\Delta = ' + mat(A) + ' = ' + N(det) }];
    v.forEach((vv, j) => {
      const M = A.map((r, i) => r.map((x, k) => k === j ? B[i] : x));
      const dj = C.clean(math.det(M));
      st.push({ t: 'نبدّل عمود ' + vv + ' بعمود الثوابت:', m: '\\Delta_{' + vv + '} = ' + mat(M) + ' = ' + N(dj) + ' \\Rightarrow ' + vv + ' = \\frac{' + N(dj) + '}{' + N(det) + '} = ' + N(sol[j]) });
    });
    return st;
  }
  function gauss(A, B, v) {
    const M = A.map((r, i) => [...r, B[i]]);
    const n = A.length, st = [];
    const show = () => '\\left[\\begin{array}{' + 'c'.repeat(n) + '|c}' + M.map(r => r.map(x => N(C.clean(x))).join(' & ')).join(' \\\\ ') + '\\end{array}\\right]';
    st.push({ t: 'نكتب المصفوفة الممتدة:', m: show() });
    for (let c = 0; c < n; c++) {
      let p = c; while (p < n && Math.abs(M[p][c]) < 1e-12) p++;
      if (p !== c) { [M[c], M[p]] = [M[p], M[c]]; st.push({ t: 'نبدّل الصف ' + (c + 1) + ' مع الصف ' + (p + 1) + ':', m: show() }); }
      const pv = M[c][c];
      if (Math.abs(pv - 1) > 1e-12) { for (let k = 0; k <= n; k++) M[c][k] /= pv; st.push({ t: 'نقسم الصف ' + (c + 1) + ' على ' + S(pv) + ':', m: show() }); }
      const ops = [];
      for (let r = 0; r < n; r++) if (r !== c && Math.abs(M[r][c]) > 1e-12) { const f = M[r][c]; for (let k = 0; k <= n; k++) M[r][k] -= f * M[c][k]; ops.push('ص' + (r + 1) + ' ← ص' + (r + 1) + (f < 0 ? ' + ' + S(-f) : ' − ' + S(f)) + '×ص' + (c + 1)); }
      if (ops.length) st.push({ t: ops.join('، ') + ':', m: show() });
    }
    st.push({ t: 'نقرا الحل من العمود الأخير:', m: v.map((x, i) => x + ' = ' + N(C.clean(M[i][n]))).join(',\\ ') });
    return st;
  }
  function newton2(parsed, vars) {
    const [f1, f2] = parsed.map(p => p.E.compile());
    const d = parsed.map(p => vars.map(v => math.derivative(p.E, v).compile()));
    const sols = [];
    for (let i = -6; i <= 6; i += 1.5) for (let j = -6; j <= 6; j += 1.5) {
      let x = i + 0.13, y = j + 0.07;
      for (let k = 0; k < 60; k++) {
        const sc = { [vars[0]]: x, [vars[1]]: y };
        const F1 = f1.evaluate(sc), F2 = f2.evaluate(sc);
        const a = d[0][0].evaluate(sc), b = d[0][1].evaluate(sc), c = d[1][0].evaluate(sc), e = d[1][1].evaluate(sc);
        const det = a * e - b * c; if (Math.abs(det) < 1e-14) break;
        const dx = (F1 * e - F2 * b) / det, dy = (a * F2 - c * F1) / det;
        x -= dx; y -= dy; if (Math.abs(dx) + Math.abs(dy) < 1e-12) break;
      }
      const sc = { [vars[0]]: x, [vars[1]]: y };
      if (isFinite(x) && isFinite(y) && Math.abs(f1.evaluate(sc)) < 1e-8 && Math.abs(f2.evaluate(sc)) < 1e-8) {
        const s = [C.clean(+x.toFixed(8)), C.clean(+y.toFixed(8))];
        if (!sols.some(q => Math.abs(q[0] - s[0]) < 1e-6 && Math.abs(q[1] - s[1]) < 1e-6)) sols.push(s);
      }
    }
    return sols.sort((a, b) => a[0] - b[0]);
  }

  /* ---------- الحساب خطوة بخطوة ---------- */
  Alg.arithmetic = function (s) {
    const useFrac = !/\d\.\d/.test(s) && !/!/.test(s) && !/(sqrt|sin|cos|tan|log|ln|exp|pi|e\b|deg|%|\^\s*\(?\s*-?\d*\.|\^\s*\(?[0-9]+\/)/.test(s);
    let node = P(s);
    if (useFrac) node = node.transform(n => n.isConstantNode && typeof n.value === 'number' ? new math.ConstantNode(math.fraction(n.value)) : n);
    const steps = [];
    const isC = (n) => strip(n).isConstantNode;
    const val = (n) => strip(n).value;
    const opName = { '+': 'الجمع', '-': 'الطرح', '*': 'الضرب', '/': 'القسمة', '^': 'الأسس' };
    const fracSub = [];
    for (let guard = 0; guard < 40; guard++) {
      let target = null;
      node.traverse((n) => {
        if (target) return;
        if (n.isOperatorNode && n.args.every(isC)) target = n;
        else if (n.isFunctionNode && n.args.every(isC)) target = n;
      });
      // traverse بيبدأ من الأب، فنعيد البحث على أعمق واحد
      if (!target) break;
      const deep = (n) => { let found = null; n.forEach(ch => { if (!found) { const d = deepest(ch); if (d) found = d; } }); return found; };
      const deepest = (n) => {
        let f = null; n.forEach(ch => { if (!f) f = deepest(ch); });
        if (f) return f;
        if ((n.isOperatorNode || n.isFunctionNode) && n.args.every(isC)) return n;
        return null;
      };
      target = deepest(node) || target;
      let v;
      try { v = target.evaluate(); } catch (e) { break; }
      if (v && v.isFraction && v.d === 1) v = math.fraction(v.s * v.n, 1);
      if (v && typeof v === 'object' && 're' in v) break;
      let explain = '';
      if (target.isOperatorNode) {
        const [a, b] = target.args;
        if (target.fn === 'unaryMinus') explain = 'نطبّق السالب';
        else if (target.args.length === 1) explain = 'نحسب ' + str(target).replace(/\s/g, '');
        else {
          explain = 'نحسب ' + (opName[target.op] || 'العملية') + ': ' + str(strip(a)).replace(/\s/g, '') + ' ' + target.op + ' ' + str(strip(b)).replace(/\s/g, '');
          const va = val(a), vb = val(b);
          if ((target.op === '+' || target.op === '-') && va && vb && va.isFraction && vb.isFraction && va.d !== vb.d && va.d !== 1 + 0 * 0 && (va.d !== 1 || vb.d !== 1)) {
            const L = C.lcm(Number(va.d), Number(vb.d));
            const na = Number(va.s * va.n) * (L / Number(va.d)), nb = Number(vb.s * vb.n) * (L / Number(vb.d));
            fracSub.push(steps.length);
            steps.push({ t: 'نوحّد المقامات: المضاعف المشترك الأصغر لـ ' + Number(va.d) + ' و ' + Number(vb.d) + ' هو ' + L + ':', m: '\\frac{' + na + '}{' + L + '} ' + target.op + ' \\frac{' + nb + '}{' + L + '} = \\frac{' + (target.op === '+' ? na + nb : na - nb) + '}{' + L + '}' });
          }
          if (target.op === '/' && va && vb && va.isFraction && vb.isFraction && (va.d !== 1 || vb.d !== 1)) explain += ' (القسمة على كسر = الضرب في مقلوبه)';
        }
      } else explain = 'نحسب ' + target.fn.name + '(' + str(target.args[0]) + ')';
      const repl = new math.ConstantNode(typeof v === 'number' ? C.clean(v) : v);
      node = node.transform(n => (n === target ? repl : n));
      node = node.transform(n => (n.isParenthesisNode && n.content.isConstantNode ? n.content : n));
      steps.push({ t: explain, m: '= ' + T(node) });
    }
    const final = strip(node).isConstantNode ? strip(node).value : node.evaluate();
    const num = typeof final === 'number' ? final : (final && final.valueOf ? Number(final.valueOf()) : NaN);
    const dec = /\d\.\d/.test(s);
    const answer = [T(P(s)) + ' = ' + (final && final.isFraction ? T(new math.ConstantNode(final)) : N(num, { frac: !dec }))];
    if (dec && C.toFrac(num) && !Number.isInteger(C.clean(num))) answer.push('= ' + N(num));
    if (!C.toFrac(num) && isFinite(num) && C.toFrac(num * num) && num * num < 1e7) answer.push('= ' + (num < 0 ? '-' : '') + radFracTex(num * num));
    if (final && final.isFraction && Number(final.d) !== 1) {
      const n = Number(final.s * final.n), d = Number(final.d);
      if (Math.abs(n) > d) answer.push('= ' + (n < 0 ? '-' : '') + Math.floor(Math.abs(n) / d) + '\\tfrac{' + (Math.abs(n) % d) + '}{' + d + '}\\ \\text{(عدد كسري)}');
      answer.push('\\approx ' + C.approx(n / d));
    } else if (!Number.isInteger(C.clean(num)) && !C.toFrac(num)) { /* عشري */ }
    const methods = [{ name: 'ترتيب العمليات', steps: [{ t: 'الترتيب: الأقواس ← الأسس ← الضرب والقسمة (من الشمال لليمين) ← الجمع والطرح.', m: T(P(s)) }].concat(steps) }];
    return { kind: 'arithmetic', kindAr: 'عمليات حسابية', answer, methods,
      tips: ['ابدأ بالأقواس من جوّه لبرّه.', 'الضرب والقسمة ليهم نفس الأولوية، نحسبهم بالترتيب من الشمال.', 'في جمع الكسور لازم توحّد المقامات، لكن في الضرب اضرب البسط في البسط والمقام في المقام على طول.', 'القسمة على كسر = الضرب في مقلوبه.'],
      similar: ['3 + 4 * (6 - 2)^2', '2/3 + 5/6', '(3/4) / (9/8)', '12 - 3 * 2 + 8 / 4', '2^5 - 3^3'] };
  };

  /* ---------- تحليل وتبسيط تعبير ---------- */
  Alg.expression = function (s, mode) {
    const node = P(s);
    const vars = C.vars(node);
    const v = vars[0] || 'x';
    const methods = [];
    const answer = [];
    const pc = vars.length === 1 ? C.polyCoeffs(node, v) : null;
    let simple = pc ? P(C.polyStr(pc, v)) : simp(node);
    if (vars.length === 1 && !pc) {
      const f = C.fn(node, v); const ys = [0.31, 1.7, -2.3, 3.9, 0.77].map(f);
      if (ys.every(y => isFinite(y) && Math.abs(y - ys[0]) < 1e-9)) {
        simple = P(C.numStr(C.clean(ys[0])));
        methods.push({ name: 'التبسيط', steps: [{ t: 'التعبير ده قيمته ثابتة لأي ' + v + ' (متطابقة):', m: T(node) + ' = ' + N(ys[0]) }] });
      }
    }
    let factored = null;
    if (pc && pc.length > 2) {
      const f = factorPoly(pc, v);
      if (f) { factored = f.tex; methods.push({ name: 'التحليل لعوامل', steps: f.steps }); }
    }
    if (!factored && vars.length >= 1 && !pc) {
      const pat = patternFactor(node);
      if (pat) { factored = pat.tex; methods.push({ name: 'التحليل لعوامل', steps: pat.steps }); }
    }
    let expanded = null, cancelled = null;
    expanded = C.expand(node);
    if (vars.length === 1) {
      try {
        const r = C.rat(node, v);
        if (r.denominator) {
          const nc = C.polyCoeffs(r.numerator, v), dc = C.polyCoeffs(r.denominator, v);
          const g = nc && dc ? polyGcd(nc, dc) : null;
          if (g && g.length > 1) {
            const qn = Alg.polyDiv(nc, g).q, qd = Alg.polyDiv(dc, g).q;
            const fN = factorPoly(nc, v), fD = factorPoly(dc, v);
            const res = qd.length === 1 ? C.polyStr(qn.map(x => x / qd[0]), v) : '(' + C.polyStr(qn, v) + ')/(' + C.polyStr(qd, v) + ')';
            cancelled = P(res);
            const st = [{ t: 'نحلل البسط والمقام لعوامل:', m: '\\frac{' + (fN ? fN.tex : C.polyTex(nc, v)) + '}{' + (fD ? fD.tex : C.polyTex(dc, v)) + '}' },
              { t: 'نختصر العامل المشترك ' + '(' + C.polyStr(g, v) + ')' + ' من البسط والمقام:', m: T(cancelled) },
              { t: 'شرط: ' + v + ' مايساويش القيم اللي بتصفّر العامل اللي اتشال.', m: Alg.rationalRoots(g).map(z => v + ' \\ne ' + N(z)).join(',\\ ') }];
            methods.unshift({ name: 'الاختصار', steps: st });
          }
        }
      } catch (e) { /* */ }
    }
    if (expanded && str(expanded) !== str(node)) methods.push({ name: 'فك الأقواس', steps: [{ t: 'نضرب كل حد في كل حد (التوزيع) ونجمع الحدود المتشابهة:', m: T(node) + ' = ' + T(expanded) }] });
    if (str(simple) !== str(node) && !methods.some(m => m.name === 'التبسيط')) methods.unshift({ name: 'التبسيط', steps: [{ t: 'نجمع الحدود المتشابهة ونختصر:', m: T(node) + ' = ' + T(simple) }] });
    const order = mode === 'factor' ? ['التحليل لعوامل'] : mode === 'expand' ? ['فك الأقواس'] : [];
    if (order.length) methods.sort((a, b) => (order.includes(b.name) ? 1 : 0) - (order.includes(a.name) ? 1 : 0));
    if (mode === 'factor' && factored) answer.push(T(node) + ' = ' + factored);
    else if (mode === 'expand' && expanded) answer.push(T(node) + ' = ' + T(expanded));
    else if (cancelled) answer.push(T(node) + ' = ' + T(cancelled));
    else { answer.push(T(node) + ' = ' + T(simple)); if (factored && factored !== T(simple)) answer.push('= ' + factored); }
    if (vars.length === 1) {
      const d = simp(math.derivative(node, v));
      methods.push({ name: 'معلومات عن الدالة', steps: [
        { t: 'المشتقة:', m: "f'(" + v + ') = ' + T(d) },
        { t: 'نقطة التقاطع مع محور y:', m: 'f(0) = ' + N(C.evalNum(node, { [v]: 0 })) },
        { graph: { exprs: [str(node).replace(new RegExp('\\b' + v + '\\b', 'g'), 'x')] } }
      ] });
    }
    if (!methods.length) methods.push({ name: 'التبسيط', steps: [{ t: 'التعبير في أبسط صورة.', m: T(node) }] });
    return { kind: 'expression', kindAr: mode === 'factor' ? 'تحليل لعوامل' : mode === 'expand' ? 'فك الأقواس' : 'تبسيط تعبير', answer, methods,
      tips: ['دايماً ابدأ بالعامل المشترك الأكبر.', 'فرق مربعين: a² − b² = (a − b)(a + b).', 'المربع الكامل: a² ± 2ab + b² = (a ± b)².', 'مجموع/فرق مكعبين: a³ ± b³ = (a ± b)(a² ∓ ab + b²).', 'ثلاثي الحدود x² + bx + c: دوّر على عددين ضربهم c ومجموعهم b.'],
      similar: ['x^2 - 9', 'x^2 + 6x + 9', '2x^2 + 7x + 3', 'x^3 - 8', '(x + 2)(x - 5)', '3x^3 - 12x'], graph: vars.length === 1 ? { exprs: [str(node).replace(new RegExp('\\b' + v + '\\b', 'g'), 'x')] } : null };
  };
  function polyGcd(a, b) {
    a = a.slice(); b = b.slice();
    const trim = (p) => { while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-9) p.pop(); return p; };
    trim(a); trim(b);
    let guard = 0;
    while (b.length > 1 || Math.abs(b[0]) > 1e-9) {
      if (guard++ > 30) return null;
      const r = trim(Alg.polyDiv(a, b).r.map(x => Math.abs(x) < 1e-9 ? 0 : x));
      a = b; b = r;
      if (b.length === 1 && Math.abs(b[0]) < 1e-9) break;
    }
    const lead = a[a.length - 1];
    return a.map(x => C.clean(x / lead));
  }
  Alg.polyGcd = polyGcd;
  function factorPoly(c, v) {
    let coeffs = c.slice();
    const steps = [];
    let z = 0; while (coeffs.length > 1 && Math.abs(coeffs[0]) < 1e-12) { coeffs.shift(); z++; }
    const ints = coeffs.every(Number.isInteger);
    let g = ints ? coeffs.reduce((a, b) => C.gcd(a, b)) : 1;
    if (coeffs[coeffs.length - 1] < 0) g = -g;
    let front = '';
    if ((Math.abs(g) !== 1 || g < 0) || z) {
      front = (g === -1 ? '-' : Math.abs(g) !== 1 || g < 0 ? N(g) : '') + (z ? v + (z > 1 ? '^{' + z + '}' : '') : '');
      coeffs = coeffs.map(x => x / g);
      steps.push({ t: 'نطلّع العامل المشترك الأكبر:', m: front + '\\left(' + C.polyTex(coeffs, v) + '\\right)' });
    }
    const roots = Alg.rationalRoots(coeffs);
    let rest = coeffs.slice();
    const facs = [];
    for (const r of roots) {
      const f = C.toFrac(r); if (!f) continue;
      const [p, q] = f;
      facs.push('(' + (q === 1 ? '' : q) + v + (p < 0 ? ' + ' + (-p) : ' - ' + p) + ')');
      rest = Alg.synth(rest, r).q.map(x => x * q);
      rest = rest.map(x => C.clean(x));
      const lead = rest[rest.length - 1];
      rest = rest.map(x => x / (lead / (rest[rest.length - 1] / lead * lead) || 1));
    }
    if (!facs.length && coeffs.length - 1 === 2) {
      steps.push({ t: 'المميّز مش مربع كامل، فالتعبير مايتحللش على الأعداد النسبية.', m: '\\Delta = ' + N(coeffs[1] * coeffs[1] - 4 * coeffs[2] * coeffs[0]) });
      return steps.length > 1 ? { tex: front + '\\left(' + C.polyTex(coeffs, v) + '\\right)', steps } : null;
    }
    if (!facs.length) return front ? { tex: front + '\\left(' + C.polyTex(coeffs, v) + '\\right)', steps } : null;
    // نعيد حساب الباقي بدقة
    let remPoly = coeffs.slice(); for (const r of roots) remPoly = Alg.synth(remPoly, r).q;
    const qProd = roots.reduce((s, r) => s * (C.toFrac(r) ? C.toFrac(r)[1] : 1), 1);
    remPoly = remPoly.map(x => C.clean(x / qProd));
    const restTex = remPoly.length > 1 ? '\\left(' + C.polyTex(remPoly, v) + '\\right)' : (Math.abs(remPoly[0] - 1) < 1e-12 ? '' : (remPoly[0] === -1 ? '-' : N(remPoly[0])));
    if (coeffs.length === 3) steps.push({ t: 'ندوّر على عددين حاصل ضربهم = a×c ومجموعهم = b، أو نجيب الجذور:', m: v + ' = ' + roots.map(N).join(',\\ ') });
    else steps.push({ t: 'نجرّب قواسم الحد المطلق: الجذور ' + roots.map(S).join('، ') + ' بتصفّر التعبير، فكل جذر r بيدّي عامل (x − r):', m: '' });
    const cnt = {}; facs.forEach(f => { cnt[f] = (cnt[f] || 0) + 1; });
    const tex = (restTex.length === 1 && restTex === '-' ? '-' : '') + front + (restTex !== '-' ? restTex : '') + Object.keys(cnt).map(f => '\\left(' + T(P(f)) + '\\right)' + (cnt[f] > 1 ? '^{' + cnt[f] + '}' : '')).join('');
    steps.push({ t: 'التحليل النهائي:', m: tex });
    return { tex, steps };
  }
  function patternFactor(node) {
    // a^2 - b^2 بأي متغيرات
    const s = strip(node);
    if (s.isOperatorNode && s.op === '-' ) {
      const sq = (n) => {
        n = strip(n);
        if (n.isConstantNode) return Number.isInteger(Math.sqrt(n.value)) ? String(Math.sqrt(n.value)) : null;
        if (n.isOperatorNode && n.op === '^') { const e = C.evalNum(n.args[1]); if (Number.isInteger(e) && e % 2 === 0) return e === 2 ? str(n.args[0]) : '(' + str(n.args[0]) + ')^' + (e / 2); return null; }
        if (n.isOperatorNode && n.op === '*') { const a = sq(n.args[0]), b = sq(n.args[1]); return a && b ? a + '*' + b : null; }
        return null;
      };
      const a = sq(s.args[0]), b = sq(s.args[1]);
      if (a && b) {
        const w = (q) => /[+\-]/.test(q) ? '\\left(' + T(P(q)) + '\\right)' : T(P(q));
        const t = '\\left(' + w(a) + ' - ' + w(b) + '\\right)\\left(' + w(a) + ' + ' + w(b) + '\\right)';
        return { tex: t, steps: [{ t: 'ده فرق بين مربعين: a² − b² = (a − b)(a + b)', m: 'a = ' + T(P(a)) + ',\\ b = ' + T(P(b)) }, { t: 'التحليل:', m: t }] };
      }
    }
    return null;
  }

  /* ---------- أعداد: ق.م.أ / م.م.أ / عوامل أولية ---------- */
  Alg.primeFactor = function (n) {
    n = Math.round(Math.abs(n));
    const rows = []; let m = n; const fac = {};
    for (let p = 2; p * p <= m; p++) while (m % p === 0) { rows.push([String(m), String(p)]); fac[p] = (fac[p] || 0) + 1; m /= p; }
    if (m > 1) { rows.push([String(m), String(m)]); fac[m] = (fac[m] || 0) + 1; }
    rows.push(['1', '']);
    const tex = Object.entries(fac).map(([p, e]) => p + (e > 1 ? '^{' + e + '}' : '')).join(' \\times ');
    return { tex, fac, steps: [{ t: 'نقسم على أصغر عدد أولي ينفع ونكمل لحد ما نوصل لـ 1:', table: { head: ['العدد', 'القاسم الأولي'], rows } }, { t: 'النتيجة:', m: n + ' = ' + tex }] };
  };
  Alg.gcdLcm = function (nums, which) {
    const fs = nums.map(n => Alg.primeFactor(n));
    const primes = [...new Set(fs.flatMap(f => Object.keys(f.fac).map(Number)))].sort((a, b) => a - b);
    const g = nums.reduce((a, b) => C.gcd(a, b)), l = nums.reduce((a, b) => C.lcm(a, b));
    const st = fs.map((f, i) => ({ t: 'تحليل ' + nums[i] + ' لعوامله الأولية:', m: nums[i] + ' = ' + f.tex }));
    const gt = primes.filter(p => fs.every(f => f.fac[p])).map(p => { const e = Math.min(...fs.map(f => f.fac[p])); return p + (e > 1 ? '^{' + e + '}' : ''); }).join(' \\times ') || '1';
    const lt = primes.map(p => { const e = Math.max(...fs.map(f => f.fac[p] || 0)); return p + (e > 1 ? '^{' + e + '}' : ''); }).join(' \\times ');
    const methods = [{ name: 'التحليل لعوامل أولية', steps: st.concat([
      { t: 'ق.م.أ = حاصل ضرب العوامل المشتركة بأصغر أس:', m: '\\gcd = ' + gt + ' = ' + g },
      { t: 'م.م.أ = حاصل ضرب كل العوامل بأكبر أس:', m: '\\text{lcm} = ' + lt + ' = ' + l }]) }];
    if (nums.length === 2) {
      const eu = []; let [a, b] = nums.slice().sort((x, y) => y - x);
      while (b) { eu.push({ t: '', m: a + ' = ' + b + ' \\times ' + Math.floor(a / b) + ' + ' + (a % b) }); [a, b] = [b, a % b]; }
      methods.push({ name: 'خوارزمية إقليدس', steps: [{ t: 'نقسم الكبير على الصغير ونكمل بالباقي لحد ما الباقي يبقى صفر، وآخر قاسم هو ق.م.أ:', m: '' }].concat(eu).concat([{ t: 'وبعدين:', m: '\\text{lcm} = \\frac{' + nums[0] + ' \\times ' + nums[1] + '}{' + g + '} = ' + l }]) });
    }
    return { kind: 'numbers', kindAr: 'القاسم والمضاعف المشترك', answer: ['\\gcd(' + nums.join(',') + ') = ' + g, '\\text{lcm}(' + nums.join(',') + ') = ' + l], methods,
      tips: ['ق.م.أ: العوامل المشتركة بس، بأصغر أس.', 'م.م.أ: كل العوامل، بأكبر أس.', 'لعددين: ق.م.أ × م.م.أ = حاصل ضرب العددين.'], similar: ['gcd(24, 36)', 'lcm(4, 6, 10)', 'gcd(84, 126)'] };
  };

  /* ---------- مصفوفات ---------- */
  Alg.matrix = function (M, op) {
    const n = M.length, m = M[0].length;
    const mat = (X, br = 'bmatrix') => '\\begin{' + br + '}' + X.map(r => r.map(x => N(C.clean(x))).join(' & ')).join(' \\\\ ') + '\\end{' + br + '}';
    const methods = [], answer = [];
    if (n === m) {
      const det = C.clean(math.det(M));
      const st = [];
      if (n === 2) st.push({ t: 'محدد 2×2 = (القطر الرئيسي) − (القطر التاني):', m: '(' + N(M[0][0]) + ')(' + N(M[1][1]) + ') - (' + N(M[0][1]) + ')(' + N(M[1][0]) + ') = ' + N(det) });
      else if (n === 3) {
        const minors = [0, 1, 2].map(j => { const sm = M.slice(1).map(r => r.filter((_, k) => k !== j)); return C.clean(math.det(sm)); });
        st.push({ t: 'نفك بالصف الأول (بالإشارات + − +):', m: N(M[0][0]) + mat(M.slice(1).map(r => [r[1], r[2]]), 'vmatrix') + ' - ' + N(M[0][1]) + mat(M.slice(1).map(r => [r[0], r[2]]), 'vmatrix') + ' + ' + N(M[0][2]) + mat(M.slice(1).map(r => [r[0], r[1]]), 'vmatrix') });
        st.push({ t: 'نحسب كل محدد صغير:', m: N(M[0][0]) + '(' + N(minors[0]) + ') - ' + N(M[0][1]) + '(' + N(minors[1]) + ') + ' + N(M[0][2]) + '(' + N(minors[2]) + ') = ' + N(det) });
      } else st.push({ t: 'المحدد:', m: N(det) });
      methods.push({ name: 'المحدد', steps: st });
      answer.push('|A| = ' + N(det));
      if (Math.abs(det) > 1e-12) {
        const inv = math.inv(M).map(r => r.map(C.clean));
        const st2 = [];
        if (n === 2) {
          st2.push({ t: 'معكوس 2×2: نبدّل عناصر القطر الرئيسي، نغيّر إشارة التانيين، ونقسم على المحدد:', m: 'A^{-1} = \\frac{1}{' + N(det) + '}' + mat([[M[1][1], -M[0][1]], [-M[1][0], M[0][0]]]) });
        } else st2.push({ t: 'بطريقة جاوس–جوردان: نكتب [A | I] ونعمل عمليات صفوف لحد ما A تبقى I:', m: '' });
        st2.push({ t: 'النتيجة:', m: 'A^{-1} = ' + mat(inv) });
        methods.push({ name: 'المعكوس', steps: st2 });
        answer.push('A^{-1} = ' + mat(inv));
      } else methods.push({ name: 'المعكوس', steps: [{ t: 'المحدد = صفر، يبقى المصفوفة مالهاش معكوس (منفردة).', m: '' }] });
    }
    const tr = M[0].map((_, j) => M.map(r => r[j]));
    methods.push({ name: 'المدوّر', steps: [{ t: 'نحوّل الصفوف لأعمدة:', m: 'A^T = ' + mat(tr) }] });
    methods.push({ name: 'الرتبة', steps: [{ t: 'عدد الصفوف المستقلة بعد الحذف:', m: '\\text{rank}(A) = ' + rank(M) }] });
    return { kind: 'matrix', kindAr: 'مصفوفات', inputTex: 'A = ' + mat(M), answer: answer.length ? answer : ['A^T = ' + mat(tr)], methods,
      tips: ['محدد 2×2 = ad − bc.', 'المصفوفة ليها معكوس بس لو محددها ≠ صفر.', 'ضرب المصفوفات: صف من الأولى × عمود من التانية.', 'A·A⁻¹ = I دايماً، استخدمها للتأكد.'], similar: ['[[2,1],[5,3]]', '[[1,2,3],[0,1,4],[5,6,0]]', '[[4,7],[2,6]]'] };
  };

  /* ---------- إحصاء ---------- */
  Alg.stats = function (xs) {
    const n = xs.length, sorted = xs.slice().sort((a, b) => a - b);
    const sum = xs.reduce((a, b) => a + b, 0), mean = sum / n;
    const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    const freq = {}; xs.forEach(x => freq[x] = (freq[x] || 0) + 1);
    const mx = Math.max(...Object.values(freq));
    const modes = mx > 1 ? Object.keys(freq).filter(k => freq[k] === mx).map(Number) : [];
    const dev = xs.map(x => [x, C.clean(x - mean), C.clean((x - mean) ** 2)]);
    const ss = dev.reduce((a, d) => a + d[2], 0);
    const varP = ss / n, varS = n > 1 ? ss / (n - 1) : 0;
    const q = (p) => { const pos = (n - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos); return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo); };
    const methods = [
      { name: 'المتوسط', steps: [{ t: 'المتوسط = مجموع القيم ÷ عددها', m: '\\bar{x} = \\frac{' + xs.map(S).join('+') + '}{' + n + '} = \\frac{' + N(sum) + '}{' + n + '} = ' + N(mean) + (C.toFrac(mean) && !Number.isInteger(mean) ? ' \\approx ' + C.approx(mean) : '') }] },
      { name: 'الوسيط والمنوال', steps: [
        { t: 'نرتب القيم تصاعدياً:', m: sorted.map(S).join(',\\ ') },
        { t: n % 2 ? 'العدد فردي (' + n + ')، فالوسيط هو القيمة اللي في النص (رقم ' + ((n + 1) / 2) + '):' : 'العدد زوجي (' + n + ')، فالوسيط = متوسط القيمتين اللي في النص:', m: '\\text{الوسيط} = ' + N(med) },
        { t: 'المنوال = القيمة الأكتر تكراراً:', m: modes.length ? modes.map(S).join(',\\ ') + '\\ (' + mx + '\\ \\text{مرات})' : '\\text{مفيش منوال (كل قيمة متكررة مرة)}' },
        { t: 'المدى = أكبر قيمة − أصغر قيمة:', m: N(sorted[n - 1]) + ' - ' + N(sorted[0]) + ' = ' + N(sorted[n - 1] - sorted[0]) }
      ] },
      { name: 'التباين والانحراف المعياري', steps: [
        { t: 'نطرح المتوسط من كل قيمة ونربّع:', table: { head: ['x', 'x − x̄', '(x − x̄)²'], rows: dev.map(d => d.map(z => C.approx(z))) } },
        { t: 'مجموع المربعات:', m: '\\sum (x-\\bar{x})^2 = ' + C.approx(ss) },
        { t: 'تباين المجتمع (نقسم على n):', m: '\\sigma^2 = \\frac{' + C.approx(ss) + '}{' + n + '} = ' + C.approx(varP) + ',\\quad \\sigma = ' + C.approx(Math.sqrt(varP)) },
        { t: 'تباين العينة (نقسم على n − 1):', m: 's^2 = \\frac{' + C.approx(ss) + '}{' + (n - 1) + '} = ' + C.approx(varS) + ',\\quad s = ' + C.approx(Math.sqrt(varS)) }
      ] },
      { name: 'الربيعيات', steps: [{ t: 'الربيع الأدنى والأعلى:', m: 'Q_1 = ' + C.approx(q(0.25)) + ',\\quad Q_3 = ' + C.approx(q(0.75)) + ',\\quad IQR = ' + C.approx(q(0.75) - q(0.25)) }] }
    ];
    return { kind: 'stats', kindAr: 'إحصاء', inputTex: '\\{' + xs.map(S).join(',\\ ') + '\\}',
      answer: ['\\bar{x} = ' + (C.toFrac(mean) && !Number.isInteger(mean) ? C.approx(mean) : N(mean)), '\\text{الوسيط} = ' + N(med), '\\sigma = ' + C.approx(Math.sqrt(varP)) + ',\\quad s = ' + C.approx(Math.sqrt(varS))], methods,
      tips: ['الوسيط لازم ترتب القيم الأول.', 'الانحراف المعياري = الجذر التربيعي للتباين.', 'في العينة نقسم على n − 1، وفي المجتمع كله على n.', 'لو في قيمة شاذة (بعيدة جداً)، الوسيط بيعبّر أحسن من المتوسط.'],
      similar: ['4, 8, 15, 16, 23, 42', '2, 3, 3, 5, 7, 10', '12, 15, 11, 18, 15, 20, 15'] };
  };

  /* ---------- مسائل مشابهة ---------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const nz = (a, b) => { let x = 0; while (!x) x = rnd(a, b); return x; };
  function similarLinear() { const out = []; for (let i = 0; i < 4; i++) { const a = nz(-6, 9), x = rnd(-8, 9), b = rnd(-12, 12), c = nz(-4, 4); out.push(C.polyStr([b, a]) + ' = ' + C.polyStr([a * x + b - c * x, c]).replace(/ /g, ' ')); } return out; }
  function similarQuad() { const out = []; for (let i = 0; i < 4; i++) { const r1 = rnd(-7, 7), r2 = rnd(-7, 7), a = i === 3 ? nz(2, 3) : 1; out.push(C.polyStr([a * r1 * r2, -a * (r1 + r2), a]) + ' = 0'); } out.push('x^2 + 2x + 5 = 0'); return out; }
  function similarPoly(deg) { const out = []; for (let i = 0; i < 3; i++) { const rs = Array.from({ length: deg }, () => rnd(-4, 4)); let c = [1]; for (const r of rs) { const n = new Array(c.length + 1).fill(0); c.forEach((ci, k) => { n[k + 1] += ci; n[k] -= r * ci; }); c = n; } out.push(C.polyStr(c) + ' = 0'); } return out; }
  function similarSystem() { const out = []; for (let i = 0; i < 3; i++) { const x = rnd(-5, 6), y = rnd(-5, 6), a = nz(-4, 5), b = nz(-4, 5), c = nz(-4, 5), d = nz(-4, 5); if (a * d - b * c === 0) continue; out.push(C.polyStr([0, a]) + ' + ' + C.polyStr([0, b], 'y').replace(/^-/, '(-1)*') + ' = ' + (a * x + b * y) + ', ' + C.polyStr([0, c]) + ' + ' + C.polyStr([0, d], 'y').replace(/^-/, '(-1)*') + ' = ' + (c * x + d * y)); } out.push('x + y + z = 6, 2x - y + z = 3, x + 2y - z = 2'); return out.map(s => s.replace(/\+ \(-1\)\*/g, '- ')); }
  function similarFor(kind) {
    return {
      abs: ['|2x - 1| = 7', '|x + 4| = 3', '|3x| = 12'], radical: ['sqrt(x + 7) = x + 1', 'sqrt(2x - 1) = 3', 'sqrt(x) = x - 2'],
      exp: ['2^x = 32', '3^(x + 1) = 81', 'e^x = 10', '5^(2x) = 125'], log: ['log(x) = 2', 'log_2(x + 3) = 4', 'ln(x) = 1'],
      trig: ['sin(x) = 1/2', 'cos(x) = -sqrt(2)/2', 'tan(x) = 1', '2sin(x) = 1'], rational: ['1/x + 1/(x+2) = 1', '(x+1)/(x-2) = 3', 'x/(x-1) = 2'],
      equation: ['x^3 = 2^x', 'e^x = x + 2', 'cos(x) = x']
    }[kind] || [];
  }

  Alg.similarQuad = similarQuad; Alg.similarLinear = similarLinear;
  Alg.solvePolyEq = solvePolyEq; Alg.solveGeneralEq = solveGeneralEq;

  /* ---------- القسمة المطوّلة (أعداد) ---------- */
  Alg.longDivision = function (aIn, bIn) {
    let a = Number(aIn), b = Number(bIn);
    if (!isFinite(a) || !isFinite(b)) return null;
    if (b === 0) return { kind: 'longdiv', kindAr: 'قسمة مطوّلة', answer: ['\\text{القسمة على صفر غير معرّفة}'], methods: [{ name: 'القسمة المطوّلة', steps: [{ t: 'مينفعش نقسم أي عدد على صفر.', m: '' }] }] };
    const neg = (a < 0) !== (b < 0); a = Math.abs(a); b = Math.abs(b);
    const pre = []; const S = (x) => String(C.clean(Number(x)));
    // نخلّي المقسوم عليه عدد صحيح
    const decs = (x) => { const t = String(x); return t.includes('.') ? t.split('.')[1].length : 0; };
    const k = Math.max(decs(b), 0);
    if (k) { const p = Math.pow(10, k); pre.push({ t: 'المقسوم عليه فيه علامة عشرية، فنضرب الاتنين في ' + p + ' عشان يبقى عدد صحيح (الناتج مابيتغيرش):', m: S(a) + ' \\div ' + S(b) + ' = ' + S(C.clean(a * p)) + ' \\div ' + S(C.clean(b * p)) }); a = C.clean(a * p); b = C.clean(b * p); }
    if (!Number.isInteger(b) || b > 1e9) return null;
    const aStr = String(a);
    const [intPart, fracPart = ''] = aStr.split('.');
    const maxDec = Math.max(C.settings.decimals || 4, fracPart.length);
    const digits = intPart.split('').map(Number);
    const steps = pre.slice();
    steps.push({ t: 'نكتب ' + S(a) + ' (المقسوم) جوّه، و ' + b + ' (المقسوم عليه) برّه، وبنقسم رقم رقم من الشمال:', m: b + '\\overline{)\\,' + aStr + '}' });
    let rem = 0, q = '', started = false, layout = [], col = 0;
    const work = []; // لكل خطوة: [المأخوذ، الرقم في الناتج، الضرب، الباقي]
    const doDigit = (d, isDec) => {
      const cur = rem * 10 + d;
      const qd = Math.floor(cur / b), prod = qd * b, r = cur - prod;
      if (!started && qd === 0 && !isDec) {
        if (q === '' && intPart.length > 1) { steps.push({ t: 'الرقم ' + cur + ' أصغر من ' + b + '، فناخد معاه الرقم اللي بعده.', m: '' }); }
        rem = cur; q += q === '' ? '' : '0'; return;
      }
      started = true;
      q += String(qd);
      work.push([cur, qd, prod, r]);
      steps.push({ t: 'كام ' + b + ' في ' + cur + '؟ ' + qd + ' مرات (' + qd + ' × ' + b + ' = ' + prod + ')، نكتب ' + qd + ' في الناتج ونطرح:', m: cur + ' - ' + prod + ' = ' + r + (isDec ? '' : '') });
      rem = r;
    };
    digits.forEach((d, i) => { doDigit(d, false); if (i < digits.length - 1 && started) steps.push({ t: 'ننزّل الرقم اللي بعده (' + digits[i + 1] + ') جنب الباقي ' + rem + ' فيبقى ' + (rem * 10 + digits[i + 1]) + '.', m: '' }); });
    if (q === '' || !started) { q = '0'; }
    let decQ = '';
    const fd = fracPart.split('').map(Number);
    let i = 0;
    if (rem !== 0 || fd.length) {
      steps.push({ t: rem !== 0 ? 'خلصت أرقام العدد الصحيح وفاضل باقي ' + rem + '. نحط علامة عشرية في الناتج ونكمّل بإننا ننزّل أصفار:' : 'نكمّل بالأرقام اللي بعد العلامة العشرية:', m: '' });
      while ((rem !== 0 || i < fd.length) && decQ.length < maxDec) {
        const d = i < fd.length ? fd[i] : 0; i++;
        const cur = rem * 10 + d, qd = Math.floor(cur / b), prod = qd * b, r = cur - prod;
        decQ += String(qd); work.push([cur, qd, prod, r]);
        steps.push({ t: 'ننزّل ' + (i <= fd.length ? d : '0') + ' فيبقى ' + cur + '. ' + qd + ' × ' + b + ' = ' + prod + '، والباقي:', m: cur + ' - ' + prod + ' = ' + r });
        rem = r;
      }
    }
    const qStr = (neg ? '-' : '') + String(Number(q)) + (decQ ? '.' + decQ : '');
    const exact = rem === 0;
    // جدول الشغل
    const tbl = { head: ['المأخوذ', 'رقم الناتج', 'الضرب', 'الباقي'], rows: work.map(w => w.map(String)), dir: 'ltr' };
    steps.push({ t: 'ملخّص الخطوات:', table: tbl });
    const A0 = Number(aIn), B0 = Number(bIn);
    const intQ = Math.trunc(Math.abs(A0) / Math.abs(B0)), intR = C.clean(Math.abs(A0) - intQ * Math.abs(B0));
    const answer = [S(A0) + ' \\div ' + S(B0) + ' = ' + qStr + (exact ? '' : '\\ldots')];
    if (Number.isInteger(A0) && Number.isInteger(B0) && intR !== 0) answer.push('\\text{أو: خارج القسمة } ' + (neg ? '-' : '') + intQ + '\\text{ والباقي } ' + intR);
    const methods = [{ name: 'القسمة المطوّلة', steps }];
    if (Number.isInteger(A0) && Number.isInteger(B0)) {
      const g = C.gcd(A0, B0), n = A0 / g, d = B0 / g;
      const st2 = [{ t: 'نكتب القسمة ككسر ونختصر على ق.م.أ (' + g + '):', m: '\\frac{' + A0 + '}{' + B0 + '} = ' + (Math.abs(d) === 1 ? n : '\\frac{' + n + '}{' + d + '}') }];
      if (Math.abs(d) !== 1 && Math.abs(n) > Math.abs(d)) st2.push({ t: 'كعدد كسري:', m: (neg ? '-' : '') + intQ + '\\tfrac{' + intR + '}{' + Math.abs(B0) + '}' + (g > 1 ? ' = ' + (neg ? '-' : '') + intQ + '\\tfrac{' + (intR / g) + '}{' + (Math.abs(B0) / g) + '}' : '') });
      methods.push({ name: 'ككسر وعدد كسري', steps: st2 });
      methods.push({ name: 'التحقق', steps: [{ t: 'المقسوم = (المقسوم عليه × خارج القسمة) + الباقي:', m: Math.abs(B0) + ' \\times ' + intQ + ' + ' + intR + ' = ' + (Math.abs(B0) * intQ + intR) + '\\ \\checkmark' }] });
    }
    return { kind: 'longdiv', kindAr: 'قسمة مطوّلة', inputTex: S(A0) + ' \\div ' + S(B0), answer, methods,
      tips: ['خطوات كل دورة: اقسم ← اضرب ← اطرح ← نزّل الرقم اللي بعده.', 'الباقي لازم دايماً يبقى أصغر من المقسوم عليه، لو أكبر يبقى رقم الناتج صغير وزوّده.', 'لو الرقم المأخوذ أصغر من المقسوم عليه، اكتب 0 في الناتج ونزّل اللي بعده.', 'عشان تتأكد: اضرب الناتج في المقسوم عليه وزوّد الباقي، لازم يطلع المقسوم.'],
      similar: ['قسمة مطولة 7584 / 12', 'قسمة مطولة 9876 / 23', 'قسمة مطولة 125 / 8', 'قسمة مطولة 1000 / 7', 'قسمة مطولة 45.6 / 1.2'] };
  };

  /* ---------- القسمة المطوّلة (كثيرات حدود) ---------- */
  Alg.polyLongDivision = function (n, d, v = 'x') {
    n = n.slice(); d = d.slice();
    while (n.length > 1 && Math.abs(n[n.length - 1]) < 1e-12) n.pop();
    while (d.length > 1 && Math.abs(d[d.length - 1]) < 1e-12) d.pop();
    if (d.length < 2 || n.length < d.length) return null;
    const term = (c, p) => C.polyTex([...new Array(p).fill(0), c], v);
    const steps = [{ t: 'نرتّب الحدود تنازلياً (ونحط صفر مكان أي قوة ناقصة) ونبدأ:', m: '\\frac{' + C.polyTex(n, v) + '}{' + C.polyTex(d, v) + '}' }];
    let r = n.slice(); const q = new Array(n.length - d.length + 1).fill(0);
    const dl = d[d.length - 1], dd = d.length - 1;
    let guard = 0;
    while (r.length - 1 >= dd && r.some(x => Math.abs(x) > 1e-12) && guard++ < 20) {
      const lead = r[r.length - 1], p = r.length - 1 - dd, c = C.clean(lead / dl);
      q[p] = c;
      const sub = d.map(x => C.clean(x * c));
      const prod = [...new Array(p).fill(0), ...sub];
      steps.push({ t: 'نقسم الحد الأول (' + term(lead, r.length - 1).replace(/\\/g, '') + ') على الحد الأول في المقسوم عليه (' + term(dl, dd).replace(/\\/g, '') + '):', m: '\\frac{' + term(lead, r.length - 1) + '}{' + term(dl, dd) + '} = ' + term(c, p) });
      steps.push({ t: 'نضرب الناتج في المقسوم عليه كله ونطرح:', m: '\\left(' + C.polyTex(r, v) + '\\right) - \\left(' + C.polyTex(prod, v) + '\\right)' });
      const nr = r.map((x, i) => C.clean(x - (prod[i] || 0)));
      nr.pop();
      while (nr.length > 1 && Math.abs(nr[nr.length - 1]) < 1e-12) nr.pop();
      r = nr.length ? nr : [0];
      steps.push({ t: 'الباقي لحد دلوقتي:', m: C.polyTex(r, v) });
      if (r.length - 1 < dd) break;
    }
    const zero = r.every(x => Math.abs(x) < 1e-12);
    steps.push({ t: zero ? 'الباقي صفر، يعني القسمة تامة.' : 'درجة الباقي أقل من درجة المقسوم عليه، فنقف هنا.', m: '\\text{الناتج} = ' + C.polyTex(q, v) + (zero ? '' : ',\\quad \\text{الباقي} = ' + C.polyTex(r, v)) });
    const rNeg = !zero && r[r.length - 1] < 0;
    const ansTex = C.polyTex(q, v) + (zero ? '' : (rNeg ? ' - ' : ' + ') + '\\frac{' + C.polyTex(rNeg ? r.map(x => -x) : r, v) + '}{' + C.polyTex(d, v) + '}');
    const methods = [{ name: 'القسمة المطوّلة', steps }];
    if (dd === 1 && Math.abs(dl - 1) < 1e-12) {
      const c0 = -d[0], sy = Alg.synth(n, c0);
      methods.push({ name: 'القسمة التركيبية', steps: [
        { t: 'المقسوم عليه على الصورة (x − c) حيث c = ' + S(c0) + '، فنستخدم القسمة التركيبية (أسرع): نكتب المعاملات، ننزّل الأول، نضرب في c ونجمع.', m: '' },
        (() => { const bot = sy.q.slice().reverse().concat([sy.rem]); return { t: 'الصف الأول المعاملات، الصف التاني حاصل ضرب c في الرقم اللي تحت قبله، والصف التالت المجموع:', table: { head: ['c = ' + S(c0)].concat(sy.row.map(() => '')), rows: [[''].concat(sy.row.map(S)), ['', ''].concat(bot.slice(0, -1).map(x => S(C.clean(x * c0)))), ['↓'].concat(bot.map(S))], dir: 'ltr' } }; })(),
        { t: 'الأرقام الأخيرة هي معاملات الناتج، وآخر رقم هو الباقي:', m: '\\text{الناتج} = ' + C.polyTex(sy.q, v) + ',\\quad \\text{الباقي} = ' + N(sy.rem) }
      ] });
      methods.push({ name: 'نظرية الباقي', steps: [{ t: 'الباقي = قيمة المقسوم لما نعوّض بـ x = ' + S(c0) + ':', m: 'f(' + N(c0) + ') = ' + N(Alg.evalPoly(n, c0)) }] });
    }
    methods.push({ name: 'التحقق', steps: [{ t: 'المقسوم = المقسوم عليه × الناتج + الباقي:', m: '\\left(' + C.polyTex(d, v) + '\\right)\\left(' + C.polyTex(q, v) + '\\right)' + (zero ? '' : ' + ' + C.polyTex(r, v)) + ' = ' + C.polyTex(n, v) + '\\ \\checkmark' }] });
    return { kind: 'polydiv', kindAr: 'قسمة كثيرات حدود (قسمة مطوّلة)', inputTex: '\\frac{' + C.polyTex(n, v) + '}{' + C.polyTex(d, v) + '}', answer: [ansTex], methods,
      tips: ['رتّب الحدود تنازلياً وحط 0 مكان أي قوة ناقصة (زي 0x²) عشان الأعمدة ماتتلخبطش.', 'كل دورة: اقسم الحد الأول على الحد الأول ← اضرب ← اطرح (خلي بالك من الإشارات).', 'لو المقسوم عليه x − c، القسمة التركيبية أسرع بكتير.', 'الباقي = f(c) (نظرية الباقي)، ولو صفر يبقى (x − c) عامل.'],
      similar: ['قسمة مطولة (x^3 - 6x^2 + 11x - 6)/(x - 1)', 'قسمة مطولة (2x^3 + 3x^2 - 5)/(x + 2)', 'قسمة مطولة (x^4 - 1)/(x^2 + 1)', 'قسمة مطولة (6x^2 + 7x - 3)/(2x + 3)'] };
  };

  G.HallalAlg = Alg;
  if (typeof module !== 'undefined') module.exports = Alg;
})(typeof globalThis !== 'undefined' ? globalThis : window);
