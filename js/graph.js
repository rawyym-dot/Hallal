/* حلّال — الرسم البياني: دوال، نقاط، تظليل، تكبير وسحب ولمس */
(function (G) {
  'use strict';
  const COLORS = ['#4338CA', '#DC6B19', '#0F8A6A', '#BE185D', '#7C3AED', '#0369A1'];

  class Plot {
    constructor(canvas, opts = {}) {
      this.c = canvas; this.ctx = canvas.getContext('2d'); try { this.ctx.direction = 'ltr'; } catch (e) { /* */ } canvas.setAttribute('dir', 'ltr');
      this.fns = []; this.points = []; this.shade = null; this.mark = null; this.trace = null;
      this.view = { x0: -10, x1: 10, y0: -7, y1: 7 };
      this.onTrace = opts.onTrace || null;
      this.interactive = opts.interactive !== false;
      this.dpr = Math.min(window.devicePixelRatio || 1, 3);
      this._bind();
      this.resize();
    }
    setData({ exprs = [], points = [], shade = null, mark = null, labels = [] } = {}) {
      this.fns = exprs.map((e, i) => {
        if (e && e.implicit) {
          try { const c = math.parse(e.implicit).compile(); const [vx, vy] = e.vars; return { implicit: true, f: (x, y) => { try { return c.evaluate({ [vx]: x, [vy]: y }); } catch (er) { return NaN; } }, color: COLORS[i % COLORS.length], label: labels[i] || '' }; } catch (er) { return null; }
        }
        try { const f = Core.fn(String(e), 'x'); return { f, src: String(e), color: COLORS[i % COLORS.length], label: labels[i] || String(e) }; } catch (er) { return null; }
      }).filter(Boolean);
      this.points = (points || []).filter(p => p && isFinite(p[0]) && isFinite(p[1]));
      this.shade = shade; this.mark = mark;
      this.autoView();
      this.draw();
    }
    autoView() {
      const xs = this.points.map(p => p[0]).concat(this.shade || []).concat(this.mark != null ? [this.mark] : []);
      let x0 = -10, x1 = 10;
      if (xs.length) { const lo = Math.min(...xs), hi = Math.max(...xs); const pad = Math.max(2, (hi - lo) * 0.6); x0 = Math.min(-1, lo - pad); x1 = Math.max(1, hi + pad); if (x1 - x0 > 60) { x0 = lo - 5; x1 = hi + 5; } }
      // مدى y من القيم
      const ys = [];
      for (const fn of this.fns) { if (fn.implicit) continue; for (let i = 0; i <= 200; i++) { const x = x0 + (x1 - x0) * i / 200, y = fn.f(x); if (isFinite(y)) ys.push(y); } }
      this.points.forEach(p => ys.push(p[1]));
      ys.sort((a, b) => a - b);
      let y0 = -7, y1 = 7;
      if (ys.length > 4) { const q = (p) => ys[Math.floor((ys.length - 1) * p)]; y0 = q(0.1); y1 = q(0.9); const pad = Math.max(1, (y1 - y0) * 0.2); y0 -= pad; y1 += pad; if (y0 > 0) y0 = -pad; if (y1 < 0) y1 = pad; }
      const W = this.w || 320, H = this.h || 240;
      // نحافظ على نسبة معقولة
      const sx = (x1 - x0) / W, sy = (y1 - y0) / H;
      if (sy < sx * 0.25) { const m = (y0 + y1) / 2, h = sx * 0.25 * H; y0 = m - h / 2; y1 = m + h / 2; }
      this.view = { x0, x1, y0, y1 };
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      this.w = Math.max(200, r.width); this.h = Math.max(160, r.height);
      this.c.width = this.w * this.dpr; this.c.height = this.h * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.draw();
    }
    X(x) { const v = this.view; return (x - v.x0) / (v.x1 - v.x0) * this.w; }
    Y(y) { const v = this.view; return this.h - (y - v.y0) / (v.y1 - v.y0) * this.h; }
    iX(px) { const v = this.view; return v.x0 + px / this.w * (v.x1 - v.x0); }
    iY(py) { const v = this.view; return v.y0 + (this.h - py) / this.h * (v.y1 - v.y0); }
    step(range, px) { const raw = range / (px / 70); const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p; }
    draw() {
      const ctx = this.ctx, W = this.w, H = this.h, v = this.view;
      if (!W) return;
      const css = getComputedStyle(document.documentElement);
      const ink = css.getPropertyValue('--ink').trim() || '#1C1B22', grid = css.getPropertyValue('--line').trim() || '#E4E2DA', muted = css.getPropertyValue('--muted').trim() || '#5F5D68', card = css.getPropertyValue('--card').trim() || '#fff';
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = card; ctx.fillRect(0, 0, W, H);
      const sx = this.step(v.x1 - v.x0, W), sy = this.step(v.y1 - v.y0, H);
      ctx.lineWidth = 1; ctx.strokeStyle = grid; ctx.fillStyle = muted; ctx.font = '11px system-ui, sans-serif';
      ctx.beginPath();
      for (let x = Math.ceil(v.x0 / sx) * sx; x <= v.x1; x += sx) { const px = Math.round(this.X(x)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, H); }
      for (let y = Math.ceil(v.y0 / sy) * sy; y <= v.y1; y += sy) { const py = Math.round(this.Y(y)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(W, py); }
      ctx.stroke();
      // المحاور
      const ax = Math.min(Math.max(this.Y(0), 0), H), ay = Math.min(Math.max(this.X(0), 0), W);
      ctx.strokeStyle = muted; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, ax); ctx.lineTo(W, ax); ctx.moveTo(ay, 0); ctx.lineTo(ay, H); ctx.stroke();
      const fmt = (n) => { const r = Math.round(n * 1e6) / 1e6; return Math.abs(r) >= 1e4 || (Math.abs(r) < 1e-3 && r) ? r.toExponential(0) : String(r); };
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let x = Math.ceil(v.x0 / sx) * sx; x <= v.x1; x += sx) { if (Math.abs(x) < sx / 2) continue; ctx.fillText(fmt(x), this.X(x), Math.min(ax + 3, H - 14)); }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (let y = Math.ceil(v.y0 / sy) * sy; y <= v.y1; y += sy) { if (Math.abs(y) < sy / 2) continue; ctx.fillText(fmt(y), Math.min(ay + 4, W - 30), this.Y(y)); }
      // تظليل
      if (this.shade && this.fns[0] && !this.fns[0].implicit) {
        const [a, b] = this.shade, f = this.fns[0].f;
        ctx.fillStyle = 'rgba(67,56,202,0.16)'; ctx.beginPath(); ctx.moveTo(this.X(a), this.Y(0));
        for (let i = 0; i <= 200; i++) { const x = a + (b - a) * i / 200, y = f(x); ctx.lineTo(this.X(x), this.Y(isFinite(y) ? y : 0)); }
        ctx.lineTo(this.X(b), this.Y(0)); ctx.closePath(); ctx.fill();
      }
      // الدوال
      for (const fn of this.fns) {
        ctx.strokeStyle = fn.color; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
        if (fn.implicit) { this.drawImplicit(fn); continue; }
        ctx.beginPath(); let pen = false, prevY = null;
        const n = Math.ceil(W * 1.5);
        for (let i = 0; i <= n; i++) {
          const x = v.x0 + (v.x1 - v.x0) * i / n, y = fn.f(x);
          if (!isFinite(y)) { pen = false; prevY = null; continue; }
          const py = this.Y(y);
          if (prevY != null && Math.abs(py - prevY) > H * 1.5) pen = false;
          if (py < -H * 4 || py > H * 5) { pen = false; prevY = py; continue; }
          if (pen) ctx.lineTo(this.X(x), py); else { ctx.moveTo(this.X(x), py); pen = true; }
          prevY = py;
        }
        ctx.stroke();
      }
      if (this.mark != null) { ctx.setLineDash([5, 5]); ctx.strokeStyle = muted; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(this.X(this.mark), 0); ctx.lineTo(this.X(this.mark), H); ctx.stroke(); ctx.setLineDash([]); }
      // النقاط
      for (const [x, y] of this.points) {
        ctx.fillStyle = card; ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(this.X(x), this.Y(y), 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (this.points.length > 6) continue;
        ctx.fillStyle = ink; ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText('(' + fmt(Math.round(x * 100) / 100) + ', ' + fmt(Math.round(y * 100) / 100) + ')', this.X(x) + 7, this.Y(y) - 4);
      }
      // تتبّع
      if (this.trace) {
        const { x, y, color } = this.trace;
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(this.X(x), this.Y(y), 6, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawImplicit(fn) {
      const ctx = this.ctx, W = this.w, H = this.h, n = 90, m = Math.round(n * H / W);
      const vals = [];
      for (let j = 0; j <= m; j++) { vals.push([]); for (let i = 0; i <= n; i++) vals[j].push(fn.f(this.iX(i / n * W), this.iY(j / m * H))); }
      ctx.beginPath();
      const lerp = (a, b) => (Math.abs(a - b) < 1e-12 ? 0.5 : a / (a - b));
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const a = vals[j][i], b = vals[j][i + 1], c = vals[j + 1][i + 1], d = vals[j + 1][i];
        if (![a, b, c, d].every(isFinite)) continue;
        const pts = [];
        const x0 = i / n * W, x1 = (i + 1) / n * W, y0 = j / m * H, y1 = (j + 1) / m * H;
        if ((a > 0) !== (b > 0)) pts.push([x0 + (x1 - x0) * lerp(a, b), y0]);
        if ((b > 0) !== (c > 0)) pts.push([x1, y0 + (y1 - y0) * lerp(b, c)]);
        if ((d > 0) !== (c > 0)) pts.push([x0 + (x1 - x0) * lerp(d, c), y1]);
        if ((a > 0) !== (d > 0)) pts.push([x0, y0 + (y1 - y0) * lerp(a, d)]);
        if (pts.length >= 2) { ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); if (pts.length === 4) { ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]); } }
      }
      ctx.stroke();
    }
    zoom(k, cx, cy) {
      const v = this.view, x = this.iX(cx ?? this.w / 2), y = this.iY(cy ?? this.h / 2);
      this.view = { x0: x + (v.x0 - x) * k, x1: x + (v.x1 - x) * k, y0: y + (v.y0 - y) * k, y1: y + (v.y1 - y) * k };
      this.draw();
    }
    reset() { this.autoView(); this.trace = null; this.draw(); }
    _bind() {
      const c = this.c; const ptrs = new Map(); let last = null, pinch = null, moved = false;
      c.style.touchAction = 'none';
      const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener('pointerdown', (e) => { if (!this.interactive) return; c.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, pos(e)); last = pos(e); moved = false; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
      c.addEventListener('pointermove', (e) => {
        if (!this.interactive || !ptrs.has(e.pointerId)) return;
        const p = pos(e); ptrs.set(e.pointerId, p);
        if (ptrs.size === 2) {
          const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) this.zoom(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          pinch = d; moved = true; return;
        }
        if (last) {
          const dx = p[0] - last[0], dy = p[1] - last[1];
          if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
          if (moved) { const v = this.view, kx = (v.x1 - v.x0) / this.w, ky = (v.y1 - v.y0) / this.h; this.view = { x0: v.x0 - dx * kx, x1: v.x1 - dx * kx, y0: v.y0 + dy * ky, y1: v.y1 + dy * ky }; this.draw(); }
          last = p;
        }
      });
      const up = (e) => {
        if (!ptrs.has(e.pointerId)) return;
        const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
        if (ptrs.size < 2) pinch = null;
        if (!moved && this.fns.length) {
          const x = this.iX(p[0]);
          let best = null;
          for (const fn of this.fns) { if (fn.implicit) continue; const y = fn.f(x); if (!isFinite(y)) continue; const d = Math.abs(this.Y(y) - p[1]); if (!best || d < best.d) best = { d, x, y, color: fn.color, label: fn.label }; }
          if (best) { this.trace = best; this.draw(); if (this.onTrace) this.onTrace(best); }
        }
        last = null;
      };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      c.addEventListener('wheel', (e) => { if (!this.interactive) return; e.preventDefault(); const [x, y] = pos(e); this.zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, x, y); }, { passive: false });
      if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(c);
    }
    /** تحليل: أصفار، تقاطعات، قيم عظمى/صغرى في المدى الظاهر */
    analyze() {
      const v = this.view, out = [];
      const NR = G.HallalAlg.numericRoots;
      this.fns.forEach((fn, i) => {
        if (fn.implicit) return;
        const zs = NR(fn.f, v.x0, v.x1).filter(x => Math.abs(fn.f(x)) < 1e-6);
        zs.slice(0, 8).forEach(x => out.push({ type: 'صفر', fn: i, x, y: 0 }));
        const h = 1e-5, d = (x) => (fn.f(x + h) - fn.f(x - h)) / (2 * h);
        NR(d, v.x0, v.x1).slice(0, 8).forEach(x => { const y = fn.f(x); if (!isFinite(y)) return; const dd = d(x + 1e-3) - d(x - 1e-3); out.push({ type: dd > 0 ? 'صغرى' : 'عظمى', fn: i, x, y }); });
        const y0 = fn.f(0); if (isFinite(y0)) out.push({ type: 'تقاطع مع y', fn: i, x: 0, y: y0 });
      });
      for (let i = 0; i < this.fns.length; i++) for (let j = i + 1; j < this.fns.length; j++) {
        const a = this.fns[i], b = this.fns[j]; if (a.implicit || b.implicit) continue;
        NR(x => a.f(x) - b.f(x), v.x0, v.x1).filter(x => Math.abs(a.f(x) - b.f(x)) < 1e-6).slice(0, 8).forEach(x => out.push({ type: 'تقاطع', fn: i, fn2: j, x, y: a.f(x) }));
      }
      return out;
    }
  }
  Plot.COLORS = COLORS;
  G.HallalPlot = Plot;
})(typeof globalThis !== 'undefined' ? globalThis : window);
