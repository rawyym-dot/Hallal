/* حلّال — أدوات مشتركة: تنظيف المدخلات، تنسيق الأرقام، تحويل لـ LaTeX */
(function (G) {
  'use strict';
  const math = G.math || (typeof require !== 'undefined' ? require('mathjs') : null);

  const Core = {};
  Core.settings = { decimals: 4, angle: 'rad' };

  /* ---------- أرقام ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
  function lcm(a, b) { return a && b ? Math.abs(a * b) / gcd(a, b) : 0; }
  Core.gcd = gcd; Core.lcm = lcm;

  /** أقرب كسر بسيط (مقام ≤ maxDen) لو الرقم فعلاً كسر */
  function toFrac(x, maxDen = 1000) {
    if (!isFinite(x)) return null;
    if (Number.isInteger(x)) return [x, 1];
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
    for (let i = 0; i < 40; i++) {
      const a = Math.floor(b);
      [h1, h0] = [a * h1 + h0, h1];
      [k1, k0] = [a * k1 + k0, k1];
      if (k1 > maxDen) return null;
      if (Math.abs(x - h1 / k1) < 1e-10 * Math.max(1, Math.abs(x))) return [h1, k1];
      b = 1 / (b - a);
      if (!isFinite(b)) break;
    }
    return Math.abs(x - h1 / k1) < 1e-10 ? [h1, k1] : null;
  }
  Core.toFrac = toFrac;

  function round(x, d) {
    if (d == null) d = Core.settings.decimals;
    const p = Math.pow(10, d);
    let r = Math.round(x * p) / p;
    if (Object.is(r, -0)) r = 0;
    return r;
  }
  Core.round = round;

  function clean(x) { // يشيل أخطاء الفاصلة العائمة الصغيرة
    if (!isFinite(x)) return x;
    const r = Math.round(x);
    if (Math.abs(x - r) < 1e-9) return r === 0 ? 0 : r;
    return parseFloat(x.toPrecision(12));
  }
  Core.clean = clean;

  /** رقم → LaTeX (كسر لو ينفع، وإلا عشري مقرّب) */
  function numTex(x, opts = {}) {
    if (x === Infinity) return '\\infty';
    if (x === -Infinity) return '-\\infty';
    if (typeof x !== 'number' || isNaN(x)) return '\\text{غير معرّف}';
    x = clean(x);
    if (Number.isInteger(x)) return String(x);
    if (opts.frac !== false) {
      const f = toFrac(x, opts.maxDen || 1000);
      if (f) {
        const [n, d] = f;
        return (n < 0 ? '-' : '') + '\\frac{' + Math.abs(n) + '}{' + d + '}';
      }
    }
    if (opts.pi !== false && Math.abs(x) > 1e-9) {
      const q = x / Math.PI;
      for (let d = 1; d <= 12; d++) {
        const n = Math.round(q * d);
        if (n && Math.abs(q * d - n) < 1e-9) {
          const g = gcd(n, d); const nn = n / g, dd = d / g;
          const top = (Math.abs(nn) === 1 ? '' : Math.abs(nn)) + '\\pi';
          return (nn < 0 ? '-' : '') + (dd === 1 ? top : '\\frac{' + top + '}{' + dd + '}');
        }
      }
    }
    return String(round(x, opts.decimals));
  }
  Core.numTex = numTex;
  /** قيمة مضبوطة لو ينفع، وإلا ≈ */
  Core.ex = function (x) {
    const t = numTex(x);
    return /^-?[0-9]+\.[0-9]+$/.test(t) ? '\\approx ' + t : t;
  };

  /** رقم → نص عادي (للمدخلات) */
  function numStr(x) {
    x = clean(x);
    if (Number.isInteger(x)) return String(x);
    const f = toFrac(x, 1000);
    if (f) return f[0] + '/' + f[1];
    return String(round(x, 6));
  }
  Core.numStr = numStr;

  /** قيمة تقريبية بعدد الكسور العشرية المختار */
  Core.approx = (x) => String(round(x));

  /** جذر مبسّط: √n = k√r */
  function simplifySqrt(n) {
    let k = 1, r = n;
    for (let i = 2; i * i <= r; i++) { while (r % (i * i) === 0) { r /= i * i; k *= i; } }
    return [k, r];
  }
  Core.simplifySqrt = simplifySqrt;

  /* ---------- LaTeX ---------- */
  const TEX_OPTS = { implicit: 'hide', parenthesis: 'auto' };
  function tex(x) {
    if (x == null) return '';
    if (typeof x === 'number') return numTex(x);
    try {
      const node = typeof x === 'string' ? math.parse(x) : x;
      let t = node.toTex(TEX_OPTS);
      t = t.replace(/\\mathrm\{log10\}\\left\(/g, '\\log\\left(')
           .replace(/\\log_\{10\}/g, '\\log')
           .replace(/\\mathrm\{([a-zA-Z])\}/g, '$1').replace(/~/g, '').replace(/10\^\{\+/g, '10^{')
           .replace(/(\d)\s*\\cdot\s*(?=\{?\s*[a-zA-Z\\(])/g, '$1 ')
           .replace(/\\cdot\s*-\s*1(?![0-9])/g, '\\cdot(-1)')
           .replace(/\}\s*\\cdot\s*(?=\{?[a-zA-Z]|\\(?:sin|cos|tan|ln|log|sqrt|left|e))/g, '} ')
           .replace(/\\cdot/g, '\\cdot ').replace(/\{\s+/g, '{').replace(/\(\s+/g, '(');
      return t;
    } catch (e) { return '\\text{' + String(x).replace(/[{}\\]/g, '') + '}'; }
  }
  Core.tex = tex;

  /* ---------- تنظيف المدخلات ---------- */
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+', 'ⁿ': 'n', 'ˣ': 'x' };
  const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

  function digitsToLatin(s) {
    return s.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
            .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6F0))
            .replace(/٫/g, '.').replace(/،/g, ',').replace(/؛/g, ';');
  }
  Core.digitsToLatin = digitsToLatin;

  /** يلاقي القوس المقفول المقابل */
  function matchParen(s, i) {
    let d = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '(') d++;
      else if (s[j] === ')') { d--; if (d === 0) return j; }
    }
    return -1;
  }
  Core.matchParen = matchParen;

  const FN = 'asinh|acosh|atanh|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|cot|sec|csc|ln|log10|log|sqrt|cbrt|exp|abs';

  /** يحوّل كتابة الطالب لصيغة يفهمها المحرك */
  function normalize(input) {
    let s = digitsToLatin(String(input || ''));
    s = s.replace(/‏|‎|؜/g, '');
    // رموز مدرسية عربية
    s = s.replace(/ظتا/g, 'cot').replace(/جتا/g, 'cos').replace(/قتا/g, 'csc').replace(/قا/g, 'sec')
         .replace(/جا/g, 'sin').replace(/ظا/g, 'tan').replace(/لو/g, 'log').replace(/لن/g, 'ln')
         .replace(/هـ/g, 'e');
    s = s.replace(/س/g, 'x').replace(/ص/g, 'y').replace(/ع/g, 'z').replace(/ط/g, 'pi');
    // رموز رياضية
    s = s.replace(/[×✕✖]/g, '*').replace(/[÷]/g, '/').replace(/[−–—]/g, '-')
         .replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(/≠/g, '!=')
         .replace(/π/g, 'pi').replace(/∞/g, 'Infinity').replace(/→|⟶/g, '->')
         .replace(/∛/g, 'cbrt').replace(/([0-9.]+)\s*°/g, '($1 deg)').replace(/°/g, ' deg');
    // أسس مكتوبة كحروف علوية
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣ]+/g, m => '^(' + [...m].map(c => SUP[c]).join('') + ')')
         .replace(/\^\((\d)\)/g, '^$1');
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, c => SUB[c]);
    // الجذر
    s = s.replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([0-9.]+|[a-z])/g, 'sqrt($1)');
    // القيمة المطلقة |…|
    if (s.includes('|')) {
      let out = '', open = 0;
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === '|') {
          const prev = out.replace(/\s+$/, '').slice(-1);
          if (!open || /[+\-*/^(,=<>]/.test(prev) || prev === '') {
            if (open && !(/[+\-*/^(,=<>]/.test(prev) || prev === '')) { out += ')'; open--; }
            else { out += 'abs('; open++; }
          } else { out += ')'; open--; }
        } else out += c;
      }
      s = out + ')'.repeat(Math.max(0, open));
    }
    // log_2(x) → log(x, 2)
    let guard = 0;
    while (/log_\{?(\d+(\.\d+)?|[a-z])\}?\s*\(/.test(s) && guard++ < 10) {
      const m = /log_\{?(\d+(\.\d+)?|[a-z])\}?\s*\(/.exec(s);
      const open = m.index + m[0].length - 1;
      const close = matchParen(s, open);
      if (close < 0) break;
      s = s.slice(0, m.index) + 'log(' + s.slice(open + 1, close) + ',' + m[1] + ')' + s.slice(close + 1);
    }
    // sin x / sin2x / sinx → sin(…)
    s = s.replace(new RegExp('\\b(' + FN + ')\\s*(?!\\s*[\\(a-z])([0-9.]+[a-z]?|[a-z])(?![a-z(])', 'g'), '$1($2)');
    s = s.replace(new RegExp('\\b(' + FN + ')\\s*([0-9.]*[a-z])(?![a-z(])', 'g'), (m0, f, a) => f + '(' + a + ')');
    // x( → x*(  (حرف واحد قبل قوس = ضرب مش دالة)
    s = s.replace(/(^|[^a-zA-Z_])([a-zA-Z])\s*\(/g, (m0, p, v) => p + v + '*(');
    s = s.replace(/\)\s*([0-9])/g, ')*$1');
    // xy → x*y (حروف متتالية مش اسم دالة/ثابت معروف)
    s = s.replace(/\b([a-z]{2,4})\b/g, (w) => {
      if (/^(pi|deg|rad|sin|cos|tan|cot|sec|csc|ln|log|exp|abs|sqrt|cbrt|to|in|mod|and|or|not|det|inv|gcd|lcm|lim|int|dx|dy|dt|asin|acos|atan|sinh|cosh|tanh|max|min|nPr|nCr)$/.test(w)) return w;
      if (/^[a-z]+$/.test(w) && /^[xyzabcnmtkuvw]+$/.test(w)) return w.split('').join('*');
      return w;
    });
    s = s.replace(/\*\*/g, '^').replace(/\s+/g, ' ').trim();
    // اصطلاح المدارس: log = أساس 10 ، ln = طبيعي (mathjs: log = طبيعي)
    let out = '', i = 0;
    while (i < s.length) {
      const m = /^log\s*\(/.exec(s.slice(i));
      if (m && !/[a-z0-9_]/i.test(s[i - 1] || '')) {
        const open = i + m[0].length - 1, close = matchParen(s, open);
        let depth = 0, comma = false;
        for (let j = open + 1; j < (close < 0 ? s.length : close); j++) { const c = s[j]; if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--; else if (c === ',' && depth === 0) comma = true; }
        out += comma ? 'log(' : 'log10(';
        i = open + 1; continue;
      }
      out += s[i]; i++;
    }
    s = out.replace(/\bln\s*\(/g, 'log(');
    return s;
  }
  Core.normalize = normalize;

  /** تحويل الشجرة: log(1 مُدخل) = لوغاريتم عشري، ln = طبيعي */
  function fixNode(node) {
    const a = node.transform(n => (n.isFunctionNode && n.fn && n.fn.name === 'log' && n.args.length === 1)
      ? new math.FunctionNode(new math.SymbolNode('log10'), n.args) : n);
    return a.transform(n => (n.isFunctionNode && n.fn && n.fn.name === 'ln')
      ? new math.FunctionNode(new math.SymbolNode('log'), n.args) : n);
  }
  Core.fixNode = fixNode;

  Core.parse = function (s) { return math.parse(String(s)); };

  /** المتغيرات في التعبير (من غير الثوابت والدوال) */
  Core.vars = function (node) {
    const set = new Set();
    node.traverse((n, path, parent) => {
      if (n.isSymbolNode && !(parent && parent.isFunctionNode && parent.fn === n)) {
        if (!/^(pi|e|i|Infinity|deg|rad|true|false)$/.test(n.name) && !(n.name in math) ) set.add(n.name);
        else if (/^[a-z]$/.test(n.name) && n.name !== 'e' && n.name !== 'i') set.add(n.name);
      }
    });
    return [...set].sort((a, b) => (a === 'x' ? -1 : b === 'x' ? 1 : a.localeCompare(b)));
  };

  /** تقييم رقمي آمن */
  Core.evalNum = function (node, scope = {}) {
    try {
      const sc = Object.assign({}, scope);
      if (Core.settings.angle === 'deg') {
        const d = Math.PI / 180;
        Object.assign(sc, {
          sin: x => typeof x === 'object' ? math.sin(x) : Math.sin(x * d),
          cos: x => typeof x === 'object' ? math.cos(x) : Math.cos(x * d),
          tan: x => typeof x === 'object' ? math.tan(x) : Math.tan(x * d),
          asin: x => Math.asin(x) / d, acos: x => Math.acos(x) / d, atan: x => Math.atan(x) / d
        });
      }
      let v = (typeof node === 'string' ? Core.parse(node) : node).evaluate(sc);
      if (v && typeof v === 'object' && 're' in v) { if (Math.abs(v.im) < 1e-12) v = v.re; else return v; }
      if (v && v.isFraction) v = v.valueOf();
      return typeof v === 'number' ? v : (v && v.toNumber ? v.toNumber() : NaN);
    } catch (e) { return NaN; }
  };

  /** دالة سريعة f(x) */
  Core.fn = function (node, v = 'x') {
    const c = (typeof node === 'string' ? Core.parse(node) : node).compile();
    return x => { try { const r = c.evaluate({ [v]: x }); return typeof r === 'number' ? r : (r && 're' in r ? (Math.abs(r.im) < 1e-12 ? r.re : NaN) : Number(r)); } catch (e) { return NaN; } };
  };

  /** تجميل الناتج: x*-1 → −x ، a + (−b) → a − b ، وترتيب كثيرات الحدود */
  function pretty(node) {
    const isNegC = (n) => n.isConstantNode && typeof n.value === 'number' && n.value < 0;
    const neg = (n) => new math.OperatorNode('-', 'unaryMinus', [n]);
    const isNeg = (n) => (n.isOperatorNode && n.fn === 'unaryMinus') || isNegC(n);
    const pos = (n) => (isNegC(n) ? new math.ConstantNode(-n.value) : n.args[0]);
    for (let k = 0; k < 4; k++) {
      node = node.transform(n => {
        if (!n.isOperatorNode) return n;
        const [a, b] = n.args;
        if (n.op === '*' && b) {
          if (b.isConstantNode && b.value === 1) return a;
          if (a.isConstantNode && a.value === 1) return b;
          if (isNegC(b) && b.value === -1) return neg(a);
          if (isNegC(a) && a.value === -1) return neg(b);
          if (isNeg(b)) return neg(new math.OperatorNode('*', 'multiply', [a, pos(b)]));
          if (isNeg(a) && !isNegC(a)) return neg(new math.OperatorNode('*', 'multiply', [pos(a), b]));
        }
        if (n.op === '/' && b && isNeg(a) && !isNegC(a)) return neg(new math.OperatorNode('/', 'divide', [pos(a), b]));
        if (n.op === '+' && b && isNeg(b)) return new math.OperatorNode('-', 'subtract', [a, pos(b)]);
        if (n.op === '-' && b && n.fn === 'subtract' && isNeg(b)) return new math.OperatorNode('+', 'add', [a, pos(b)]);
        return n;
      });
    }
    try {
      const vs = Core.vars(node);
      let factored = false;
      node.traverse(n => { if (n.isOperatorNode && n.op === '^' && !(n.args[0].isSymbolNode)) factored = true; if (n.isOperatorNode && n.op === '*' && n.args.filter(a => { let h = false; a.traverse(q => { if (q.isSymbolNode && q.name === vs[0]) h = true; }); return h && (a.isParenthesisNode || (a.isOperatorNode && (a.op === '+' || a.op === '-'))); }).length) factored = true; });
      if (vs.length === 1 && !factored) {
        const c = Core.polyCoeffs(node, vs[0]);
        if (c && c.length > 2) return math.parse(Core.polyStr(c, vs[0]));
      }
    } catch (e) { /* */ }
    return node;
  }
  Core.pretty = pretty;
  Core.simplify = function (node) {
    try { return pretty(math.simplify(typeof node === 'string' ? math.parse(node) : node)); } catch (e) { return typeof node === 'string' ? math.parse(node) : node; }
  };

  /* ---------- جبر كثيرات الحدود (سريع، بدون rationalize) ---------- */
  const pTrim = (p) => { p = p.map(clean); while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-12) p.pop(); return p; };
  const pAdd = (a, b) => { const r = []; for (let i = 0; i < Math.max(a.length, b.length); i++) r.push((a[i] || 0) + (b[i] || 0)); return pTrim(r); };
  const pMul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return pTrim(r); };
  const pScale = (a, k) => pTrim(a.map(x => x * k));
  Core.pAdd = pAdd; Core.pMul = pMul;
  /** كسر جبري {n, d} بمعاملات، أو null */
  function ratOf(node, v) {
    node = node.isParenthesisNode ? node.content : node;
    if (node.isConstantNode) { const x = Number(node.value); return isFinite(x) ? { n: [x], d: [1] } : null; }
    if (node.isSymbolNode) {
      if (node.name === v) return { n: [0, 1], d: [1] };
      if (node.name === 'pi') return { n: [Math.PI], d: [1] };
      if (node.name === 'e') return { n: [Math.E], d: [1] };
      return null;
    }
    if (node.isFunctionNode) {
      let hasV = false; node.traverse(n => { if (n.isSymbolNode && n.name === v) hasV = true; });
      if (hasV) return null;
      const x = Core.evalNum(node); return isFinite(x) ? { n: [x], d: [1] } : null;
    }
    if (node.isOperatorNode) {
      const [a, b] = node.args;
      if (node.fn === 'unaryMinus') { const r = ratOf(a, v); return r && { n: pScale(r.n, -1), d: r.d }; }
      if (node.fn === 'unaryPlus') return ratOf(a, v);
      const A = ratOf(a, v); if (!A) return null;
      const B = b ? ratOf(b, v) : null; if (!B) return null;
      if (node.op === '+' || node.op === '-') {
        const s = node.op === '+' ? 1 : -1;
        if (A.d.length === 1 && B.d.length === 1) return { n: pAdd(pScale(A.n, 1 / A.d[0]), pScale(B.n, s / B.d[0])), d: [1] };
        const same = A.d.length === B.d.length && A.d.every((x, i) => Math.abs(x - B.d[i]) < 1e-12);
        if (same) return { n: pAdd(A.n, pScale(B.n, s)), d: A.d };
        return { n: pAdd(pMul(A.n, B.d), pScale(pMul(B.n, A.d), s)), d: pMul(A.d, B.d) };
      }
      if (node.op === '*') return { n: pMul(A.n, B.n), d: pMul(A.d, B.d) };
      if (node.op === '/') {
        if (B.n.length === 1 && Math.abs(B.n[0]) < 1e-15) return null;
        return { n: pMul(A.n, B.d), d: pMul(A.d, B.n) };
      }
      if (node.op === '^') {
        if (B.n.length !== 1 || B.d.length !== 1) return null;
        const k = B.n[0] / B.d[0];
        if (!Number.isInteger(k) || Math.abs(k) > 30) {
          if (A.n.length === 1 && A.d.length === 1) { const x = Math.pow(A.n[0] / A.d[0], k); return isFinite(x) ? { n: [x], d: [1] } : null; }
          return null;
        }
        let n = [1], d = [1];
        for (let i = 0; i < Math.abs(k); i++) { n = pMul(n, A.n); d = pMul(d, A.d); }
        return k >= 0 ? { n, d } : { n: d, d: n };
      }
    }
    return null;
  }
  Core.ratOf = function (node, v) {
    const r = ratOf(typeof node === 'string' ? math.parse(node) : node, v);
    if (!r) return null;
    if (r.d.length === 1) return { n: pScale(r.n, 1 / r.d[0]), d: [1] };
    return r;
  };
  /** كثيرة حدود في متغير واحد → معاملات [c0, c1, …] أو null */
  Core.polyCoeffs = function (node, v) {
    try {
      const vs = Core.vars(node);
      if (vs.length > 1 || (vs.length === 1 && vs[0] !== v)) return null;
      const r = Core.ratOf(node, v);
      if (!r || r.d.length !== 1) return null;
      return r.n.length ? r.n : [0];
    } catch (e) { return null; }
  };

  /** بديل rationalize: {numerator, denominator} كعُقد */
  Core.rat = function (node, v) {
    const r = Core.ratOf(node, v);
    if (!r) throw new Error('not rational');
    const n = math.parse(Core.polyStr(r.n, v));
    if (r.d.length === 1 && Math.abs(r.d[0] - 1) < 1e-12) return { numerator: n, denominator: null, n: r.n, d: [1] };
    // نخلي معامل المقام الرئيسي موجب
    let nn = r.n, dd = r.d; if (dd[dd.length - 1] < 0) { nn = nn.map(x => -x); dd = dd.map(x => -x); }
    return { numerator: math.parse(Core.polyStr(nn, v)), denominator: math.parse(Core.polyStr(dd, v)), n: nn, d: dd };
  };
  /** فك الأقواس */
  Core.expand = function (node) {
    const vs = Core.vars(node);
    if (vs.length <= 1) {
      const v = vs[0] || 'x';
      const r = Core.ratOf(node, v);
      if (!r) return null;
      if (r.d.length === 1) return math.parse(Core.polyStr(r.n, v));
      const R = Core.rat(node, v);
      return new math.OperatorNode('/', 'divide', [new math.ParenthesisNode(R.numerator), new math.ParenthesisNode(R.denominator)]);
    }
    let big = false; node.traverse(n => { if (n.isOperatorNode && n.op === '^' && !(n.args[1].isConstantNode && n.args[1].value <= 4)) big = true; });
    if (big || node.toString().length > 90) return null;
    try { return math.rationalize(node); } catch (e) { return null; }
  };

  /** معاملات → نص كثيرة حدود */
  Core.polyStr = function (c, v = 'x') {
    const parts = [];
    for (let i = c.length - 1; i >= 0; i--) {
      const a = clean(c[i]);
      if (Math.abs(a) < 1e-12) continue;
      const as = numStr(Math.abs(a));
      const coef = (Math.abs(a) === 1 && i > 0) ? '' : (as.includes('/') && i > 0 ? '(' + as + ')' : as);
      const term = i === 0 ? coef : coef + (coef ? '*' : '') + v + (i > 1 ? '^' + i : '');
      parts.push((a < 0 ? '-' : (parts.length ? '+' : '')) + term);
    }
    return parts.length ? parts.join(' ').replace(/^\+/, '') : '0';
  };
  Core.polyTex = (c, v = 'x') => tex(Core.polyStr(c, v));

  /** أسماء الأنواع بالعربي */
  Core.subjectAr = { math: 'رياضيات', physics: 'فيزياء', chem: 'كيمياء' };

  G.Core = Core;
  if (typeof module !== 'undefined') module.exports = Core;
})(typeof globalThis !== 'undefined' ? globalThis : window);
