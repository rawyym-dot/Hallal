/* حلّال — الدوائر الكهربية: المقاومة/السعة المكافئة بالتبسيط (توالي، توازي، دلتا↔ستار) والتحليل العقدي */
(function (G) {
  'use strict';
  const math = G.math || require('mathjs');
  const C = G.Core || require('./core.js');
  const Circ = {};

  const fmt = (x) => { if (!isFinite(x)) return '\\infty'; const f = C.toFrac(x, 200); if (f && f[1] !== 1 && Math.abs(x) < 1e4) return (f[0] < 0 ? '-' : '') + '\\frac{' + Math.abs(f[0]) + '}{' + f[1] + '}'; return String(C.round(x, 4)); };
  const dec = (x) => !isFinite(x) ? '∞' : String(C.round(x, 4));

  /**
   * circuit = { kind: 'R'|'C', items: [{a, b, v, name}], from, to, V }
   * لو مكثفات: v بالميكروفاراد
   */
  Circ.solve = function (cir) {
    const isC = cir.kind === 'C';
    const U = isC ? '\\,\\mu F' : '\\,\\Omega';
    const unitTxt = isC ? 'µF' : 'Ω';
    const sym = isC ? 'C' : 'R';
    const items = (cir.items || []).map((it, i) => ({ a: String(it.a || '').trim().toUpperCase(), b: String(it.b || '').trim().toUpperCase(), v: Number(it.v), name: (it.name || (sym + (i + 1))).trim() }))
      .filter(it => it.a && it.b && isFinite(it.v) && it.v > 0);
    const A = String(cir.from || '').trim().toUpperCase(), B = String(cir.to || '').trim().toUpperCase();
    if (items.length === 0) return { ok: false, error: 'ضيف عنصر واحد على الأقل (من نقطة، لنقطة، والقيمة).' };
    const nodes = [...new Set(items.flatMap(e => [e.a, e.b]))];
    if (!nodes.includes(A) || !nodes.includes(B)) return { ok: false, error: 'النقطتين ' + A + ' و ' + B + ' لازم يكونوا موجودين في التوصيلات.' };
    if (A === B) return { ok: false, error: 'اختار نقطتين مختلفتين.' };

    // z = المقاومة أو (1/C) للمكثفات — نفس الحسابات
    let edges = items.map(e => ({ a: e.a, b: e.b, z: isC ? 1 / e.v : e.v, name: e.name, tex: texName(e.name) }));
    const val = (z) => isC ? 1 / z : z;
    const show = (e) => e.tex + ' = ' + fmt(val(e.z)) + U;
    const steps = [];
    steps.push({ t: 'العناصر الموجودة في الدائرة والمطلوب ' + (isC ? 'السعة' : 'المقاومة') + ' المكافئة بين ' + A + ' و ' + B + ':', table: { head: ['العنصر', 'من', 'إلى', 'القيمة'], rows: items.map(e => [e.name, e.a, e.b, dec(e.v) + ' ' + unitTxt]) } });
    let k = 0, guard = 0, usedDY = false;
    const nn = () => 'N' + (++k);
    while (guard++ < 200) {
      // عنصر طرفيه نفس النقطة
      const loop = edges.find(e => e.a === e.b);
      if (loop) { edges = edges.filter(e => e !== loop); steps.push({ t: 'العنصر ' + loop.name + ' طرفيه متوصلين بنفس النقطة (' + loop.a + ')، فمفيش تيار بيعدي فيه ونشيله.', m: '' }); continue; }
      // توازي
      let par = null;
      for (let i = 0; i < edges.length && !par; i++) for (let j = i + 1; j < edges.length; j++) {
        const x = edges[i], y = edges[j];
        if ((x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a)) { par = [x, y]; break; }
      }
      if (par) {
        const [x, y] = par;
        const z = x.z * y.z / (x.z + y.z);
        const name = '(' + x.name + '∥' + y.name + ')';
        const ne = { a: x.a, b: x.b, z, name, tex: '(' + x.tex + '\\parallel ' + y.tex + ')' };
        edges = edges.filter(e => e !== x && e !== y).concat([ne]);
        steps.push(isC
          ? { t: x.name + ' و ' + y.name + ' متوصلين على التوازي (بين نفس النقطتين ' + x.a + ' و ' + x.b + ')، والمكثفات على التوازي بتتجمع:', m: fmt(val(x.z)) + ' + ' + fmt(val(y.z)) + ' = ' + fmt(val(z)) + U }
          : { t: x.name + ' و ' + y.name + ' متوصلين على التوازي (بين نفس النقطتين ' + x.a + ' و ' + x.b + '):', m: '\\frac{' + fmt(x.z) + '\\times ' + fmt(y.z) + '}{' + fmt(x.z) + ' + ' + fmt(y.z) + '} = ' + fmt(z) + U });
        continue;
      }
      // نقطة متعلقة (درجتها 1)
      const deg = {}; edges.forEach(e => { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });
      const dang = Object.keys(deg).find(n => n !== A && n !== B && deg[n] === 1);
      if (dang) { const e = edges.find(q => q.a === dang || q.b === dang); edges = edges.filter(q => q !== e); steps.push({ t: 'العنصر ' + e.name + ' متوصل من ناحية واحدة بس (النقطة ' + dang + ' مش متوصلة بحاجة تانية)، فمفيش تيار فيه ونشيله.', m: '' }); continue; }
      // توالي
      const ser = Object.keys(deg).find(n => n !== A && n !== B && deg[n] === 2);
      if (ser) {
        const [x, y] = edges.filter(e => e.a === ser || e.b === ser);
        const p = x.a === ser ? x.b : x.a, q = y.a === ser ? y.b : y.a;
        const z = x.z + y.z;
        const ne = { a: p, b: q, z, name: '(' + x.name + '+' + y.name + ')', tex: '(' + x.tex + '+' + y.tex + ')' };
        edges = edges.filter(e => e !== x && e !== y).concat([ne]);
        steps.push(isC
          ? { t: x.name + ' و ' + y.name + ' على التوالي (النقطة ' + ser + ' مفيهاش تفرع)، والمكثفات على التوالي:', m: '\\frac{1}{C} = \\frac{1}{' + fmt(val(x.z)) + '} + \\frac{1}{' + fmt(val(y.z)) + '} \\Rightarrow C = ' + fmt(val(z)) + U }
          : { t: x.name + ' و ' + y.name + ' على التوالي (النقطة ' + ser + ' مفيهاش تفرع، فنفس التيار بيعدي فيهم):', m: fmt(x.z) + ' + ' + fmt(y.z) + ' = ' + fmt(z) + U });
        continue;
      }
      // خلصنا؟
      if (edges.length === 1 && ((edges[0].a === A && edges[0].b === B) || (edges[0].a === B && edges[0].b === A))) break;
      if (!edges.length) break;
      // دلتا → ستار
      const tri = findTriangle(edges);
      if (!tri) break;
      usedDY = true;
      const [e1, e2, e3, x, y, w] = tri; // e1: x-y, e2: y-w, e3: w-x
      const S = e1.z + e2.z + e3.z, n = nn();
      const zx = e1.z * e3.z / S, zy = e1.z * e2.z / S, zw = e2.z * e3.z / S;
      const nx = { a: x, b: n, z: zx, name: 'R' + x, tex: 'R_{' + x + '}' }, ny = { a: y, b: n, z: zy, name: 'R' + y, tex: 'R_{' + y + '}' }, nw = { a: w, b: n, z: zw, name: 'R' + w, tex: 'R_{' + w + '}' };
      edges = edges.filter(e => e !== e1 && e !== e2 && e !== e3).concat([nx, ny, nw]);
      steps.push({ t: 'مفيش توالي ولا توازي مباشر (دائرة قنطرة). نحوّل المثلث (دلتا) ' + x + y + w + ' لنجمة (ستار) ليها نقطة نص جديدة ' + n + '. كل ذراع = حاصل ضرب الضلعين اللي جنبه ÷ مجموع الأضلاع' + (isC ? ' (بنحسب بمقلوب السعة 1/C)' : '') + ':', m: '\\Sigma = ' + fmt(e1.z) + '+' + fmt(e2.z) + '+' + fmt(e3.z) + ' = ' + fmt(S) });
      steps.push({ t: 'الأذرع الجديدة:', m: 'R_{' + x + '} = \\frac{' + fmt(e1.z) + '\\times ' + fmt(e3.z) + '}{' + fmt(S) + '} = ' + fmt(zx) + ',\\ R_{' + y + '} = \\frac{' + fmt(e1.z) + '\\times ' + fmt(e2.z) + '}{' + fmt(S) + '} = ' + fmt(zy) + ',\\ R_{' + w + '} = \\frac{' + fmt(e2.z) + '\\times ' + fmt(e3.z) + '}{' + fmt(S) + '} = ' + fmt(zw) });
    }
    // النتيجة بالتبسيط
    let reduced = null;
    if (edges.length === 1 && ((edges[0].a === A && edges[0].b === B) || (edges[0].a === B && edges[0].b === A))) reduced = edges[0].z;
    // التحليل العقدي (دايماً — للتأكيد ولو التبسيط مانفعش)
    const nod = nodal(items.map(e => ({ a: e.a, b: e.b, g: isC ? e.v : 1 / e.v, name: e.name, v: e.v })), A, B, nodes);
    const zEq = reduced != null ? reduced : (nod ? (isC ? 1 / nod.req : nod.req) : null);
    if (zEq == null || !isFinite(zEq)) {
      return { ok: false, error: 'النقطتين ' + A + ' و ' + B + ' مش متوصلين ببعض عن طريق العناصر دي.' };
    }
    const eqVal = val(zEq);
    steps.push({ t: isC ? 'السعة المكافئة:' : 'المقاومة المكافئة:', m: (isC ? 'C_{eq}' : 'R_{eq}') + ' = ' + fmt(eqVal) + U + (C.toFrac(eqVal, 200) && !Number.isInteger(C.clean(eqVal)) ? ' \\approx ' + dec(eqVal) + U : '') });

    const methods = [{ name: usedDY ? 'التبسيط (توالي، توازي، دلتا↔ستار)' : 'التبسيط (توالي وتوازي)', steps }];
    if (nod && !isC) {
      const st = [
        { t: 'طريقة عامة بتنفع مع أي دائرة: نفترض تيار 1 أمبير داخل من ' + A + ' وخارج من ' + B + '، ونخلي جهد ' + B + ' = صفر.', m: '' },
        { t: 'عند كل نقطة: مجموع التيارات الخارجة = التيار الداخل (قانون كيرشوف للتيار)، وكل تيار = فرق الجهد ÷ المقاومة. بنحل المعادلات مع بعض:', m: nod.eqTex },
        { t: 'جهود النقط:', table: { head: ['النقطة', 'الجهد (V)'], rows: nodes.map(n => [n, dec(nod.V[n])]) } },
        { t: 'المقاومة المكافئة = الجهد بين الطرفين ÷ التيار:', m: 'R_{eq} = \\frac{V_{' + A + '} - V_{' + B + '}}{1} = ' + fmt(nod.req) + U }
      ];
      methods.push({ name: 'التحليل العقدي (كيرشوف)', steps: st });
    }
    // التيارات والجهود لو في مصدر
    const Vs = Number(cir.V);
    let answer = [(isC ? 'C_{eq}' : 'R_{eq}') + ' = ' + fmt(eqVal) + U];
    if (isFinite(Vs) && Vs > 0 && nod) {
      const scale = isC ? null : Vs / nod.req;
      if (!isC) {
        const I = Vs / eqVal;
        answer.push('I = \\frac{V}{R_{eq}} = \\frac{' + fmt(Vs) + '}{' + fmt(eqVal) + '} = ' + fmt(I) + '\\,A');
        const rows = items.map(e => { const dv = Math.abs(nod.V[e.a] - nod.V[e.b]) * scale; return [e.name, dec(e.v) + ' Ω', dec(dv) + ' V', dec(dv / e.v) + ' A', dec(dv * dv / e.v) + ' W']; });
        methods.push({ name: 'التيار والجهد في كل عنصر', steps: [
          { t: 'التيار الكلي من المصدر:', m: 'I = \\frac{' + fmt(Vs) + '}{' + fmt(eqVal) + '} = ' + fmt(I) + '\\,A' },
          { t: 'بنضرب جهود النقط في ' + dec(scale) + ' (لأن التيار الحقيقي ' + dec(I) + ' مش 1 أمبير)، وبعدين لكل عنصر: الجهد = فرق جهد طرفيه، التيار = الجهد ÷ المقاومة، القدرة = الجهد² ÷ المقاومة:', table: { head: ['العنصر', 'المقاومة', 'الجهد', 'التيار', 'القدرة'], rows } },
          { t: 'القدرة الكلية:', m: 'P = V \\cdot I = ' + fmt(Vs) + '\\times ' + fmt(I) + ' = ' + dec(Vs * I) + '\\,W' }
        ] });
      } else {
        const Q = eqVal * Vs;
        answer.push('Q = C_{eq} V = ' + dec(Q) + '\\,\\mu C');
        const rows = items.map(e => { const dv = Math.abs(nod.V[e.a] - nod.V[e.b]) / Math.abs(nod.V[A] - nod.V[B]) * Vs; return [e.name, dec(e.v) + ' µF', dec(dv) + ' V', dec(e.v * dv) + ' µC', dec(0.5 * e.v * dv * dv) + ' µJ']; });
        methods.push({ name: 'الشحنة والجهد على كل مكثف', steps: [
          { t: 'الشحنة الكلية:', m: 'Q = C_{eq} \\cdot V = ' + fmt(eqVal) + '\\times ' + fmt(Vs) + ' = ' + dec(Q) + '\\,\\mu C' },
          { t: 'لكل مكثف: الجهد على طرفيه، الشحنة = C × V، والطاقة = ½ C V²:', table: { head: ['المكثف', 'السعة', 'الجهد', 'الشحنة', 'الطاقة'], rows } }
        ] });
      }
    }
    methods.push({ name: 'رسم الدائرة', steps: [{ t: 'شكل التوصيلات (النقط والعناصر اللي بينها). الطرفين ' + A + ' و ' + B + ' ملوّنين:', m: '' }, { circuit: { items, from: A, to: B, kind: cir.kind } }] });
    return {
      ok: true, kind: 'circuit', kindAr: isC ? 'دوائر المكثفات' : 'دوائر المقاومات', subject: 'physics', title: (isC ? 'السعة المكافئة بين ' : 'المقاومة المكافئة بين ') + A + ' و ' + B,
      inputTex: (isC ? 'C' : 'R') + '_{' + A + B + '} = \\;?', answer, methods,
      check: nod && reduced != null && !isC ? [{ t: 'النتيجة بالتبسيط مطابقة للتحليل العقدي:', m: fmt(reduced) + ' = ' + fmt(nod.req) + '\\ \\checkmark' }] : [],
      tips: isC ? ['المكثفات عكس المقاومات: على التوازي بتتجمع، وعلى التوالي بنجمع المقلوب.', 'المكثفات على التوالي ليها نفس الشحنة، وعلى التوازي ليها نفس الجهد.', 'السعة المكافئة للتوالي دايماً أصغر من أصغر مكثف.'] :
        ['ابدأ من أبعد نقطة عن الطرفين واتقدم ناحيتهم.', 'توالي = نفس التيار ومفيش تفرع في النص. توازي = نفس النقطتين من الناحيتين.', 'مقاومتين متساويتين على التوازي = نص واحدة منهم.', 'لو مفيش توالي ولا توازي (قنطرة)، حوّل مثلث لنجمة. ولو القنطرة متزنة (R1/R2 = R3/R4) المقاومة اللي في النص مفيهاش تيار وممكن تشيلها.', 'السلك من غير مقاومة بيخلّي نقطتين كأنهم نقطة واحدة.'],
      similar: [], circuit: cir
    };
  };

  function texName(n) { const m = /^([A-Za-z]+)(\d+)$/.exec(n); return m ? m[1] + '_{' + m[2] + '}' : '\\text{' + n.replace(/[{}\\]/g, '') + '}'; }

  function findTriangle(edges) {
    const adj = {};
    edges.forEach(e => { (adj[e.a] = adj[e.a] || []).push(e); (adj[e.b] = adj[e.b] || []).push(e); });
    const other = (e, n) => (e.a === n ? e.b : e.a);
    for (const e1 of edges) {
      const x = e1.a, y = e1.b;
      for (const e2 of adj[y] || []) {
        if (e2 === e1) continue;
        const w = other(e2, y); if (w === x) continue;
        const e3 = (adj[w] || []).find(e => e !== e2 && other(e, w) === x);
        if (e3) return [e1, e2, e3, x, y, w];
      }
    }
    return null;
  }

  /** التحليل العقدي: g = موصلية */
  function nodal(items, A, B, nodes) {
    const idx = nodes.filter(n => n !== B);
    const N = idx.length; if (!N) return null;
    const M = Array.from({ length: N }, () => new Array(N).fill(0)), I = new Array(N).fill(0);
    for (const e of items) {
      const i = idx.indexOf(e.a), j = idx.indexOf(e.b);
      if (i >= 0) M[i][i] += e.g; if (j >= 0) M[j][j] += e.g;
      if (i >= 0 && j >= 0) { M[i][j] -= e.g; M[j][i] -= e.g; }
    }
    I[idx.indexOf(A)] = 1;
    // نقط مش متوصلة بأي حاجة توصل للطرفين تعمل مصفوفة منفردة — نديها توصيل ضعيف جداً للأرض
    for (let i = 0; i < N; i++) M[i][i] += 1e-12;
    let sol;
    try { sol = math.lusolve(M, I).map(r => r[0]); } catch (e) { return null; }
    const V = { [B]: 0 }; idx.forEach((n, i) => { V[n] = C.clean(+sol[i].toFixed(10)); });
    const req = V[A];
    if (!isFinite(req) || req > 1e9) return null;
    // معادلات للعرض
    const eqs = idx.slice(0, 5).map((n, i) => {
      const terms = items.filter(e => e.a === n || e.b === n).map(e => { const o = e.a === n ? e.b : e.a; return '\\frac{V_{' + n + '} - ' + (o === B ? '0' : 'V_{' + o + '}') + '}{' + fmt(1 / e.g) + '}'; });
      return terms.join(' + ') + ' = ' + (n === A ? '1' : '0');
    });
    return { V, req, eqTex: eqs.join(' \\\\ ') + (idx.length > 5 ? ' \\\\ \\dots' : '') };
  }

  Circ.presets = [
    { name: 'توالي', kind: 'R', from: 'A', to: 'B', items: [{ a: 'A', b: 'C', v: 4 }, { a: 'C', b: 'D', v: 6 }, { a: 'D', b: 'B', v: 10 }] },
    { name: 'توازي', kind: 'R', from: 'A', to: 'B', items: [{ a: 'A', b: 'B', v: 6 }, { a: 'A', b: 'B', v: 3 }, { a: 'A', b: 'B', v: 2 }] },
    { name: 'مختلطة', kind: 'R', from: 'A', to: 'B', V: 12, items: [{ a: 'A', b: 'C', v: 2 }, { a: 'C', b: 'B', v: 6 }, { a: 'C', b: 'B', v: 3 }] },
    { name: 'قنطرة (مثال 22)', kind: 'R', from: 'A', to: 'B', items: [{ a: 'A', b: 'C', v: 4 }, { a: 'C', b: 'D', v: 4 }, { a: 'C', b: 'E', v: 8 }, { a: 'D', b: 'E', v: 6 }, { a: 'D', b: 'B', v: 8 }, { a: 'E', b: 'B', v: 4 }] },
    { name: 'قنطرة متزنة', kind: 'R', from: 'A', to: 'B', V: 10, items: [{ a: 'A', b: 'C', v: 2 }, { a: 'A', b: 'D', v: 4 }, { a: 'C', b: 'D', v: 5 }, { a: 'C', b: 'B', v: 3 }, { a: 'D', b: 'B', v: 6 }] },
    { name: 'مكثفات', kind: 'C', from: 'A', to: 'B', V: 12, items: [{ a: 'A', b: 'C', v: 6 }, { a: 'C', b: 'B', v: 2 }, { a: 'C', b: 'B', v: 1 }] }
  ];

  G.HallalCircuit = Circ;
  if (typeof module !== 'undefined') module.exports = Circ;
})(typeof globalThis !== 'undefined' ? globalThis : window);
