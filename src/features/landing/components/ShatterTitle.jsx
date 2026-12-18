import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/* SCIEnT title built from triangle shards.
   - on load the shards fly in and assemble, left to right
   - on click the shards near the cursor burst out, then fly back */

const YELLOW = [249, 195, 21];
const WHITE = [242, 242, 242];

export default function ShatterTitle({
  text = 'SCIEnT',
  className = 'shatter-title',
  cell = 0.065,
  blastRadius = 0.62,
  blastPower = 1,
  canvasRefProp = null,
}) {
  const h1Ref = useRef(null);
  const internalCanvasRef = useRef(null);
  const canvasRef = canvasRefProp || internalCanvasRef;

  useEffect(() => {
    const h1 = h1Ref.current;
    const canvas = canvasRef.current;
    if (!h1 || !canvas) return;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rnd = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const mix = (a, b, t) => a + (b - a) * t;

    let cancelled = false;
    let raf = 0;
    let resizeTimer;
    let dpr = 1;
    let shards = [];
    let tex = null;
    let work = null;
    let wctx = null;
    let tw = 0;
    let th = 0;
    let fs = 0;
    let rect = { left: 0, top: 0 };
    let running = false;
    let lastT = 0;
    let activeCount = 0;
    let dirty = true;

    function pickColor(s) {
      if (!s.interior) return WHITE;
      const r = Math.random();
      if (r < 0.26) return YELLOW;
      if (r < 0.42) {
        const g = Math.round(rnd(120, 190));
        return [g, g, g];
      }
      return WHITE;
    }

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    }

    function build(intro) {
      const cs = getComputedStyle(h1);
      fs = parseFloat(cs.fontSize);
      const font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      const m = document.createElement('canvas').getContext('2d');
      m.font = font;
      tw = Math.ceil(m.measureText(text).width) + 2;
      th = Math.ceil(fs * 1.12);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const mask = document.createElement('canvas');
      mask.width = tw * dpr;
      mask.height = th * dpr;
      const mc = mask.getContext('2d');
      mc.scale(dpr, dpr);
      mc.font = font;
      mc.fillStyle = '#fff';
      mc.textBaseline = 'middle';
      mc.fillText(text, 1, th / 2 + fs * 0.03);
      const md = mc.getImageData(0, 0, mask.width, mask.height).data;
      const inside = (x, y) => {
        const ix = Math.round(x * dpr);
        const iy = Math.round(y * dpr);
        if (ix < 0 || iy < 0 || ix >= mask.width || iy >= mask.height) return false;
        return md[(iy * mask.width + ix) * 4 + 3] > 127;
      };

      const c = Math.max(4, fs * cell);
      const cols = Math.ceil(tw / c);
      const rows = Math.ceil(th / c);
      const P = [];
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
          const edge = i === 0 || j === 0 || i === cols || j === rows;
          P.push([
            i * c + (edge ? 0 : rnd(-0.35, 0.35) * c),
            j * c + (edge ? 0 : rnd(-0.35, 0.35) * c),
          ]);
        }
      }
      const at = (i, j) => P[j * (cols + 1) + i];
      const tris = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const a = at(i, j);
          const b = at(i + 1, j);
          const d = at(i, j + 1);
          const e = at(i + 1, j + 1);
          if (Math.random() < 0.5) tris.push([a, b, e], [a, e, d]);
          else tris.push([a, b, d], [b, e, d]);
        }
      }

      shards = [];
      const N = 4;
      for (const t of tris) {
        let hit = 0;
        let total = 0;
        for (let i = 0; i <= N; i++) {
          for (let j = 0; i + j <= N; j++) {
            const u = i / N;
            const v = j / N;
            const w = 1 - u - v;
            total++;
            if (
              inside(
                t[0][0] * u + t[1][0] * v + t[2][0] * w,
                t[0][1] * u + t[1][1] * v + t[2][1] * w
              )
            ) {
              hit++;
            }
          }
        }
        if (!hit) continue;
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
        const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
        shards.push({
          tri: t,
          cx,
          cy,
          lv: t.map((p) => [p[0] - cx, p[1] - cy]),
          interior: hit === total,
          ox: 0,
          oy: 0,
          rot: 0,
          alpha: 1,
          col: WHITE,
          phase: 'home',
          t0: 0,
          delay: 0,
          dur: 1,
          vx: 0,
          vy: 0,
          vr: 0,
          sox: 0,
          soy: 0,
          srot: 0,
          sa: 1,
          scol: WHITE,
        });
      }

      tex = document.createElement('canvas');
      tex.width = mask.width;
      tex.height = mask.height;
      const tc = tex.getContext('2d');
      tc.drawImage(mask, 0, 0);
      tc.globalCompositeOperation = 'source-in';
      const grad = tc.createLinearGradient(0, 0, 0, tex.height);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.76, '#f4f4f6');
      grad.addColorStop(1, '#f9c315');
      tc.fillStyle = grad;
      tc.fillRect(0, 0, tex.width, tex.height);
      tc.globalCompositeOperation = 'source-atop';
      tc.scale(dpr, dpr);
      tc.lineWidth = 0.7;
      tc.strokeStyle = 'rgba(0,0,0,.045)';
      for (const s of shards) {
        tc.beginPath();
        tc.moveTo(s.tri[0][0], s.tri[0][1]);
        tc.lineTo(s.tri[1][0], s.tri[1][1]);
        tc.lineTo(s.tri[2][0], s.tri[2][1]);
        tc.closePath();
        tc.fillStyle = `rgba(0,0,0,${rnd(0, 0.025).toFixed(3)})`;
        tc.fill();
        tc.stroke();
      }
      work = document.createElement('canvas');
      work.width = tex.width;
      work.height = tex.height;
      wctx = work.getContext('2d');

      resizeCanvas();
      h1.classList.add('is-ready');

      if (intro && !reduce) {
        const now = performance.now();
        for (const s of shards) {
          s.phase = 'return';
          s.sox = rnd(-1.4, 1.4) * fs * 1.4;
          s.soy = rnd(-1.2, 1.2) * fs * 1.1;
          s.srot = rnd(-5, 5);
          s.sa = 0;
          s.scol = pickColor(s);
          s.delay = 0.15 + (s.cx / tw) * 0.7 + rnd(0, 0.2);
          s.dur = rnd(0.75, 1.1);
          s.t0 = now;
          s.ox = s.sox;
          s.oy = s.soy;
          s.rot = s.srot;
          s.alpha = 0;
        }
      }
      start();
    }

    function explode(x, y) {
      const now = performance.now();
      const R = fs * blastRadius;
      const scale = fs / 160;
      for (const s of shards) {
        const dx = s.cx + s.ox - x;
        const dy = s.cy + s.oy - y;
        const d = Math.hypot(dx, dy);
        if (d > R) continue;
        const f = 1 - d / R;
        const ang = Math.atan2(dy, dx) + rnd(-0.4, 0.4);
        const sp = (240 + 1100 * Math.pow(f, 1.1) + rnd(0, 380)) * scale * blastPower;
        s.phase = 'fly';
        s.t0 = now;
        s.dur = rnd(0.9, 1.5);
        s.vx = Math.cos(ang) * sp;
        s.vy = Math.sin(ang) * sp - 60 * scale;
        s.vr = rnd(-9, 9);
        s.col = pickColor(s);
        s.alpha = 1;
      }
      start();
    }

    function onPointerDown(e) {
      if (canvas.dataset.active === '0') return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < -8 || y < -8 || x > tw + 8 || y > th + 8) return;
      if (!shards.length || reduce) return;
      explode(x, y);
    }

    function update(now, dt) {
      activeCount = 0;
      for (const s of shards) {
        if (s.phase === 'home') continue;
        activeCount++;
        if (s.phase === 'fly') {
          s.ox += s.vx * dt;
          s.oy += s.vy * dt;
          const drag = Math.exp(-2.4 * dt);
          s.vx *= drag;
          s.vy = s.vy * drag + 140 * (fs / 160) * dt;
          s.rot += s.vr * dt;
          s.alpha = 1 - 0.35 * Math.min(1, (now - s.t0) / (s.dur * 1000));
          if (now - s.t0 > s.dur * 1000) {
            s.phase = 'return';
            s.t0 = now;
            s.delay = rnd(0, 0.3);
            s.dur = rnd(0.7, 1.2);
            s.sox = s.ox;
            s.soy = s.oy;
            s.srot = s.rot;
            s.sa = s.alpha;
            s.scol = s.col;
          }
        } else {
          const p = clamp((now - s.t0) / 1000 - s.delay, 0, s.dur) / s.dur;
          const e = easeInOut(p);
          s.ox = mix(s.sox, 0, e);
          s.oy = mix(s.soy, 0, e);
          s.rot = mix(s.srot, 0, e);
          s.alpha = mix(s.sa, 1, Math.min(1, p * 2));
          s.col = [mix(s.scol[0], 242, e), mix(s.scol[1], 242, e), mix(s.scol[2], 242, e)];
          if (p >= 1) {
            s.phase = 'home';
            s.ox = 0;
            s.oy = 0;
            s.rot = 0;
            s.alpha = 1;
            activeCount--;
          }
        }
      }
    }

    function tracePath(c, lv) {
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        if (i) c.lineTo(lv[i][0], lv[i][1]);
        else c.moveTo(lv[i][0], lv[i][1]);
      }
      c.closePath();
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (!tex) return;
      const L = rect.left;
      const T = rect.top;
      if (activeCount === 0) {
        ctx.drawImage(tex, L, T, tw, th);
        return;
      }

      wctx.setTransform(1, 0, 0, 1, 0, 0);
      wctx.globalCompositeOperation = 'source-over';
      wctx.clearRect(0, 0, work.width, work.height);
      wctx.drawImage(tex, 0, 0);
      wctx.globalCompositeOperation = 'destination-out';
      wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wctx.fillStyle = '#000';
      wctx.strokeStyle = '#000';
      wctx.lineWidth = 1.2;
      wctx.beginPath();
      for (const s of shards) {
        if (s.phase === 'home') continue;
        for (let i = 0; i < 3; i++) {
          const x = s.lv[i][0];
          const y = s.lv[i][1];
          const l = Math.hypot(x, y) || 1;
          const px = s.cx + x + (x / l) * 0.8;
          const py = s.cy + y + (y / l) * 0.8;
          if (i) wctx.lineTo(px, py);
          else wctx.moveTo(px, py);
        }
        wctx.closePath();
      }
      wctx.fill();
      wctx.stroke();
      ctx.drawImage(work, L, T, tw, th);

      for (const s of shards) {
        if (s.phase === 'home') continue;
        ctx.save();
        ctx.translate(L + s.cx + s.ox, T + s.cy + s.oy);
        ctx.rotate(s.rot);
        ctx.globalAlpha = clamp(s.alpha, 0, 1);
        tracePath(ctx, s.lv);
        if (s.interior) {
          ctx.fillStyle = `rgb(${s.col[0] | 0},${s.col[1] | 0},${s.col[2] | 0})`;
          ctx.fill();
        } else {
          ctx.clip();
          ctx.drawImage(tex, -s.cx, -s.cy, tw, th);
        }
        ctx.restore();
      }
    }

    function frame(now) {
      if (cancelled) return;
      const dt = Math.min((now - lastT) / 1000 || 0.016, 0.05);
      lastT = now;
      const r = h1.getBoundingClientRect();
      if (r.left !== rect.left || r.top !== rect.top) dirty = true;
      rect = { left: r.left, top: r.top };
      update(now, dt);
      if (activeCount > 0 || dirty) {
        draw();
        dirty = false;
      }
      if (activeCount > 0) raf = requestAnimationFrame(frame);
      else running = false;
    }

    function start() {
      dirty = true;
      if (!running) {
        running = true;
        lastT = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => build(false), 200);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', start, { passive: true });
    window.addEventListener('resize', onResize);

    const fontReady =
      document.fonts && document.fonts.load
        ? Promise.race([
            document.fonts.load(`800 ${getComputedStyle(h1).fontSize} Inter`).catch(() => {}),
            new Promise((r) => setTimeout(r, 1500)),
          ])
        : Promise.resolve();
    fontReady
      .then(() => document.fonts && document.fonts.ready)
      .then(() => {
        if (!cancelled) build(true);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', start);
      window.removeEventListener('resize', onResize);
      h1.classList.remove('is-ready');
    };
  }, [text, cell, blastRadius, blastPower, canvasRef]);

  return (
    <>
      <h1 ref={h1Ref} className={className}>
        {text}
      </h1>
      {typeof document !== 'undefined' &&
        createPortal(
          <canvas ref={canvasRef} className="shatter-canvas" aria-hidden="true" />,
          document.body
        )}
    </>
  );
}
