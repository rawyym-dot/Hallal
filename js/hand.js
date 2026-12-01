/* حلّال — التعرّف على الرموز المكتوبة بخط اليد ($P Point-Cloud Recognizer)
   كل رمز بيتقارن بنماذج مرسومة جاهزة، بغض النظر عن ترتيب الضربات أو عددها */
(function (G) {
  'use strict';
  const NP = 32;

  /* ---------- أدوات رسم النماذج (مربع 0..100، y لتحت) ---------- */
  const L = (x1, y1, x2, y2, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]);
  const A = (cx, cy, rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const P = (...pts) => { const out = []; for (let i = 0; i < pts.length - 1; i++) out.push(...L(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 6)); return out; };
  const J = (...parts) => [].concat(...parts);

  // كل رمز: مجموعة أشكال، وكل شكل = مجموعة ضربات
  const T = {
    '0': [[A(50, 50, 28, 45, -90, 270)], [A(50, 50, 34, 44, -100, 260)], [A(50, 50, 22, 46, -80, 280)]],
    '1': [[L(50, 3, 50, 97)], [J(P([30, 22], [52, 3]), L(52, 3, 52, 97))], [J(P([32, 20], [52, 3]), L(52, 3, 52, 97)), L(30, 97, 74, 97)], [L(56, 3, 44, 97)]],
    '2': [[J(A(50, 30, 27, 25, 195, 380), P([76, 40], [20, 96], [82, 96]))], [J(A(48, 28, 25, 22, 200, 370), P([73, 36], [22, 94], [80, 94]))], [J(A(50, 32, 28, 27, 190, 360), A(30, 96, 45, 50, -60, -5, 10), P([22, 95], [82, 95]))]],
    '3': [[J(A(48, 27, 26, 22, 210, 450), A(48, 72, 30, 24, 270, 505))], [J(P([22, 6], [78, 6], [48, 44]), A(48, 70, 30, 25, 270, 505))], [J(A(50, 25, 25, 22, 200, 440), A(50, 72, 28, 25, 280, 500))]],
    '4': [[P([62, 3], [14, 64], [86, 64]), L(64, 30, 64, 97)], [P([22, 3], [18, 58], [84, 58]), L(66, 3, 66, 97)], [P([66, 97], [66, 3], [14, 64], [86, 64])], [J(P([24, 3], [20, 56], [80, 56])), L(66, 25, 66, 97)]],
    '5': [[L(76, 5, 30, 5), J(P([30, 5], [26, 40]), A(44, 66, 28, 28, 235, 490))], [J(P([76, 5], [30, 5], [26, 42], [50, 38]), A(46, 68, 28, 28, 270, 495))], [L(78, 5, 28, 5), J(P([28, 5], [24, 44]), A(46, 66, 30, 29, 225, 500))], [J(P([78, 5], [28, 5], [24, 44]), A(46, 66, 30, 29, 225, 500))], [J(P([26, 5], [24, 44]), A(46, 66, 30, 29, 225, 500)), L(26, 5, 78, 5)]],
    '6': [[J(P([68, 4], [46, 9], [30, 28], [22, 56]), A(46, 72, 25, 23, 190, 545))], [J(P([62, 4], [36, 22], [22, 60]), A(44, 74, 24, 22, 180, 540))], [J(P([72, 6], [50, 4], [32, 16]), A(50, 66, 28, 30, 180, 540))], [J(A(65, 50, 45, 48, 250, 180, 10), A(48, 68, 28, 28, 180, 540))]],
    '7': [[P([14, 6], [84, 6], [40, 97])], [P([14, 6], [84, 6], [44, 97]), L(34, 52, 74, 52)], [P([14, 16], [18, 6], [84, 6], [46, 97])]],
    '8': [[J(A(50, 27, 23, 22, 90, 450), A(50, 72, 28, 25, -90, 270))], [J(A(50, 27, 22, 22, 90, -270), A(50, 72, 28, 25, -90, -450))], [A(50, 27, 23, 22, 0, 360), A(50, 72, 28, 25, 0, 360)]],
    '9': [[J(A(48, 30, 27, 26, 0, 360), L(75, 30, 70, 97))], [J(A(48, 30, 27, 26, -10, -370), P([75, 32], [66, 97]))], [J(A(48, 30, 27, 26, 0, 360), A(30, 30, 45, 67, 0, 95, 10))]],
    'x': [[L(12, 12, 88, 88), L(88, 12, 12, 88)], [A(28, 50, 22, 40, -70, 70, 12), A(72, 50, 22, 40, 110, 250, 12)]],
    'y': [[L(14, 6, 50, 52), L(86, 6, 30, 97)], [J(P([16, 6], [20, 42], [48, 52], [78, 40], [82, 6]), P([82, 6], [78, 82], [55, 97], [32, 88]))]],
    '+': [[L(50, 10, 50, 90), L(10, 50, 90, 50)]],
    '-': [[L(5, 50, 95, 50)]],
    '=': [[L(8, 35, 92, 35), L(8, 65, 92, 65)]],
    '(': [[A(85, 50, 52, 50, 125, 235)], [A(80, 50, 45, 48, 130, 230)]],
    ')': [[A(15, 50, 52, 50, -55, 55)], [A(20, 50, 45, 48, -50, 50)]],
    '/': [[L(82, 4, 18, 96)]],
    'a': [[J(A(46, 58, 28, 32, -10, 350), L(74, 30, 76, 97))], [A(46, 58, 28, 32, 0, 360), L(75, 26, 75, 97)]],
    'b': [[J(L(26, 3, 26, 97), A(50, 70, 24, 26, 180, 540))]],
    'c': [[A(56, 50, 40, 44, 320, 40)], [A(56, 50, 38, 42, -40, -320)]],
    'n': [[P([20, 97], [20, 30]), A(48, 50, 28, 24, 180, 360), L(76, 50, 76, 97)]],
    't': [[L(46, 3, 46, 92), L(18, 32, 76, 32)], [J(L(46, 3, 46, 85), A(60, 85, 14, 12, 180, 90, 6)), L(18, 32, 76, 32)]]
  };

  /* ---------- $P ---------- */
  function cloud(strokes) {
    const pts = [];
    strokes.forEach((s, id) => s.forEach(([x, y]) => pts.push({ x, y, id })));
    return normalize(resample(pts, NP));
  }
  function resample(pts, n) {
    let len = 0; for (let i = 1; i < pts.length; i++) if (pts[i].id === pts[i - 1].id) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (len === 0) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y, id: 0 }));
    const I = len / (n - 1); let D = 0; const out = [pts[0]]; const p = pts.slice();
    for (let i = 1; i < p.length; i++) {
      if (p[i].id !== p[i - 1].id) continue;
      const d = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
      if (D + d >= I && d > 0) {
        const t = (I - D) / d; const q = { x: p[i - 1].x + t * (p[i].x - p[i - 1].x), y: p[i - 1].y + t * (p[i].y - p[i - 1].y), id: p[i].id };
        out.push(q); p.splice(i, 0, q); D = 0;
      } else D += d;
    }
    while (out.length < n) out.push(p[p.length - 1]);
    return out.slice(0, n);
  }
  function normalize(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const s = Math.max(x1 - x0, y1 - y0) || 1;
    let cx = 0, cy = 0; const q = pts.map(p => ({ x: (p.x - x0) / s, y: (p.y - y0) / s, id: p.id }));
    q.forEach(p => { cx += p.x; cy += p.y; }); cx /= q.length; cy /= q.length;
    return q.map(p => ({ x: p.x - cx, y: p.y - cy, id: p.id }));
  }
  function cloudDist(a, b, start) {
    const n = a.length, used = new Array(n).fill(false); let sum = 0, i = start;
    do {
      let mn = Infinity, idx = -1;
      for (let j = 0; j < n; j++) if (!used[j]) { const d = (a[i].x - b[j].x) ** 2 + (a[i].y - b[j].y) ** 2; if (d < mn) { mn = d; idx = j; } }
      used[idx] = true;
      const w = 1 - ((i - start + n) % n) / n;
      sum += w * Math.sqrt(mn);
      i = (i + 1) % n;
    } while (i !== start);
    return sum;
  }
  function match(a, b) {
    const step = Math.floor(Math.pow(a.length, 0.5)); let mn = Infinity;
    for (let i = 0; i < a.length; i += step) { mn = Math.min(mn, cloudDist(a, b, i), cloudDist(b, a, i)); }
    return mn;
  }

  const TPL = [];
  for (const [sym, shapes] of Object.entries(T)) for (const strokes of shapes) {
    const b = bb(strokes);
    TPL.push({ sym, cloud: cloud(strokes), ar: (b.w + 1) / (b.h + 1) });
  }
  function bb(strokes) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; strokes.forEach(s => s.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); })); return { w: x1 - x0, h: y1 - y0 }; }

  /** يرجّع أحسن الاحتمالات: [{sym, score}] مرتبة */
  function classify(strokes, allowed) {
    const c = cloud(strokes);
    const b = bb(strokes), ar = (b.w + 1) / (b.h + 1);
    const best = {};
    for (const t of TPL) {
      if (allowed && !allowed.includes(t.sym)) continue;
      let d = match(c, t.cloud);
      // نسبة العرض للطول مهمة جداً (1 مقابل 0، - مقابل غيره)
      const r = Math.abs(Math.log(ar / t.ar));
      d *= 1 + Math.max(0, r - 0.35) * 0.9;
      if (best[t.sym] == null || d < best[t.sym]) best[t.sym] = d;
    }
    return Object.entries(best).map(([sym, d]) => ({ sym, score: d })).sort((x, y) => x.score - y.score);
  }

  G.HallalHand = { classify, symbols: Object.keys(T) };
})(typeof globalThis !== 'undefined' ? globalThis : window);
