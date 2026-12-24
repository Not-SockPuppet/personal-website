/* =====================================================================
   Solar system: a star and its planets, drawn on a canvas, with one real
   button on top of each body. site.js decides what each body stands for
   and what selecting it shows; this file only draws and reports clicks.

   - The planets are drawn here from the palette in css/style.css, so
     there are no image files to keep.
   - They stop while the pointer is over the system, so a planet is easy
     to click, and while motion is paused or "reduce motion" is on.
   - Nothing is drawn while the system is off screen or the tab is hidden.
   site.js starts it with window.SYSTEM.create({ ... }).
   ===================================================================== */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var root = document.documentElement;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c, a) {
    return 'rgba(' + Math.round(clamp(c[0], 0, 1) * 255) + ',' + Math.round(clamp(c[1], 0, 1) * 255) + ',' +
           Math.round(clamp(c[2], 0, 1) * 255) + ',' + (a == null ? 1 : a) + ')';
  }
  // small repeatable random numbers, so every visit draws the same planets
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function readPalette() {
    var cs = getComputedStyle(root);
    function rgb(name, fallback) {
      var m = /^#([0-9a-f]{6})$/i.exec((cs.getPropertyValue(name) || '').trim());
      if (!m) return fallback;
      var n = parseInt(m[1], 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    return {
      ink: rgb('--ink', [0.03, 0.04, 0.05]), bone: rgb('--bone', [0.91, 0.93, 0.94]),
      faint: rgb('--bone-faint', [0.5, 0.55, 0.58]), accent: rgb('--accent', [0.55, 0.8, 0.96]),
      hot: rgb('--hot', [1, 0.42, 0.3]), alt: rgb('--alt', [0.65, 0.77, 0.63]), deep: rgb('--deep', [0.17, 0.34, 0.46])
    };
  }

  // The planets, from the innermost outward. r is the radius in pixels when the system
  // is about 480 pixels wide. With more sections than entries, the list starts again.
  var KINDS = [
    { r: 5.0,  kind: 'rock',  tilt: 0.1,  col: function (P) { return mix(P.faint, P.bone, 0.25); } },
    { r: 7.5,  kind: 'cloud', tilt: -0.3, col: function (P) { return mix(P.alt, P.bone, 0.15); } },
    { r: 8.0,  kind: 'ocean', tilt: 0.4,  col: function (P) { return mix(P.accent, P.deep, 0.3); } },
    { r: 6.0,  kind: 'rock',  tilt: 0.43, col: function (P) { return mix(P.hot, P.ink, 0.18); } },
    { r: 15.0, kind: 'gas',   tilt: 0.06, col: function (P) { return mix(P.bone, P.hot, 0.3); } },
    { r: 12.0, kind: 'gas',   tilt: -0.38, ring: true, col: function (P) { return mix(P.alt, P.bone, 0.45); } },
    { r: 10.0, kind: 'ice',   tilt: 1.2,  col: function (P) { return mix(P.accent, P.bone, 0.3); } },
    { r: 9.0,  kind: 'ice',   tilt: 0.48, col: function (P) { return mix(P.deep, P.accent, 0.4); } }
  ];

  var TW = 256, TH = 64;        // surface texture: TW across one full turn, plus half again so it can scroll

  function texture(kind, base, P, seed) {
    var c = document.createElement('canvas');
    c.width = TW + TW / 2; c.height = TH;
    var g = c.getContext('2d'), rnd = rng(seed);
    var light = mix(base, [1, 1, 1], 0.5), dark = mix(base, P.ink, 0.62);
    g.fillStyle = css(base); g.fillRect(0, 0, c.width, TH);
    function blot(x, y, rx, ry, col, a) {
      g.fillStyle = css(col, a);
      for (var k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(x + k * TW, y, rx, ry, 0, 0, TAU); g.fill(); }
    }
    var i;
    if (kind === 'gas' || kind === 'ice') {
      // bands, then a few long storms
      var y = 0, soft = kind === 'ice' ? 0.4 : 0.85;
      while (y < TH) {
        var bh = 3 + rnd() * 9;
        g.fillStyle = css(rnd() < 0.5 ? mix(base, dark, rnd() * 0.6) : mix(base, light, rnd() * 0.55), soft);
        g.fillRect(0, y, c.width, bh);
        y += bh;
      }
      for (i = 0; i < 6; i++) blot(rnd() * TW, 8 + rnd() * (TH - 16), 8 + rnd() * 20, 1.5 + rnd() * 3, rnd() < 0.5 ? light : dark, 0.35);
    } else {
      var land = kind === 'ocean' ? mix(P.alt, base, 0.25) : dark;
      for (i = 0; i < 34; i++) {
        blot(rnd() * TW, rnd() * TH, 4 + rnd() * 18, 3 + rnd() * 8, rnd() < 0.55 ? land : light, 0.22 + rnd() * 0.34);
      }
      if (kind !== 'rock') for (i = 0; i < 9; i++) blot(rnd() * TW, rnd() * TH, 18 + rnd() * 30, 1.5 + rnd() * 2.5, [1, 1, 1], 0.32);
    }
    g.drawImage(c, 0, 0, TW / 2, TH, TW, 0, TW / 2, TH);   // repeat the start, so the turn has no seam
    return c;
  }

  function create(o) {
    var stage = o.stage, canvas = o.canvas, layer = o.layer, port = o.port || null;
    var items = o.items || [], n = items.length;
    if (!stage || !canvas || !layer || !n) return null;
    var g = canvas.getContext('2d'), pg = port ? port.getContext('2d') : null;
    if (!g) return null;

    var reduce = !!o.reduce, fine = !!o.fine;
    var P = readPalette();
    var bodies = [], btns = [];
    var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, tilt = 0.6, sunR = 20, small = false;
    var sel = 0, hov = -1, T = 0, spin = 0, flow = 1, flowT = 1;
    var visible = false, paused = false, running = false, dirty = true, last = 0, held = false;

    items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sys-b' + (i ? '' : ' is-sun');
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('data-i', i);
      b.setAttribute('data-trk', it.label);
      var s = document.createElement('span'); s.textContent = it.label;
      b.appendChild(s); layer.appendChild(b);
      btns.push(b);
      var k = i ? KINDS[(i - 1) % KINDS.length] : null;
      bodies.push({ i: i, k: k, a: 0, r: 0, th0: 0.6 + i * 2.39996, w: 0, x: 0, y: 0, d: 0, rr: 0, left: null, tex: null, base: null });
    });

    function paint() {
      P = readPalette();
      bodies.forEach(function (b) {
        if (!b.k) return;
        b.base = b.k.col(P);
        b.tex = texture(b.k.kind, b.base, P, 977 + b.i * 131);
      });
      dirty = true;
    }

    function layout() {
      W = stage.clientWidth; H = stage.clientHeight;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      small = W < 560;
      stage.classList.toggle('is-small', small);
      var mx = small ? 14 : Math.min(100, W * 0.125), my = small ? 14 : 28;
      cx = W / 2; cy = H / 2;
      R = Math.max(60, W / 2 - mx);
      tilt = clamp((H / 2 - my) / R, 0.3, 1);
      var sc = clamp(R / 240, 0.62, 1.35);
      sunR = Math.max(13, 24 * sc);
      var a1 = sunR + Math.max(20, 34 * sc);
      bodies.forEach(function (b) {
        var hit;
        if (!b.k) { b.r = sunR; hit = fine ? Math.max(32, sunR * 2 + 8) : Math.max(44, sunR * 2); }
        else {
          b.a = n > 2 ? a1 + (R - a1) * (b.i - 1) / (n - 2) : (a1 + R) / 2;
          b.r = Math.max(3.5, b.k.r * sc);
          b.w = TAU / (38 * Math.pow(b.a / a1, 1.25));           // inner planets go round faster
          hit = fine ? Math.max(28, b.r * 2 + 14) : 44;
        }
        btns[b.i].style.setProperty('--hit', hit.toFixed(0) + 'px');
        btns[b.i].style.setProperty('--r', b.r.toFixed(1) + 'px');
        b.left = null;
      });
      if (port && pg) {
        var pw = port.clientWidth || 96;
        port.width = Math.round(pw * dpr); port.height = Math.round(pw * dpr);
      }
      dirty = true;
    }

    function drawBody(c, b, x, y, r, lx, ly, turn) {
      c.save();
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
      var sx = ((turn % TW) + TW) % TW;
      c.translate(x, y); c.rotate(b.k.tilt);
      c.drawImage(b.tex, sx, 0, TW / 2, TH, -r * 1.05, -r * 1.05, r * 2.1, r * 2.1);
      c.rotate(-b.k.tilt); c.translate(-x, -y);
      // day and night: bright toward the star, dark on the far side
      var gx = x + lx * r * 0.6, gy = y + ly * r * 0.6;
      var sh = c.createRadialGradient(gx, gy, r * 0.05, gx, gy, r * 1.75);
      sh.addColorStop(0, 'rgba(255,255,255,.30)');
      sh.addColorStop(0.3, 'rgba(255,255,255,0)');
      sh.addColorStop(0.55, 'rgba(0,0,0,.30)');
      sh.addColorStop(1, 'rgba(0,0,0,.95)');
      c.fillStyle = sh; c.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
      c.restore();
      c.beginPath(); c.arc(x, y, r + 0.5, 0, TAU);
      c.strokeStyle = css(mix(b.base, [1, 1, 1], 0.4), 0.3); c.lineWidth = 1; c.stroke();
    }

    function drawRing(c, b, x, y, r, front) {
      var a0 = front ? 0 : Math.PI, a1 = front ? Math.PI : TAU;
      c.save(); c.translate(x, y); c.rotate(-0.36);
      c.lineCap = 'butt';
      c.beginPath(); c.ellipse(0, 0, r * 1.9, r * 0.6, 0, a0, a1);
      c.strokeStyle = css(mix(b.base, P.bone, 0.4), 0.5); c.lineWidth = Math.max(1.5, r * 0.3); c.stroke();
      c.beginPath(); c.ellipse(0, 0, r * 1.48, r * 0.47, 0, a0, a1);
      c.strokeStyle = css(mix(b.base, P.ink, 0.3), 0.55); c.lineWidth = Math.max(1, r * 0.14); c.stroke();
      c.restore();
    }

    function drawSun(c, x, y, r, reach) {
      reach = reach || 5.2;
      c.save();
      c.globalCompositeOperation = 'lighter';
      var gl = c.createRadialGradient(x, y, r * 0.5, x, y, r * reach);
      gl.addColorStop(0, css(P.hot, 0.5));
      gl.addColorStop(0.3, css(P.hot, 0.13));
      gl.addColorStop(1, css(P.hot, 0));
      c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * reach, 0, TAU); c.fill();
      c.restore();
      var core = c.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.05, x, y, r);
      core.addColorStop(0, '#fff');
      core.addColorStop(0.55, css(mix(P.bone, P.hot, 0.25)));
      core.addColorStop(1, css(mix(P.hot, P.bone, 0.15)));
      c.fillStyle = core; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }

    function one(b) {
      if (b.k.ring) drawRing(g, b, b.x, b.y, b.rr, false);
      var dx = cx - b.x, dy = (cy - b.y) / tilt, dl = Math.sqrt(dx * dx + dy * dy) || 1;
      drawBody(g, b, b.x, b.y, b.rr, dx / dl, dy / dl, spin * (14 + (b.i * 7) % 11));
      if (b.k.ring) drawRing(g, b, b.x, b.y, b.rr, true);
    }

    function mark(b, col, gap) {
      // four short arcs around a body, like the corners of the tracking brackets
      var r = (b.k ? b.rr * (b.k.ring ? 2.05 : 1) : b.r) + gap;
      g.strokeStyle = col; g.lineWidth = 1.5;
      for (var q = 0; q < 4; q++) {
        g.beginPath(); g.arc(b.x, b.y, r, q * Math.PI / 2 + 0.42, (q + 1) * Math.PI / 2 - 0.42); g.stroke();
      }
    }

    function draw() {
      if (!W) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      // chart lines: two axes through the star, and bearing ticks just outside the last orbit
      g.strokeStyle = css(P.bone, 0.07); g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx - R - 12, cy); g.lineTo(cx + R + 12, cy);
      g.moveTo(cx, cy - R * tilt - 12); g.lineTo(cx, cy + R * tilt + 12); g.stroke();
      g.strokeStyle = css(P.bone, 0.22);
      g.beginPath();
      for (var k = 0; k < 36; k++) {
        var ta = k * TAU / 36, l0 = R + 7, l1 = R + (k % 3 ? 10 : 14);
        g.moveTo(cx + Math.cos(ta) * l0, cy + Math.sin(ta) * l0 * tilt);
        g.lineTo(cx + Math.cos(ta) * l1, cy + Math.sin(ta) * l1 * tilt);
      }
      g.stroke();

      // orbits, and where each planet is on its orbit
      var front = [], back = [], i, b;
      for (i = 1; i < n; i++) {
        b = bodies[i];
        g.beginPath(); g.ellipse(cx, cy, b.a, b.a * tilt, 0, 0, TAU);
        g.strokeStyle = i === sel ? css(P.hot, 0.6) : i === hov ? css(P.accent, 0.65) : css(P.bone, 0.13);
        g.lineWidth = 1; g.stroke();
        var th = b.th0 - T * b.w, sn = Math.sin(th);
        b.x = cx + Math.cos(th) * b.a; b.y = cy + sn * b.a * tilt; b.d = sn;
        b.rr = b.r * (1 + 0.14 * sn * (1 - tilt));               // slightly larger when nearer
        (sn < 0 ? back : front).push(b);
      }
      bodies[0].x = cx; bodies[0].y = cy;
      back.sort(function (p, q) { return p.d - q.d; });
      front.sort(function (p, q) { return p.d - q.d; });
      back.forEach(one);
      drawSun(g, cx, cy, sunR);
      front.forEach(one);

      if (hov >= 0 && hov !== sel) mark(bodies[hov], css(P.accent, 0.85), 5);
      mark(bodies[sel], css(P.hot, 0.95), 5);

      // the buttons follow the bodies
      for (i = 0; i < n; i++) {
        b = bodies[i];
        btns[i].style.transform = 'translate3d(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px,0)';
        if (!i) continue;
        btns[i].style.zIndex = String(10 + Math.round((b.d + 1) * 20));
        var left = b.left === null ? b.x < cx : (b.left ? b.x < cx + 6 : b.x < cx - 6);   // label swaps sides at the middle
        if (left !== b.left) { btns[i].classList.toggle('is-left', left); b.left = left; }
      }

      // a larger view of the selected body, next to its description
      if (pg) {
        var pw = port.width / dpr;
        pg.setTransform(dpr, 0, 0, dpr, 0, 0);
        pg.clearRect(0, 0, pw, pw);
        var sb = bodies[sel];
        if (!sb.k) drawSunPort(pw);
        else {
          var pr = pw * (sb.k.ring ? 0.25 : 0.4);
          if (sb.k.ring) drawRing(pg, sb, pw / 2, pw / 2, pr, false);
          drawBody(pg, sb, pw / 2, pw / 2, pr, -0.62, -0.5, spin * (14 + (sb.i * 7) % 11) * 0.5);
          if (sb.k.ring) drawRing(pg, sb, pw / 2, pw / 2, pr, true);
        }
      }
    }
    function drawSunPort(pw) { drawSun(pg, pw / 2, pw / 2, pw * 0.21, 2.35); }

    function still() { return reduce || paused; }
    function loop(now) {
      if (!visible || document.hidden) { running = false; return; }
      requestAnimationFrame(loop);
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      var target = still() ? 0 : flowT;
      flow += (target - flow) * (1 - Math.exp(-dt * 5));
      if (Math.abs(target - flow) < 0.002) flow = target;
      if (!still()) spin += dt;
      T += dt * flow;
      if (still() && !dirty) return;
      draw(); dirty = false;
    }
    function wake() {
      if (running || !visible || document.hidden) return;
      running = true; last = performance.now();
      requestAnimationFrame(loop);
    }

    function select(i, silent) {
      i = clamp(i | 0, 0, n - 1);
      sel = i;
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      dirty = true; wake();
      if (!silent && o.onSelect) o.onSelect(i);
    }

    // Which body is nearest to a point on the stage, within reach. On a phone the planets
    // are closer together than a fingertip, so the nearest one wins.
    function nearest(px, py, reach) {
      var best = -1, bd = 1e9;
      for (var i = 0; i < n; i++) {
        var b = bodies[i], d = Math.sqrt((b.x - px) * (b.x - px) + (b.y - py) * (b.y - py)) - (b.k ? b.rr : b.r);
        if (d < bd) { bd = d; best = i; }
      }
      return bd <= reach ? best : -1;
    }

    layer.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.sys-b'); if (!b) return;
      var i = +b.getAttribute('data-i');
      if (e.detail && (e.clientX || e.clientY)) {             // a real pointer click, not the keyboard
        var rc = stage.getBoundingClientRect();
        var near = nearest(e.clientX - rc.left, e.clientY - rc.top, 24);
        if (near >= 0) i = near;
      }
      select(i);
    });
    function setHov(i) { if (i !== hov) { hov = i; dirty = true; wake(); } }
    layer.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var b = e.target.closest && e.target.closest('.sys-b');
      setHov(b ? +b.getAttribute('data-i') : -1);
    });
    layer.addEventListener('pointerout', function (e) { if (e.pointerType !== 'touch') setHov(-1); });
    layer.addEventListener('focusin', function (e) {
      var b = e.target.closest && e.target.closest('.sys-b'), fv = false;
      try { fv = !!b && b.matches(':focus-visible'); } catch (err) { fv = false; }
      if (fv) { setHov(+b.getAttribute('data-i')); held = true; flowT = 0; }
    });
    layer.addEventListener('focusout', function () { if (held) { held = false; flowT = 1; setHov(-1); } });
    // the planets hold still while the mouse is over the system
    stage.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') flowT = 0; });
    stage.addEventListener('pointerleave', function () { if (!held) flowT = 1; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;
        if (visible) wake();
      }, { rootMargin: '120px 0px' }).observe(stage);
    } else { visible = true; }
    document.addEventListener('visibilitychange', wake);
    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); wake(); }).observe(stage);
    else window.addEventListener('resize', function () { layout(); wake(); });

    paint();
    layout();
    select(0, true);
    wake();

    return {
      count: n,
      select: select,
      selected: function () { return sel; },
      setPaused: function (v) { paused = !!v; dirty = true; wake(); },
      readPalette: function () { paint(); wake(); }
    };
  }

  window.SYSTEM = { create: create };
})();
