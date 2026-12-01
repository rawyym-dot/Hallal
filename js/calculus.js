/* حلّال — التفاضل والتكامل والنهايات بالخطوات */
(function (G) {
  'use strict';
  const math = G.math || require('mathjs');
  const C = G.Core || require('./core.js');
  const T = C.tex, N = C.numTex;

  const Calc = {};
  const has = (node, v) => { let f = false; node.traverse(n => { if (n.isSymbolNode && n.name === v) f = true; }); return f; };
  const P = (s) => C.parse(String(s));
  const str = (n) => (typeof n === 'string' ? n : n.toString({ parenthesis: 'auto', implicit: 'show' }));
  const wrap = (s) => '(' + str(s) + ')';
  const simp = (s) => C.simplify(s);
  const strip = (n) => { while (n && n.isParenthesisNode) n = n.content; return n; };
  Calc.has = has;

  /* ================= المشتقة ================= */
  function D(node, v, steps, depth) {
    node = strip(node);
    const log = (t, res) => { if (depth <= 2 && steps.length < 40) steps.push({ t, m: '\\frac{d}{d' + v + '}\\left[' + T(node) + '\\right] = ' + T(simp(res)) }); return res; };
    if (!has(node, v)) return '0';
    if (node.isSymbolNode) return '1';
    if (node.isOperatorNode) {
      const [a, b] = node.args;
      if (node.fn === 'unaryMinus') return '-' + wrap(D(a, v, steps, depth + 1));
      if (node.fn === 'unaryPlus') return D(a, v, steps, depth);
      if (node.op === '+' || node.op === '-') {
        const r = wrap(D(a, v, steps, depth + 1)) + node.op + wrap(D(b, v, steps, depth + 1));
        return log('مشتقة المجموع أو الفرق = مجموع أو فرق المشتقات (نشتق كل حد لوحده)', r);
      }
      if (node.op === '*') {
        if (!has(a, v)) return log('الثابت المضروب يطلع برّه المشتقة', wrap(str(a)) + '*' + wrap(D(b, v, steps, depth + 1)));
        if (!has(b, v)) return log('الثابت المضروب يطلع برّه المشتقة', wrap(str(b)) + '*' + wrap(D(a, v, steps, depth + 1)));
        const da = D(a, v, steps, depth + 1), db = D(b, v, steps, depth + 1);
        return log('قاعدة حاصل الضرب: (u·v)′ = u′·v + u·v′', wrap(da) + '*' + wrap(str(b)) + '+' + wrap(str(a)) + '*' + wrap(db));
      }
      if (node.op === '/') {
        if (!has(b, v)) return log('القسمة على ثابت: نشتق البسط ونسيب المقام', wrap(D(a, v, steps, depth + 1)) + '/' + wrap(str(b)));
        const da = D(a, v, steps, depth + 1), db = D(b, v, steps, depth + 1);
        return log('قاعدة القسمة: (u/v)′ = (u′·v − u·v′) / v²', '(' + wrap(da) + '*' + wrap(str(b)) + '-' + wrap(str(a)) + '*' + wrap(db) + ')/' + wrap(str(b)) + '^2');
      }
      if (node.op === '^') {
        const baseV = has(a, v), expV = has(b, v);
        if (baseV && !expV) {
          const n = str(b);
          const inner = strip(a).isSymbolNode ? '' : '*' + wrap(D(a, v, steps, depth + 1));
          return log(inner ? 'قاعدة القوة مع قاعدة السلسلة: (uⁿ)′ = n·uⁿ⁻¹·u′' : 'قاعدة القوة: (xⁿ)′ = n·xⁿ⁻¹', wrap(n) + '*' + wrap(str(a)) + '^(' + n + '-1)' + inner);
        }
        if (!baseV && expV) {
          const isE = strip(a).isSymbolNode && strip(a).name === 'e';
          const inner = strip(b).isSymbolNode ? '' : '*' + wrap(D(b, v, steps, depth + 1));
          if (isE) return log(inner ? 'مشتقة الأسية مع السلسلة: (eᵘ)′ = eᵘ·u′' : 'مشتقة eˣ هي نفسها eˣ', 'e^' + wrap(str(b)) + inner);
          return log('مشتقة الدالة الأسية: (aᵘ)′ = aᵘ·ln(a)·u′', wrap(str(a)) + '^' + wrap(str(b)) + '*log(' + str(a) + ')' + (inner || ''));
        }
        const db = D(b, v, steps, depth + 1), da = D(a, v, steps, depth + 1);
        return log('التفاضل اللوغاريتمي: (fᵍ)′ = fᵍ·(g′·ln f + g·f′/f)', wrap(str(node)) + '*(' + wrap(db) + '*log(' + str(a) + ')+' + wrap(str(b)) + '*' + wrap(da) + '/' + wrap(str(a)) + ')');
      }
    }
    if (node.isFunctionNode) {
      const f = node.fn.name, u = node.args[0], us = str(u);
      const chain = strip(u).isSymbolNode ? null : D(u, v, steps, depth + 1);
      const ch = chain ? '*' + wrap(chain) : '';
      const tbl = {
        sin: ['cos(' + us + ')', 'مشتقة sin هي cos'],
        cos: ['-sin(' + us + ')', 'مشتقة cos هي −sin'],
        tan: ['sec(' + us + ')^2', 'مشتقة tan هي sec²'],
        cot: ['-csc(' + us + ')^2', 'مشتقة cot هي −csc²'],
        sec: ['sec(' + us + ')*tan(' + us + ')', 'مشتقة sec هي sec·tan'],
        csc: ['-csc(' + us + ')*cot(' + us + ')', 'مشتقة csc هي −csc·cot'],
        asin: ['1/sqrt(1-' + wrap(us) + '^2)', 'مشتقة sin⁻¹ هي 1/√(1−u²)'],
        acos: ['-1/sqrt(1-' + wrap(us) + '^2)', 'مشتقة cos⁻¹ هي −1/√(1−u²)'],
        atan: ['1/(1+' + wrap(us) + '^2)', 'مشتقة tan⁻¹ هي 1/(1+u²)'],
        exp: ['exp(' + us + ')', 'مشتقة eᵘ هي eᵘ'],
        log10: ['1/(' + us + '*log(10))', 'مشتقة log₁₀ u هي 1/(u·ln10)'],
        sqrt: ['1/(2*sqrt(' + us + '))', 'مشتقة الجذر: (√u)′ = 1/(2√u)'],
        cbrt: ['1/(3*cbrt(' + us + ')^2)', 'مشتقة الجذر التكعيبي'],
        abs: [wrap(us) + '/abs(' + us + ')', 'مشتقة |u| هي u/|u|'],
        sinh: ['cosh(' + us + ')', 'مشتقة sinh هي cosh'],
        cosh: ['sinh(' + us + ')', 'مشتقة cosh هي sinh'],
        tanh: ['1/cosh(' + us + ')^2', 'مشتقة tanh']
      };
      if (f === 'log') {
        if (node.args.length === 2) {
          const b = str(node.args[1]);
          return log('مشتقة لوغاريتم للأساس b: 1/(u·ln b)' + (chain ? ' × مشتقة الداخل' : ''), '1/(' + wrap(us) + '*log(' + b + '))' + ch);
        }
        return log('مشتقة ln u هي 1/u' + (chain ? ' × مشتقة الداخل (قاعدة السلسلة)' : ''), '1/' + wrap(us) + ch);
      }
      if (tbl[f]) return log(tbl[f][1] + (chain ? ' × مشتقة اللي جوّه (قاعدة السلسلة)' : ''), wrap(tbl[f][0]) + ch);
    }
    // احتياطي
    return str(math.derivative(node, v));
  }

  function tryRat(s) { try { const r = C.expand(typeof s === 'string' ? P(s) : s); return r ? C.pretty(r) : null; } catch (e) { return null; } }
  /** نختار أقصر صورة مكافئة */
  function best(cands, ref, v) {
    const fr = C.fn(typeof ref === 'string' ? P(ref) : ref, v);
    let pick = null, len = Infinity;
    for (const c of cands) {
      if (!c) continue;
      const fc = C.fn(c, v);
      let ok = true;
      for (const x of [0.37, 1.7, 2.9, -1.3]) { const a = fr(x), b = fc(x); if (isFinite(a) && !(Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a)))) { ok = false; break; } }
      const sc = str(c); const L = sc.length + 8 * (sc.split('/').length - 1) + 3 * (sc.split('(').length - 1);
      if (ok && L < len) { pick = c; len = L; }
    }
    return pick || simp(ref);
  }
  Calc.best = best;

  Calc.derivative = function (exprStr, v = 'x', order = 1, at = null) {
    let node = P(exprStr);
    const methods = [];
    const steps = [];
    let cur = node;
    for (let k = 1; k <= order; k++) {
      const st = [];
      let r = D(cur, v, st, 0);
      let rs = best([simp(r), C.simplify(math.derivative(cur, v)), tryRat(r)], r, v);
      if (order > 1) steps.push({ t: 'المشتقة رقم ' + k + ':', m: '' });
      st.reverse();
      steps.push(...st.slice(0, 18));
      steps.push({ t: 'بعد التبسيط:', m: (order > 1 ? "f^{(" + k + ")}(" + v + ")" : "f'(" + v + ")") + ' = ' + T(rs) });
      cur = rs;
    }
    methods.push({ name: 'بالقواعد خطوة بخطوة', steps });

    // طريقة تانية: لو كثيرة حدود ممكن نفكها الأول
    const pc = C.polyCoeffs(node, v);
    if (pc && pc.length > 2 && order === 1 && !/^[^()]*$/.test(exprStr.replace(/\^\d/g, ''))) {
      const st2 = [{ t: 'نفك الأقواس الأول عشان يبقى كل حد لوحده:', m: 'f(' + v + ') = ' + C.polyTex(pc, v) }];
      const d = pc.slice(1).map((c, i) => c * (i + 1));
      st2.push({ t: 'نطبّق قاعدة القوة على كل حد: (a·xⁿ)′ = a·n·xⁿ⁻¹', m: "f'(" + v + ') = ' + C.polyTex(d.length ? d : [0], v) });
      methods.push({ name: 'نفك الأقواس الأول', steps: st2 });
    }

    const answer = [(order > 1 ? "f^{(" + order + ")}(" + v + ")" : "f'(" + v + ")") + ' = ' + T(cur)];
    if (at != null) {
      const val = C.evalNum(cur, { [v]: at });
      steps.push({ t: 'نعوّض بـ ' + v + ' = ' + C.numStr(at) + ':', m: "f'(" + C.numStr(at) + ') = ' + N(val) });
      answer.push("f'(" + C.numStr(at) + ') = ' + N(val));
      const f0 = C.evalNum(node, { [v]: at });
      if (isFinite(f0) && isFinite(val) && order === 1) {
        const tl = C.numStr(val) + '*(' + v + '-' + C.numStr(at) + ')+' + C.numStr(f0);
        steps.push({ t: 'معادلة المماس عند النقطة دي: y = f′(a)(x − a) + f(a)', m: 'y = ' + T(simp(tl)) });
      }
    }
    return {
      ok: true, kind: 'derivative', kindAr: order > 1 ? 'مشتقة من رتبة ' + order : 'تفاضل (مشتقة)', subject: 'math',
      inputTex: (order > 1 ? '\\frac{d^{' + order + '}}{d' + v + '^{' + order + '}}' : '\\frac{d}{d' + v + '}') + '\\left[' + T(node) + '\\right]',
      answer, methods,
      tips: [
        'اعرف شكل الدالة الأول: مجموع؟ حاصل ضرب؟ قسمة؟ دالة جوّه دالة؟ ده اللي بيحدد القاعدة.',
        'قاعدة السلسلة: اشتق الدالة الخارجية وسيب اللي جوّه زي ما هو، وبعدين اضرب في مشتقة اللي جوّه.',
        'لو في قسمة والمقام ثابت، ما تستخدمش قاعدة القسمة. اقسم كل حد على الثابت وخلاص.',
        'الجذر قوة ½: √x = x^(1/2)، و 1/xⁿ = x⁻ⁿ. ده بيسهّل قاعدة القوة.'
      ],
      similar: [],
      graph: { exprs: [str(node), str(cur)], labels: ['f(x)', "f'(x)"] }
    };
  };

  /* ================= التكامل ================= */
  function linear(node, v) { const c = C.polyCoeffs(node, v); return c && c.length === 2 && c[1] !== 0 ? [c[1], c[0]] : (c && c.length === 1 ? null : null); }

  /** يرجّع نص المعكوس أو null، ويسجّل خطوات */
  function I(node, v, steps, depth) {
    if (depth > 6) return null;
    node = strip(node);
    const say = (t, res) => { if (steps.length < 40) steps.push({ t, m: '\\int ' + T(node) + '\\,d' + v + ' = ' + T(simp(res)) }); return res; };
    if (!has(node, v)) return say('تكامل الثابت = الثابت × ' + v, wrap(str(node)) + '*' + v);
    if (node.isSymbolNode) return say('قاعدة القوة: ∫x dx = x²/2', v + '^2/2');

    // كثيرة حدود؟ حد بحد (إلا لو (ax+b)ⁿ — دي ليها قاعدة أسرع)
    const linPow = node.isOperatorNode && node.op === '^' && !strip(node.args[0]).isSymbolNode && linear(node.args[0], v) && !has(node.args[1], v);
    const pc = linPow ? null : C.polyCoeffs(node, v);
    if (pc && pc.length > 1) {
      const terms = pc.map((c, i) => c ? C.numStr(c) + '*' + v + '^' + (i + 1) + '/' + (i + 1) : null).filter(Boolean);
      const isExpanded = str(node).replace(/\s/g, '') === C.polyStr(pc, v).replace(/\s/g, '');
      if (!isExpanded && steps.length < 40) steps.push({ t: 'نفك الأقواس ونكتبها حدود منفصلة:', m: T(node) + ' = ' + C.polyTex(pc, v) });
      return say('قاعدة القوة لكل حد: ∫xⁿ dx = xⁿ⁺¹/(n+1)', terms.join('+'));
    }

    if (node.isOperatorNode) {
      const [a, b] = node.args;
      if (node.fn === 'unaryMinus') { const r = I(a, v, steps, depth + 1); return r == null ? null : '-' + wrap(r); }
      if (node.op === '+' || node.op === '-') {
        if (steps.length < 40) steps.push({ t: 'التكامل بيتوزّع على الجمع والطرح، فنكامل كل حد لوحده:', m: '\\int ' + T(a) + '\\,d' + v + (node.op === '+' ? ' + ' : ' - ') + '\\int ' + T(b) + '\\,d' + v });
        const ra = I(a, v, steps, depth + 1), rb = I(b, v, steps, depth + 1);
        return ra == null || rb == null ? null : wrap(ra) + node.op + wrap(rb);
      }
      if (node.op === '*') {
        if (!has(a, v)) { if (steps.length < 40) steps.push({ t: 'نطلّع الثابت برّه التكامل:', m: T(a) + '\\int ' + T(b) + '\\,d' + v }); const r = I(b, v, steps, depth + 1); return r == null ? null : wrap(str(a)) + '*' + wrap(r); }
        if (!has(b, v)) { if (steps.length < 40) steps.push({ t: 'نطلّع الثابت برّه التكامل:', m: T(b) + '\\int ' + T(a) + '\\,d' + v }); const r = I(a, v, steps, depth + 1); return r == null ? null : wrap(str(b)) + '*' + wrap(r); }
        const us = usub(node, a, b, v, steps, depth); if (us) return us;
        const bp = byParts(a, b, v, steps, depth); if (bp) return bp;
      }
      if (node.op === '/') {
        if (!has(b, v)) { const r = I(a, v, steps, depth + 1); return r == null ? null : wrap(r) + '/' + wrap(str(b)); }
        // u′/u
        const db = simp(D(b, v, [], 9));
        const ratio = simp(wrap(str(a)) + '/' + wrap(str(db)));
        if (!has(ratio, v)) return say('البسط = ثابت × مشتقة المقام، يبقى التكامل = ln|المقام|: ∫u′/u dx = ln|u|', wrap(str(ratio)) + '*log(abs(' + str(b) + '))');
        const lb = linear(b, v);
        if (lb && !has(a, v)) return say('∫ k/(ax+b) dx = (k/a)·ln|ax+b|', wrap(str(a)) + '/' + lb[0] + '*log(abs(' + str(b) + '))');
        // 1/(a²+x²)
        const bc = C.polyCoeffs(b, v);
        if (!has(a, v) && bc && bc.length === 3 && bc[1] === 0 && bc[0] > 0 && bc[2] > 0) {
          const k = Math.sqrt(bc[0] / bc[2]);
          return say('الصورة ∫ dx/(a² + x²) = (1/a)·tan⁻¹(x/a)', wrap(str(a)) + '/(' + C.numStr(bc[2]) + '*' + C.numStr(k) + ')*atan(' + v + '/' + C.numStr(k) + ')');
        }
        // قسمة كثيرات حدود: البسط درجته ≥ المقام
        const na = C.polyCoeffs(a, v), nb2 = C.polyCoeffs(b, v);
        if (na && nb2 && na.length >= nb2.length && nb2.length >= 2 && G.HallalAlg) {
          const dv = G.HallalAlg.polyDiv(na, nb2);
          const qs = C.polyStr(dv.q, v), rz = dv.r.every(x => Math.abs(x) < 1e-12);
          if (steps.length < 40) steps.push({ t: 'درجة البسط ≥ درجة المقام، فنقسم (قسمة مطوّلة) الأول:', m: T(node) + ' = ' + T(P(qs)) + (rz ? '' : ' + ' + T(P('(' + C.polyStr(dv.r, v) + ')/(' + str(b) + ')'))) });
          const r1 = I(P(qs), v, steps, depth + 1);
          if (rz) return r1;
          const r2 = I(P('(' + C.polyStr(dv.r, v) + ')/(' + str(b) + ')'), v, steps, depth + 1);
          if (r1 != null && r2 != null) return wrap(r1) + '+' + wrap(r2);
        }
        const pf = partial(a, b, v, steps); if (pf) return pf;
        // b = cos^2 → sec^2
        const sb = strip(b);
        if (!has(a, v) && sb.isOperatorNode && sb.op === '^' && C.evalNum(sb.args[1]) === 2 && strip(sb.args[0]).isFunctionNode && strip(sb.args[0]).fn.name === 'cos') {
          const inner = strip(sb.args[0]).args[0], li = linear(inner, v);
          if (li) return say('1/cos² = sec²، وتكامل sec² هو tan', wrap(str(a)) + '/' + li[0] + '*tan(' + str(inner) + ')');
        }
        // sqrt مقام: 1/sqrt(1-x^2)
        if (!has(a, v) && sb.isFunctionNode && sb.fn.name === 'sqrt') {
          const ic = C.polyCoeffs(sb.args[0], v);
          if (ic && ic.length === 3 && ic[1] === 0 && ic[0] > 0 && ic[2] < 0) {
            const k = Math.sqrt(ic[0] / -ic[2]);
            return say('الصورة ∫ dx/√(a² − x²) = sin⁻¹(x/a)', wrap(str(a)) + '/sqrt(' + C.numStr(-ic[2]) + ')*asin(' + v + '/' + C.numStr(k) + ')');
          }
          const li = linear(sb.args[0], v);
          if (li) return say('∫ 1/√(ax+b) dx = 2√(ax+b)/a', wrap(str(a)) + '*2*sqrt(' + str(sb.args[0]) + ')/' + li[0]);
        }
        // نحوّلها لضرب ونجرب
        const asPow = P(wrap(str(a)) + '*' + wrap(str(b)) + '^(-1)');
        const tryPow = I(asPow, v, [], depth + 2);
        if (tryPow) return say('نكتب القسمة كضرب في قوة سالبة ونكامل', tryPow);
      }
      if (node.op === '^') {
        const baseV = has(a, v), expV = has(b, v);
        if (baseV && !expV) {
          const n = C.evalNum(b);
          const la = linear(a, v);
          if (la) {
            if (Math.abs(n + 1) < 1e-12) return say('القوة −1: ∫ 1/(ax+b) dx = (1/a)·ln|ax+b|', 'log(abs(' + str(a) + '))/' + la[0]);
            const sa = strip(a).isSymbolNode;
            return say(sa ? 'قاعدة القوة: ∫xⁿ dx = xⁿ⁺¹/(n+1)' : 'قاعدة القوة مع الداخل الخطي: ∫(ax+b)ⁿ dx = (ax+b)ⁿ⁺¹ / (a·(n+1))',
              wrap(str(a)) + '^(' + str(b) + '+1)/(' + (sa ? '' : la[0] + '*') + '(' + str(b) + '+1))');
          }
          if (Number.isInteger(n) && n > 1 && n <= 6) {
            const pc2 = C.polyCoeffs(node, v);
            if (pc2) return I(P(C.polyStr(pc2, v)), v, steps, depth + 1);
          }
          // sin^2, cos^2
          const sa = strip(a);
          if (n === 2 && sa.isFunctionNode && (sa.fn.name === 'sin' || sa.fn.name === 'cos')) {
            const inner = sa.args[0], li = linear(inner, v);
            if (li) {
              const sign = sa.fn.name === 'sin' ? '-' : '+';
              if (steps.length < 40) steps.push({ t: 'نستخدم متطابقة تخفيض القوة:', m: sa.fn.name === 'sin' ? '\\sin^2u = \\frac{1-\\cos 2u}{2}' : '\\cos^2u = \\frac{1+\\cos 2u}{2}' });
              return say('نكامل حد حد', v + '/2' + sign + 'sin(2*' + wrap(str(inner)) + ')/(4*' + li[0] + ')');
            }
          }
          if (n === 2 && sa.isFunctionNode && sa.fn.name === 'sec') { const li = linear(sa.args[0], v); if (li) return say('تكامل sec² هو tan', 'tan(' + str(sa.args[0]) + ')/' + li[0]); }
        }
        if (!baseV && expV) {
          const lb = linear(b, v);
          const isE = strip(a).isSymbolNode && strip(a).name === 'e';
          if (lb) {
            if (isE) return say('∫ e^(ax+b) dx = e^(ax+b)/a', 'e^' + wrap(str(b)) + '/' + lb[0]);
            return say('∫ k^(ax+b) dx = k^(ax+b) / (a·ln k)', wrap(str(a)) + '^' + wrap(str(b)) + '/(' + lb[0] + '*log(' + str(a) + '))');
          }
        }
      }
    }
    if (node.isFunctionNode) {
      const f = node.fn.name, u = node.args[0], li = linear(u, v);
      if (li) {
        const a = li[0], us = str(u), k = a === 1 ? '' : '/' + C.numStr(a);
        const tbl = {
          sin: ['-cos(' + us + ')' + k, '∫ sin(ax+b) dx = −cos(ax+b)/a'],
          cos: ['sin(' + us + ')' + k, '∫ cos(ax+b) dx = sin(ax+b)/a'],
          tan: ['-log(abs(cos(' + us + ')))' + k, '∫ tan u du = −ln|cos u|'],
          cot: ['log(abs(sin(' + us + ')))' + k, '∫ cot u du = ln|sin u|'],
          sec: ['log(abs(sec(' + us + ')+tan(' + us + ')))' + k, '∫ sec u du = ln|sec u + tan u|'],
          exp: ['exp(' + us + ')' + k, '∫ e^(ax+b) dx = e^(ax+b)/a'],
          sqrt: ['2/3*(' + us + ')^(3/2)' + k, 'الجذر = قوة ½، ونستخدم قاعدة القوة'],
          sinh: ['cosh(' + us + ')' + k, '∫ sinh = cosh'],
          cosh: ['sinh(' + us + ')' + k, '∫ cosh = sinh']
        };
        if (tbl[f]) return say(tbl[f][1], tbl[f][0]);
        if (f === 'log' && node.args.length === 1) {
          if (steps.length < 40) steps.push({ t: 'ln x مالهاش قاعدة مباشرة، فنكاملها بالتجزئ: u = ln x، dv = dx', m: '\\int \\ln u\\,du = u\\ln u - \\int u\\cdot\\frac{1}{u}du' });
          return say('النتيجة:', '(' + us + '*log(' + us + ')-' + wrap(us) + ')' + k);
        }
        if (f === 'log10') return say('log₁₀ x = ln x / ln 10، ونكامل بالتجزئ', '(' + us + '*log(' + us + ')-' + wrap(us) + ')/log(10)' + k);
      }
      // دالة لداخل غير خطي → جرّب تعويض لو مضروبة في 1 (مش هنا)
    }
    return null;
  }

  /** التكامل بالتعويض: f(g(x))·g′(x) */
  function usub(node, a, b, v, steps, depth) {
    for (const [outer, other] of [[a, b], [b, a]]) {
      const o = strip(outer);
      let inner = null;
      if (o.isFunctionNode) inner = o.args[0];
      else if (o.isOperatorNode && o.op === '^') inner = has(o.args[0], v) && !has(o.args[1], v) ? o.args[0] : (has(o.args[1], v) && !has(o.args[0], v) ? o.args[1] : null);
      if (!inner || linear(inner, v) || strip(inner).isSymbolNode) continue;
      const dg = simp(D(inner, v, [], 9));
      const k = simp(wrap(str(other)) + '/' + wrap(str(dg)));
      if (has(k, v)) continue;
      // نكامل outer بدلالة u
      const uNode = o.transform(n => (n.equals && n.equals(inner) ? new math.SymbolNode('u') : n));
      const st = [];
      const Fu = I(uNode, 'u', st, depth + 1);
      if (!Fu) continue;
      if (steps.length < 40) {
        steps.push({ t: 'نلاحظ إن جزء من المسألة هو مشتقة اللي جوّه، فنعوّض:', m: 'u = ' + T(inner) + ' \\Rightarrow du = ' + T(dg) + '\\,d' + v });
        steps.push({ t: 'التكامل يبقى بدلالة u:', m: T(k) + '\\int ' + T(uNode) + '\\,du = ' + T(k) + '\\cdot ' + T(simp(Fu)) });
        steps.push({ t: 'نرجّع u لأصلها:', m: 'u = ' + T(inner) });
      }
      return wrap(str(k)) + '*' + wrap(str(P(Fu).transform(n => (n.isSymbolNode && n.name === 'u' ? P(wrap(str(inner))) : n))));
    }
    return null;
  }

  /** التكامل بالتجزئ: ∫u dv = uv − ∫v du */
  function byParts(a, b, v, steps, depth) {
    const pa = C.polyCoeffs(a, v), pb = C.polyCoeffs(b, v);
    let poly = null, other = null;
    if (pa && !pb) { poly = a; other = b; } else if (pb && !pa) { poly = b; other = a; }
    if (!poly) return null;
    const o = strip(other);
    const isLog = o.isFunctionNode && (o.fn.name === 'log' || o.fn.name === 'log10');
    let u, dv;
    if (isLog) { u = other; dv = poly; } else { u = poly; dv = other; }
    const vInt = I(dv, v, [], depth + 1);
    if (!vInt) return null;
    const du = simp(D(u, v, [], 9));
    if (steps.length < 40) {
      steps.push({ t: 'التكامل بالتجزئ (LIATE: لوغاريتم، عكسية، جبرية، مثلثية، أسية): نختار', m: 'u = ' + T(u) + ',\\quad dv = ' + T(dv) + '\\,d' + v });
      steps.push({ t: 'نشتق u ونكامل dv:', m: 'du = ' + T(du) + '\\,d' + v + ',\\quad v = ' + T(simp(vInt)) });
      steps.push({ t: 'نطبّق القانون:', m: '\\int u\\,dv = uv - \\int v\\,du' });
    }
    const rest = simp(wrap(str(simp(vInt))) + '*' + wrap(str(du)));
    const st = [];
    const Ir = I(rest, v, st, depth + 1);
    if (Ir == null) return null;
    if (steps.length < 40) steps.push({ t: 'التكامل الباقي:', m: '\\int ' + T(rest) + '\\,d' + v + ' = ' + T(simp(Ir)) });
    return wrap(str(u)) + '*' + wrap(str(simp(vInt))) + '-' + wrap(Ir);
  }

  /** كسور جزئية لمقام بجذور حقيقية مختلفة */
  function partial(a, b, v, steps) {
    const na = C.polyCoeffs(a, v), nb = C.polyCoeffs(b, v);
    if (!na || !nb || nb.length < 3) return null;
    const Alg = G.HallalAlg;
    if (!Alg) return null;
    let num = na.slice(), q = [];
    if (num.length >= nb.length) {
      const dv = Alg.polyDiv(num, nb); q = dv.q; num = dv.r;
    }
    const roots = Alg.rationalRoots(nb);
    if (roots.length !== nb.length - 1 || new Set(roots.map(r => C.round(r, 9))).size !== roots.length) return null;
    const lead = nb[nb.length - 1];
    const dB = nb.slice(1).map((c, i) => c * (i + 1));
    const ev = (c, x) => c.reduce((s, ci, i) => s + ci * Math.pow(x, i), 0);
    const coefs = roots.map(r => C.clean(ev(num, r) / ev(dB, r)));
    const parts = roots.map((r, i) => C.numStr(coefs[i]) + '/(' + v + (r < 0 ? '+' + C.numStr(-r) : '-' + C.numStr(r)) + ')');
    if (steps.length < 40) {
      if (q.length) steps.push({ t: 'درجة البسط ≥ درجة المقام، فنقسم الأول (قسمة مطوّلة):', m: 'خارج = ' + C.polyTex(q, v) });
      steps.push({ t: 'نحلّل المقام لعوامل:', m: T(b) + ' = ' + (lead !== 1 ? C.numStr(lead) : '') + roots.map(r => '(' + v + (r < 0 ? '+' + N(-r) : '-' + N(r)) + ')').join('') });
      steps.push({ t: 'نفك لكسور جزئية (نعوّض بجذر كل عامل لإيجاد بسطه):', m: parts.map(p => T(p)).join(' + ') });
    }
    const ints = roots.map((r, i) => C.numStr(coefs[i]) + '*log(abs(' + v + '-(' + C.numStr(r) + ')))');
    const qi = q.length ? q.map((c, i) => c ? C.numStr(c) + '*' + v + '^' + (i + 1) + '/' + (i + 1) : null).filter(Boolean) : [];
    return [...qi, ...ints].join('+');
  }

  function verify(F, f, v) {
    const ff = C.fn(f, v), FF = C.fn(F, v);
    let ok = 0, tried = 0;
    for (const x of [0.37, 1.3, 2.1, -0.6, 3.7, 0.81]) {
      const y = ff(x); if (!isFinite(y)) continue;
      const h = 1e-5, d = (FF(x + h) - FF(x - h)) / (2 * h);
      if (!isFinite(d)) continue;
      tried++;
      if (Math.abs(d - y) < 1e-4 * Math.max(1, Math.abs(y))) ok++;
    }
    return tried > 0 && ok === tried;
  }

  function simpson(f, a, b, n = 2000) {
    if (n % 2) n++;
    const h = (b - a) / n; let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
    return s * h / 3;
  }

  Calc.integral = function (exprStr, v = 'x', lo = null, hi = null) {
    const node = P(exprStr);
    const steps = [];
    let F = null;
    try { F = I(node, v, steps, 0); } catch (e) { if (G.DEBUG) console.log("ERR", e); F = null; }

    let Fs = null;
    if (F) { Fs = best([simp(F), C.pretty(P(F))], F, v); if (!verify(Fs, node, v)) { F = null; } }
    const definite = lo != null && hi != null;
    const methods = [];
    const answer = [];
    const inTex = '\\int' + (definite ? '_{' + N(lo) + '}^{' + N(hi) + '}' : '') + ' ' + T(node) + '\\,d' + v;
    if (F) {
      steps.push({ t: 'نجمع النتيجة ونبسّطها' + (definite ? '' : ' ونزوّد ثابت التكامل C:'), m: 'F(' + v + ') = ' + T(Fs) + (definite ? '' : ' + C') });
      if (!definite) answer.push(inTex + ' = ' + T(Fs) + ' + C');
      else {
        const Fa = C.evalNum(Fs, { [v]: lo }), Fb = C.evalNum(Fs, { [v]: hi });
        steps.push({ t: 'التكامل المحدد = F(الحد الأعلى) − F(الحد الأدنى):', m: 'F(' + N(hi) + ') - F(' + N(lo) + ') = ' + N(Fb) + ' - ' + (Fa < 0 ? '(' + N(Fa) + ')' : N(Fa)) + ' = ' + N(Fb - Fa) });
        answer.push(inTex + ' = ' + N(Fb - Fa) + (C.toFrac(Fb - Fa) || Number.isInteger(C.clean(Fb - Fa)) ? '' : ''));
        const ap = Fb - Fa;
        if (!Number.isInteger(C.clean(ap))) answer.push('\\approx ' + C.approx(ap));
      }
      steps.push({ t: 'التأكد: لو اشتقينا الناتج نرجع للدالة الأصلية ✓', m: '\\frac{d}{d' + v + '}\\left[' + T(Fs) + '\\right] = ' + T(node) });
      methods.push({ name: 'بالقواعد خطوة بخطوة', steps });
    }
    if (definite) {
      const f = C.fn(node, v);
      const val = simpson(f, lo, hi);
      const st = [
        { t: 'نقسم الفترة من ' + C.numStr(lo) + ' إلى ' + C.numStr(hi) + ' لـ 2000 جزء صغير ونستخدم قاعدة سمبسون:', m: '\\int_a^b f\\,dx \\approx \\frac{h}{3}\\left[f_0 + 4f_1 + 2f_2 + \\dots + f_n\\right]' },
        { t: 'الناتج العددي:', m: '\\approx ' + C.approx(val) }
      ];
      methods.push({ name: 'حل عددي (سمبسون)', steps: st });
      if (!F) answer.push(inTex + ' \\approx ' + C.approx(val));
      // المساحة
      let area = simpson(x => Math.abs(f(x)), lo, hi);
      if (Math.abs(area - Math.abs(val)) > 1e-6) methods.push({ name: 'المساحة الفعلية', steps: [{ t: 'جزء من المنحنى تحت محور x، فالتكامل بيطرح الجزء ده. المساحة الكلية (القيمة المطلقة):', m: 'A = \\int |f(' + v + ')|\\,d' + v + ' \\approx ' + C.approx(area) }] });
    }
    if (!F && !definite) {
      return { ok: false, kind: 'integral', error: 'التكامل ده محتاج طرق متقدمة مش موجودة بالخطوات لسه. جرّب تحط حدود للتكامل (محدد) عشان أحسبه عددياً، أو تأكد من كتابة المسألة.' };
    }
    return {
      ok: true, kind: 'integral', kindAr: definite ? 'تكامل محدد' : 'تكامل غير محدد', subject: 'math',
      inputTex: inTex, answer, methods,
      tips: [
        'جرّب الأول: هل الدالة مجموع حدود بسيطة؟ نكامل كل حد بقاعدة القوة.',
        'لو لقيت دالة ومشتقة اللي جوّاها مضروبين في بعض، استخدم التعويض u.',
        'حاصل ضرب نوعين مختلفين (x مع eˣ أو sin) → التجزئ. اختار u بترتيب LIATE.',
        'ما تنساش + C في التكامل غير المحدد، ودايماً اتأكد بإنك تشتق الناتج.',
        'كسر بسطه مشتقة مقامه؟ الناتج ln|المقام| على طول.'
      ],
      similar: [],
      graph: { exprs: [str(node)], labels: ['f(x)'], shade: definite ? [lo, hi] : null }
    };
  };

  /* ================= النهايات ================= */
  Calc.limit = function (exprStr, v, aStr) {
    const node = P(exprStr);
    const f = C.fn(node, v);
    const a = aStr === 'Infinity' || aStr === '+Infinity' || aStr === 'oo' ? Infinity : (aStr === '-Infinity' ? -Infinity : C.evalNum(aStr));
    const methods = [];
    let result = null, resultTex = null;
    const aTex = N(a);
    const inTex = '\\lim_{' + v + ' \\to ' + aTex + '} ' + T(node);
    const sn = strip(node);
    const isFrac = sn.isOperatorNode && sn.op === '/';

    const numericSide = (dir) => {
      const vals = [];
      if (!isFinite(a)) { for (const x of [10, 100, 1000, 1e4, 1e5].map(t => a > 0 ? t : -t)) vals.push([x, f(x)]); }
      else for (const h of [0.1, 0.01, 0.001, 0.0001]) vals.push([a + dir * h, f(a + dir * h)]);
      return vals;
    };
    const guess = (vals) => { const y = vals[vals.length - 1][1], y2 = vals[vals.length - 2][1]; if (!isFinite(y)) return y; if (Math.abs(y) > 1e6 && Math.abs(y) > Math.abs(y2) * 5) return y > 0 ? Infinity : -Infinity; return C.clean(Math.round(y * 1e6) / 1e6); };

    if (isFinite(a)) {
      const direct = f(a);
      if (isFinite(direct)) {
        result = direct;
        methods.push({ name: 'التعويض المباشر', steps: [
          { t: 'الدالة متصلة عند النقطة دي، فنعوّض مباشرة بـ ' + v + ' = ' + C.numStr(a) + ':', m: T(node.transform(n => n.isSymbolNode && n.name === v ? P('(' + C.numStr(a) + ')') : n)) + ' = ' + N(direct) }
        ] });
      } else if (isFrac) {
        const num = sn.args[0], den = sn.args[1];
        const fn = C.fn(num, v), fd = C.fn(den, v);
        const n0 = fn(a), d0 = fd(a);
        if (Math.abs(n0) < 1e-10 && Math.abs(d0) < 1e-10) {
          // تحليل
          const pn = C.polyCoeffs(num, v), pd = C.polyCoeffs(den, v), Alg = G.HallalAlg;
          if (pn && pd && Alg) {
            let qn = pn, qd = pd, cnt = 0;
            const st = [{ t: 'بالتعويض المباشر بيطلع 0/0 (كمية غير معيّنة)، يبقى لازم نبسّط الأول.', m: '\\frac{0}{0}' }];
            while (cnt < 4 && Math.abs(Alg.evalPoly(qn, a)) < 1e-9 && Math.abs(Alg.evalPoly(qd, a)) < 1e-9) {
              qn = Alg.synth(qn, a).q; qd = Alg.synth(qd, a).q; cnt++;
            }
            const fx = '(' + v + (a < 0 ? '+' + C.numStr(-a) : '-' + C.numStr(a)) + ')';
            st.push({ t: 'نحلل البسط والمقام ونطلّع العامل المشترك ' + fx + ':', m: '\\frac{' + T(P(fx)) + (cnt > 1 ? '^{' + cnt + '}' : '') + '\\left(' + C.polyTex(qn, v) + '\\right)}{' + T(P(fx)) + (cnt > 1 ? '^{' + cnt + '}' : '') + '\\left(' + C.polyTex(qd, v) + '\\right)}' });
            st.push({ t: 'نختصر العامل المشترك:', m: '\\frac{' + C.polyTex(qn, v) + '}{' + C.polyTex(qd, v) + '}' });
            const vn = Alg.evalPoly(qn, a), vd = Alg.evalPoly(qd, a);
            if (Math.abs(vd) > 1e-12) { result = vn / vd; st.push({ t: 'نعوّض دلوقتي بـ ' + v + ' = ' + C.numStr(a) + ':', m: '\\frac{' + N(vn) + '}{' + N(vd) + '} = ' + N(result) }); methods.push({ name: 'التحليل والاختصار', steps: st }); }
          }
          // لوبيتال
          const st2 = [{ t: 'الصورة 0/0، فنطبّق قاعدة لوبيتال: نشتق البسط لوحده والمقام لوحده.', m: '\\lim \\frac{f}{g} = \\lim \\frac{f\'}{g\'}' }];
          let cn = num, cd = den, k = 0, lr = null;
          while (k < 4) {
            cn = simp(D(cn, v, [], 9)); cd = simp(D(cd, v, [], 9)); k++;
            const vn = C.evalNum(cn, { [v]: a }), vd = C.evalNum(cd, { [v]: a });
            st2.push({ t: 'بعد الاشتقاق' + (k > 1 ? ' (مرة ' + k + ')' : '') + ':', m: '\\frac{' + T(cn) + '}{' + T(cd) + '}' });
            if (Math.abs(vd) > 1e-10 && isFinite(vn)) { lr = vn / vd; st2.push({ t: 'نعوّض:', m: '\\frac{' + N(vn) + '}{' + N(vd) + '} = ' + N(lr) }); break; }
            if (!(Math.abs(vn) < 1e-10 && Math.abs(vd) < 1e-10)) break;
            st2.push({ t: 'لسه 0/0، نشتق تاني.', m: '' });
          }
          if (lr != null) { if (result == null) result = lr; methods.push({ name: 'قاعدة لوبيتال', steps: st2 }); }
        } else if (Math.abs(d0) < 1e-10) {
          const L = guess(numericSide(-1)), R = guess(numericSide(1));
          if (L === R) result = L;
          methods.push({ name: 'تحليل الإشارة', steps: [
            { t: 'البسط مش صفر (' + N(n0) + ') والمقام صفر، يعني الدالة بتكبر جداً قرب النقطة.', m: '\\frac{' + N(n0) + '}{0}' },
            { t: 'من الشمال الدالة بتروح لـ ' + (L > 0 ? '+∞' : '−∞') + ' ومن اليمين لـ ' + (R > 0 ? '+∞' : '−∞') + '.', m: '\\lim_{' + v + '\\to ' + aTex + '^-} = ' + N(L) + ',\\quad \\lim_{' + v + '\\to ' + aTex + '^+} = ' + N(R) }
          ] });
          if (L !== R) resultTex = '\\text{النهاية غير موجودة (من الجهتين مختلفة)}';
        }
      }
    } else {
      // x → ∞
      if (isFrac) {
        const pn = C.polyCoeffs(sn.args[0], v), pd = C.polyCoeffs(sn.args[1], v);
        if (pn && pd) {
          const dn = pn.length - 1, dd = pd.length - 1;
          const st = [{ t: 'نقسم البسط والمقام على أعلى قوة في المقام (' + v + '^' + dd + ')، وأي حد زي k/xⁿ بيروح لصفر.', m: '' }];
          if (dn < dd) { result = 0; st.push({ t: 'درجة البسط (' + dn + ') أقل من درجة المقام (' + dd + ')، يبقى النهاية = 0', m: '= 0' }); }
          else if (dn === dd) { result = pn[dn] / pd[dd]; st.push({ t: 'الدرجتين متساويين (' + dn + ')، يبقى النهاية = معامل أعلى قوة في البسط ÷ معامله في المقام', m: '\\frac{' + N(pn[dn]) + '}{' + N(pd[dd]) + '} = ' + N(result) }); }
          else { const s = Math.sign(pn[dn] / pd[dd]) * (a > 0 ? 1 : Math.pow(-1, dn - dd)); result = s > 0 ? Infinity : -Infinity; st.push({ t: 'درجة البسط أكبر، يبقى الدالة بتكبر بلا حدود', m: '= ' + N(result) }); }
          methods.push({ name: 'القسمة على أعلى قوة', steps: st });
        }
      }
      const pc = C.polyCoeffs(node, v);
      if (pc && result == null) {
        const n = pc.length - 1, lead = pc[n];
        result = n === 0 ? lead : (Math.sign(lead) * (a > 0 ? 1 : Math.pow(-1, n)) > 0 ? Infinity : -Infinity);
        methods.push({ name: 'الحد الأعلى درجة', steps: [{ t: 'في كثيرة الحدود، لما ' + v + ' تكبر جداً الحد الأعلى درجة هو اللي بيتحكم:', m: C.polyTex([...Array(n).fill(0), lead], v) + ' \\to ' + N(result) }] });
      }
    }
    // جدول عددي دايماً
    const L = numericSide(isFinite(a) ? -1 : 1), R = isFinite(a) ? numericSide(1) : null;
    const tbl = [];
    tbl.push({ t: isFinite(a) ? 'نجرّب قيم قريبة جداً من ' + C.numStr(a) + ' من الناحيتين:' : 'نجرّب قيم كبيرة جداً:', m: '' });
    tbl.push({ table: { head: [v, 'f(' + v + ')'], rows: L.map(([x, y]) => [C.numStr(C.round(x, 6)), isFinite(y) ? C.approx(y) : '∞']) } });
    if (R) tbl.push({ table: { head: [v, 'f(' + v + ')'], rows: R.map(([x, y]) => [C.numStr(C.round(x, 6)), isFinite(y) ? C.approx(y) : '∞']) } });
    const g = guess(L), g2 = R ? guess(R) : g;
    tbl.push({ t: g === g2 ? 'القيم بتقرب من ' + (isFinite(g) ? C.approx(g) : (g > 0 ? '+∞' : '−∞')) : 'القيم من الشمال غير اليمين → النهاية مش موجودة', m: '' });
    methods.push({ name: 'جدول قيم (عددي)', steps: tbl });
    if (result == null && g === g2 && g != null && !isNaN(g)) result = g;
    const answer = [inTex + ' = ' + (resultTex || (result != null && !isNaN(result) ? N(result) : '\\text{غير موجودة}'))];
    return {
      ok: true, kind: 'limit', kindAr: 'نهايات', subject: 'math', inputTex: inTex, answer, methods,
      tips: [
        'ابدأ دايماً بالتعويض المباشر. لو طلع رقم، خلاص ده الحل.',
        '0/0 مش معناها إن النهاية مش موجودة! معناها حلّل واختصر، أو استخدم لوبيتال.',
        'لو في جذور، اضرب في المرافق عشان تتخلص من الصفر.',
        'عند ∞ في الكسور: قارن درجة البسط بدرجة المقام.',
        'رقم ÷ 0: اختبر الإشارة من الشمال ومن اليمين.'
      ],
      similar: [], graph: { exprs: [str(node)], labels: ['f(x)'], mark: isFinite(a) ? a : null }
    };
  };

  G.HallalCalc = Calc;
  if (typeof module !== 'undefined') module.exports = Calc;
})(typeof globalThis !== 'undefined' ? globalThis : window);
