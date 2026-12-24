/* Click asteroids and target practice.

   A click (or, on a touch screen, a tap) on an empty part of the page throws an
   asteroid at that spot. It flies in, breaks up, and leaves cracks across the screen
   that fade away after a few seconds. There are three asteroids. Once all three are
   thrown there is a four-second wait before they come back. js/site.js shows how
   many are left, from the numbers this file exposes: in the reticle with a mouse, and
   in the bottom corner on a touch screen.

   A click on a link or a button does what it always did and throws nothing. On a
   touch screen a swipe to scroll throws nothing either: only a short tap does.

   Target practice: now and then a target drifts across the screen. An asteroid takes
   half a second to arrive, so the target has to be led: the small cross ahead of it
   marks where it will be when an asteroid thrown now lands. Hits and throws are
   counted, and the totals are saved in this browser (nowhere else).

   Nothing here needs editing. Turn the asteroids off with  clickAsteroids: false
   and the targets with  targetPractice: false  in content.js. Both are off when
   motion is reduced and while motion is paused.

   Exposes window.IMPACT = { on, max, ammo, empty, reload, left, dudAt, paused,
   targets, target, hits, shots, allHits, allShots, scoreAt,
   read(), fire(x, y), clearSaved(), setPaused(v), readPalette() }.
   Call read() to bring the numbers up to date: "ammo" is how many are left, "empty"
   is true during the wait, "reload" runs 0 to 1 over the wait, "left" is the seconds
   remaining, and "dudAt" is the time of the last click made while empty. "target" is
   true while a target is on screen; "hits" and "shots" count this visit's throws at
   targets, "allHits" and "allShots" every visit's. "rank" is how many of the "ranks"
   have been reached (0 to 4) and "next" the number of hits for the next one (0 at the cap). */
(function () {
  'use strict';

  var S = window.SITE || {};
  var MAXA = 3;           // asteroids before the wait
  var COOL = 4;           // seconds until they come back, counted from the last throw
  var FLY = 0.5;          // seconds an asteroid is in flight
  var HOLD = 1.3;         // seconds the cracks stay at full strength
  var FADE = 1.8;         // seconds they then take to fade
  var TGT_FIRST = 9;      // seconds after the page opens before the first target
  var TGT_GAP = [16, 28]; // seconds between targets, shortest and longest
  var TGT_R = 40;         // how close to the target's centre an asteroid must land, in pixels
  var TGT_NEXT = [6, 11]; // seconds until the next target after a hit
  var KEY = 'pw.targets'; // where the totals are saved in this browser
  // Ranks: the number of hits, counted over every visit, at which each one is reached.
  // Each is marked with a larger display than the one before. The last is the cap.
  var RANKS = [{ at: 5, name: 'Marksman' }, { at: 10, name: 'Sharpshooter' }, { at: 15, name: 'Expert' }, { at: 25, name: 'Distinguished' }];

  var api = window.IMPACT = {
    on: false, max: MAXA, ammo: MAXA, empty: false, reload: 1, left: 0, dudAt: -1e9, paused: false,
    targets: false, target: false, hits: 0, shots: 0, allHits: 0, allShots: 0, scoreAt: -1e9,
    ranks: RANKS, rank: 0, next: RANKS[0].at, celebrate: function () { return false; },
    read: function () { return api; }, fire: function () {}, clearSaved: function () {},
    setPaused: function () {}, readPalette: function () {}
  };

  if (S.clickAsteroids === false || window.REDUCE_MOTION) return;
  var root = document.documentElement;

  var cv = document.createElement('canvas');
  var c = cv.getContext ? cv.getContext('2d') : null;
  if (!c) return;
  cv.id = 'impact';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.display = 'none';                    // only shown while something is on it
  document.body.appendChild(cv);
  api.on = true;

  // a click on any of these does its own job and throws nothing
  var SKIP = 'a, button, input, textarea, select, label, summary, [role="button"], [role="dialog"], [contenteditable], .lb, .menu';

  var W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    if (W * H * dpr * dpr > 3.4e6) dpr = Math.sqrt(3.4e6 / (W * H));    // a ceiling for very large screens
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  var light = '#E9EEF0', ink = '#080B0E', hot = '#FF6A4D', mono = 'monospace';
  var GOOD = '#57D98A';                         // the green at the top of the speed bar
  function readPalette() {
    var cs = getComputedStyle(document.documentElement);
    light = (cs.getPropertyValue('--bone') || '').trim() || light;
    ink = (cs.getPropertyValue('--ink') || '').trim() || ink;
    hot = (cs.getPropertyValue('--hot') || '').trim() || hot;
    mono = (cs.getPropertyValue('--mono') || '').trim() || mono;
  }

  // ---- how many are left ----
  var ammo = MAXA, lastShot = -1e9;
  function sync(now) {
    if (ammo < MAXA && now - lastShot >= COOL * 1000) ammo = MAXA;
    api.ammo = ammo; api.empty = ammo === 0;
    api.reload = ammo < MAXA ? Math.min(1, (now - lastShot) / (COOL * 1000)) : 1;
    api.left = ammo < MAXA ? Math.max(0, COOL - (now - lastShot) / 1000) : 0;
  }
  api.read = function () { sync(performance.now()); return api; };

  var rocks = [], chunks = [], cracks = [], bursts = [], targets = [], notes = [];
  var rings = [], streaks = [], meteors = [], queue = [], banner = null;      // the displays for a new rank
  var raf = 0, last = 0, paused = false;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---- totals kept between visits ----
  (function () {
    try {
      var kept = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (kept && kept.h >= 0 && kept.s >= kept.h) { api.allHits = Math.floor(kept.h); api.allShots = Math.floor(kept.s); }
    } catch (e) {}
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ h: api.allHits, s: api.allShots })); } catch (e) {} }
  api.clearSaved = function () {
    api.hits = api.shots = api.allHits = api.allShots = 0; syncRank();
    try { localStorage.removeItem(KEY); } catch (e) {}
  };

  // an uneven outline, as points around a circle of radius 1
  function outline(nv, rough) {
    var pts = [], i;
    for (i = 0; i < nv; i++) {
      var a = (i + rnd(-0.3, 0.3)) / nv * 6.2832, r = 1 - Math.random() * rough;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    return pts;
  }
  function trace(pts) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
  }

  function throwRock(x, y) {
    // it comes in from above, from whichever side has more room
    var side = x < W / 2 ? 1 : -1, ang = -Math.PI / 2 + side * rnd(0.35, 1.1), far = rnd(380, 600);
    var craters = [], i;
    for (i = 0; i < 3; i++) craters.push({ x: rnd(-0.5, 0.5), y: rnd(-0.5, 0.5), r: rnd(0.12, 0.26) });
    rocks.push({
      sx: x + Math.cos(ang) * far, sy: y + Math.sin(ang) * far, x: x, y: y, t: 0,
      r: rnd(15, 20), pts: outline(11, 0.3), rot: rnd(0, 6.28), spin: (Math.random() < 0.5 ? -1 : 1) * rnd(5, 10), craters: craters
    });
  }

  // ---- targets ----
  var TARGETS = S.targetPractice !== false, tgtTimer = 0, tgtNo = 0;
  api.targets = TARGETS;
  function blocked() {                                  // not while something covers the page or nothing is moving
    return paused || document.hidden || !root.classList.contains('loaded') || root.classList.contains('intro') ||
      root.style.overflow === 'hidden';
  }
  function schedule(sec) {
    clearTimeout(tgtTimer);
    if (TARGETS) tgtTimer = setTimeout(spawn, sec * 1000);
  }
  function spawn() {
    if (blocked() || targets.length) { schedule(5); return; }
    var dir = Math.random() < 0.5 ? 1 : -1;
    targets.push({
      x: dir > 0 ? -34 : W + 34, y: 0, y0: H * rnd(0.22, 0.7), vx: dir * Math.max(70, Math.min(200, W / 7.5)),
      t: 0, amp: rnd(8, 22), ph: rnd(0, 6.28), no: ++tgtNo
    });
    api.target = true;
    wake();
  }
  function heightAt(tg, t) { return tg.y0 + tg.amp * Math.sin(tg.ph + t * 0.9); }
  function endTarget(sec) { targets.length = 0; api.target = false; schedule(sec); }
  function note(text, x, y, colour) {
    notes.push({ text: text, x: Math.max(60, Math.min(W - 60, x)), y: Math.max(50, y), t: 0, colour: colour });
    if (notes.length > 4) notes.shift();
  }
  function line2(x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function diamond(x, y, r) {
    c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.stroke();
  }
  function drawTarget(tg) {
    var a = Math.min(1, tg.t / 0.4), x = tg.x, y = tg.y, R = 13;
    // where it will be when an asteroid thrown now lands
    var lx = x + tg.vx * FLY, ly = heightAt(tg, tg.t + FLY), pass;
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    for (pass = 0; pass < 2; pass++) {                  // a dark line under each stroke, then the stroke
      c.strokeStyle = pass ? hot : ink; c.globalAlpha = a * (pass ? 0.95 : 0.55);
      var extra = pass ? 0 : 2;
      c.lineWidth = 1.5 + extra; diamond(x, y, R);
      c.lineWidth = 1 + extra;
      c.setLineDash([3, 4]); line2(x + (tg.vx > 0 ? R : -R), y, lx - (tg.vx > 0 ? 8 : -8), ly); c.setLineDash([]);
      c.lineWidth = 1.5 + extra; line2(lx - 5, ly, lx + 5, ly); line2(lx, ly - 5, lx, ly + 5);
    }
    c.globalAlpha = a; c.fillStyle = hot; c.beginPath(); c.arc(x, y, 2, 0, 6.2832); c.fill();
    c.font = '500 12px ' + mono; c.textAlign = 'center'; c.textBaseline = 'top';
    c.lineWidth = 3; c.strokeStyle = ink; c.globalAlpha = a * 0.7; c.strokeText('TGT ' + (tg.no < 10 ? '0' : '') + tg.no, x, y + R + 7);
    c.globalAlpha = a; c.fillText('TGT ' + (tg.no < 10 ? '0' : '') + tg.no, x, y + R + 7);
  }
  function hitTarget(tg, dx, dy) {
    var x = tg.x, y = tg.y, i;
    var before = api.rank;
    api.hits++; api.allHits++; api.scoreAt = performance.now(); syncRank(); save();
    bursts.push({ x: x, y: y, t: 0, good: true });
    for (i = 0; i < 4; i++) {                           // the four sides of the marker fly apart
      var a = i * 1.5708 + 0.7854;
      chunks.push({ x: x + Math.cos(a) * 7, y: y + Math.sin(a) * 7, vx: Math.cos(a) * rnd(120, 220) + tg.vx * 0.5, vy: Math.sin(a) * rnd(120, 220),
        t: 0, life: rnd(0.5, 0.8), r: 9, pts: null, seg: a + 1.5708, spin: rnd(-9, 9) });
    }
    for (i = 0; i < 22; i++) {
      var a2 = rnd(0, 6.2832), s2 = rnd(80, 380);
      chunks.push({ x: x, y: y, vx: Math.cos(a2) * s2 + dx * 90, vy: Math.sin(a2) * s2 + dy * 90, t: 0, life: rnd(0.3, 0.75), r: rnd(0.9, 1.9), pts: null, col: i % 3 ? hot : light });
    }
    note('HIT ' + api.allHits + (api.next ? '   NEXT RANK ' + api.next : ''), x, y - 34, GOOD);
    var up = api.rank > before;
    if (up) celebrate(api.rank, x, y);
    endTarget(rnd(TGT_NEXT[0], TGT_NEXT[1]) + (up ? 3 : 0));          // the next one comes sooner after a hit
  }

  /* ---- ranks ----
     Reaching each number of hits in RANKS is marked with a larger display than the one
     before: rings and sparks at the first, rays across the screen and every constellation
     lit at the second, a meteor shower at the third, and all of it with a run of bursts
     across the sky at the last. The name of the rank is shown across the screen. */
  function rankOf(h) { var n = 0; for (var i = 0; i < RANKS.length; i++) if (h >= RANKS[i].at) n = i + 1; return n; }
  function syncRank() {
    api.rank = rankOf(api.allHits);
    api.next = api.rank < RANKS.length ? RANKS[api.rank].at : 0;
  }
  function later(sec, fn) { queue.push({ t: sec, fn: fn }); }
  function sparks(x, y, n, speed, cols) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.2832), s = rnd(speed * 0.25, speed);
      chunks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rnd(0.5, 1.15), r: rnd(1, 2.3), pts: null, col: cols[i % cols.length] });
    }
  }
  function celebrate(lv, x, y) {
    var R = RANKS[lv - 1], far = Math.sqrt(W * W + H * H), i, n;
    banner = { t: 0, life: 3 + lv * 0.35, lv: lv, name: R.name.toUpperCase(), sub: 'RANK ' + lv + ' OF ' + RANKS.length + '   ' + R.at + ' HITS' };
    // every rank: rings spreading from the hit, and a large burst of sparks
    for (i = 0; i < 1 + lv; i++) rings.push({ x: x, y: y, t: -i * 0.16, life: 1.1 + lv * 0.12, max: far * (0.26 + 0.11 * lv), col: i % 2 ? light : GOOD });
    sparks(x, y, 40 + lv * 20, 300 + lv * 90, [GOOD, light, hot]);
    if (lv >= 2) {                                      // rays out to the edges, and the constellations light up
      n = 8 + lv * 4;
      for (i = 0; i < n; i++) streaks.push({ x: x, y: y, a: i / n * 6.2832 + rnd(-0.09, 0.09), len: far * rnd(0.35, 0.8), t: -rnd(0, 0.2), life: rnd(1.1, 1.7) });
      if (window.FIELD && window.FIELD.flare) window.FIELD.flare(2.5 + lv);
    }
    if (lv >= 3) {                                      // a meteor shower from one side
      var dir = x < W / 2 ? 1 : -1, spread = lv === 3 ? 1.7 : 3;
      n = lv === 3 ? 14 : 30;
      for (i = 0; i < n; i++) {
        meteors.push({
          x: dir > 0 ? rnd(-0.55 * W, 0.7 * W) : rnd(0.3 * W, 1.55 * W), y: rnd(-140, -30), vx: dir * rnd(520, 840), vy: rnd(300, 470),
          t: -rnd(0, spread), r: rnd(3.5, 7.5), pts: outline(7, 0.3), craters: [], rot: rnd(0, 6.28), spin: rnd(-8, 8)
        });
      }
    }
    if (lv >= 4) {                                      // a run of bursts across the sky, under three a second
      var cols = [GOOD, hot, light];
      for (i = 0; i < 7; i++) (function (j) {
        later(0.4 + j * 0.38, function () {
          var bx = W * rnd(0.12, 0.88), by = H * rnd(0.14, 0.62), col = cols[j % cols.length];
          rings.push({ x: bx, y: by, t: 0, life: 0.9, max: rnd(90, 170), col: col });
          sparks(bx, by, 46, 340, [col, light]);
        });
      })(i);
    }
    wake();
  }
  // plays the display for a rank without changing the score (the console's "rank 3")
  api.celebrate = function (lv) {
    lv = Math.max(1, Math.min(RANKS.length, Math.round(+lv) || 1));
    if (paused || blocked()) return false;
    celebrate(lv, W / 2, H * 0.46);
    return true;
  };
  function drawBanner(dt) {
    banner.t += dt;
    var bt = banner.t, bl = banner.life;
    if (bt >= bl) { banner = null; return; }
    var a = Math.min(1, bt / 0.22) * (bt > bl - 0.6 ? (bl - bt) / 0.6 : 1);
    var big = Math.max(24, Math.min(54, W * 0.062)), by = Math.max(120, H * 0.27);
    var open = Math.pow(Math.max(0, 1 - bt / 0.35), 2);                 // the brackets close in as it arrives
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineCap = 'butt';
    if ('letterSpacing' in c) c.letterSpacing = '0.14em';
    c.font = '600 ' + (big * (1 + 0.22 * open)).toFixed(1) + 'px ' + mono;
    var w = Math.min(W - 44, c.measureText(banner.name).width);
    // a dark plate behind it, so it reads over whatever is on the page
    var pw = Math.min(W / 2 - 10, w / 2 + 26), ph = big * 0.5 + 46;
    c.globalAlpha = a * 0.72; c.fillStyle = ink; c.fillRect(W / 2 - pw, by - ph, pw * 2, ph * 2);
    c.globalAlpha = a * 0.75; c.lineWidth = 7; c.strokeStyle = ink; c.strokeText(banner.name, W / 2, by, W - 44);
    c.globalAlpha = a; c.fillStyle = GOOD; c.fillText(banner.name, W / 2, by, W - 44);
    c.font = '500 12px ' + mono;
    c.globalAlpha = a * 0.75; c.lineWidth = 4; c.strokeText(banner.sub, W / 2, by - big * 0.5 - 22);
    c.globalAlpha = a; c.fillStyle = light; c.fillText(banner.sub, W / 2, by - big * 0.5 - 22);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    // one small diamond for each rank, filled up to this one
    var i, px = W / 2 - (RANKS.length - 1) * 11, py = by + big * 0.5 + 24;
    for (i = 0; i < RANKS.length; i++) {
      c.beginPath(); c.moveTo(px + i * 22, py - 5); c.lineTo(px + i * 22 + 5, py); c.lineTo(px + i * 22, py + 5); c.lineTo(px + i * 22 - 5, py); c.closePath();
      c.lineWidth = 1.5; c.strokeStyle = GOOD; c.fillStyle = GOOD; c.globalAlpha = a;
      if (i < banner.lv) c.fill();
      c.stroke();
    }
    // corner brackets around it
    var hx = Math.min(W / 2 - 10, w / 2 + 26 + open * 60), hy = big * 0.5 + 46 + open * 30, L = 14, sx, sy;
    c.lineWidth = 1.5; c.strokeStyle = light; c.globalAlpha = a * 0.9;
    for (sx = -1; sx <= 1; sx += 2) for (sy = -1; sy <= 1; sy += 2) {
      c.beginPath(); c.moveTo(W / 2 + sx * (hx - L), by + sy * hy); c.lineTo(W / 2 + sx * hx, by + sy * hy); c.lineTo(W / 2 + sx * hx, by + sy * (hy - L)); c.stroke();
    }
    c.lineCap = 'round';
  }

  function drawRock(x, y, r, rot, k, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y); c.rotate(rot); c.scale(r, r);
    trace(k.pts); c.fillStyle = '#7A7168'; c.fill();
    if (alpha > 0.5) {
      c.save(); c.clip(); c.rotate(-rot);               // the light stays put while the rock turns
      c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.arc(0.5, 0.55, 1.05, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,240,215,.26)'; c.beginPath(); c.arc(-0.55, -0.6, 0.8, 0, 6.2832); c.fill();
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.28)';
      for (var i = 0; i < k.craters.length; i++) { var q = k.craters[i]; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 6.2832); c.fill(); }
      trace(k.pts); c.lineWidth = 1.3 / r; c.strokeStyle = '#27221E'; c.stroke();
    }
    c.restore();
  }

  // ---- cracks ----
  function along(m, d) {                                // the point a given distance out along a main crack
    var ds = m.d, p = m.p, i;
    if (d >= ds[ds.length - 1]) return null;
    for (i = 1; i < ds.length; i++) {
      if (ds[i] >= d) {
        var f = (d - ds[i - 1]) / (ds[i] - ds[i - 1]);
        return [p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * f, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * f];
      }
    }
    return null;
  }
  function makeCracks(x, y) {
    var lines = [], mains = [], nMain = 8 + Math.floor(Math.random() * 4), a0 = rnd(0, 6.2832), far = 0, i;
    for (i = 0; i < nMain; i++) {
      var ang = a0 + i / nMain * 6.2832 + rnd(-0.25, 0.25), len = 70 + Math.random() * Math.random() * 240;
      var px = x + Math.cos(ang) * 4, py = y + Math.sin(ang) * 4, d = 4, p = [px, py], ds = [4];
      while (d < len) {
        var seg = rnd(12, 34); ang += rnd(-0.21, 0.21);
        px += Math.cos(ang) * seg; py += Math.sin(ang) * seg; d += seg;
        p.push(px, py); ds.push(d);
        if (d > 22 && Math.random() < 0.3) {            // a short crack splitting off to one side
          var ba = ang + (Math.random() < 0.5 ? -1 : 1) * rnd(0.45, 1.05), bl = rnd(16, 52), bx = px, by = py, bp = [bx, by], k;
          for (k = 0; k < 3; k++) { ba += rnd(-0.3, 0.3); bx += Math.cos(ba) * bl / 3; by += Math.sin(ba) * bl / 3; bp.push(bx, by); }
          lines.push({ p: bp, w: 1, d0: d, len: bl, taper: false });
        }
      }
      mains.push({ p: p, d: ds });
      lines.push({ p: p, w: 1.8, d0: 0, len: d, taper: true });
      if (d > far) far = d;
    }
    // short cracks that join neighbouring main cracks, in rough rings round the hit
    [rnd(18, 30), rnd(46, 72), rnd(92, 130)].forEach(function (R) {
      for (var j = 0; j < nMain; j++) {
        if (Math.random() < 0.28) continue;
        var A = along(mains[j], R * rnd(0.85, 1.15)), B = along(mains[(j + 1) % nMain], R * rnd(0.85, 1.15));
        if (!A || !B) continue;
        var mx = x + ((A[0] + B[0]) / 2 - x) * rnd(0.86, 0.98), my = y + ((A[1] + B[1]) / 2 - y) * rnd(0.86, 0.98);
        lines.push({ p: [A[0], A[1], mx, my, B[0], B[1]], w: 1, d0: R, len: 30, taper: false });
      }
    });
    // the area the cracks cover, for the saved picture
    var x0 = x - 50, y0 = y - 50, x1 = x + 50, y1 = y + 50;
    lines.forEach(function (ln) {
      for (var q = 0; q < ln.p.length; q += 2) {
        if (ln.p[q] < x0) x0 = ln.p[q]; if (ln.p[q] > x1) x1 = ln.p[q];
        if (ln.p[q + 1] < y0) y0 = ln.p[q + 1]; if (ln.p[q + 1] > y1) y1 = ln.p[q + 1];
      }
    });
    return { x: x, y: y, t: 0, lines: lines, far: far, bx: Math.floor(x0 - 4), by: Math.floor(y0 - 4), bw: Math.ceil(x1 - x0 + 8), bh: Math.ceil(y1 - y0 + 8), img: null };
  }

  function strokeLines(c, cr, reach, ox, oy, extra) {
    for (var i = 0; i < cr.lines.length; i++) {
      var ln = cr.lines[i], p = ln.p, n = p.length / 2 - 1, k;
      if (ln.d0 > reach) continue;
      var show = Math.min(n, Math.ceil(n * Math.min(1, (reach - ln.d0) / ln.len)));
      if (ln.taper) {
        for (k = 0; k < show; k++) {                    // a main crack thins toward its end
          c.lineWidth = ln.w * (1 - 0.62 * k / n) + extra;
          c.beginPath(); c.moveTo(p[k * 2] + ox, p[k * 2 + 1] + oy); c.lineTo(p[k * 2 + 2] + ox, p[k * 2 + 3] + oy); c.stroke();
        }
      } else {
        c.lineWidth = ln.w + extra;
        c.beginPath(); c.moveTo(p[0] + ox, p[1] + oy);
        for (k = 1; k <= show; k++) c.lineTo(p[k * 2] + ox, p[k * 2 + 1] + oy);
        c.stroke();
      }
    }
  }

  // one set of cracks: a pale haze at the hit, a dark line under each crack, then the crack
  function paint(c, cr, reach) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    var hz = c.createRadialGradient(cr.x, cr.y, 0, cr.x, cr.y, 46);
    hz.addColorStop(0, 'rgba(255,255,255,.2)'); hz.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 1; c.fillStyle = hz; c.fillRect(cr.x - 46, cr.y - 46, 92, 92);
    c.globalAlpha = 0.6; c.strokeStyle = ink; strokeLines(c, cr, reach, 1, 1.2, 1.4);
    c.globalAlpha = 0.9; c.strokeStyle = light; strokeLines(c, cr, reach, 0, 0, 0);
    c.globalAlpha = 1;
  }
  /* Drawing every crack line again each frame was slow with three sets on screen.
     Once a set has finished spreading it does not change, so it is drawn once onto
     its own small canvas and that picture is stamped (and faded) from then on. */
  function keep(cr) {
    var s = document.createElement('canvas'), g;
    s.width = Math.max(1, Math.round(cr.bw * dpr)); s.height = Math.max(1, Math.round(cr.bh * dpr));
    g = s.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, -cr.bx * dpr, -cr.by * dpr);
    paint(g, cr, cr.far + 20);
    cr.img = s;
  }

  function impact(k) {
    var x = k.x, y = k.y, dx = x - k.sx, dy = y - k.sy, dl = Math.sqrt(dx * dx + dy * dy) || 1, i;
    dx /= dl; dy /= dl;
    // on a target: the asteroid breaks on it and never reaches the screen, so there are no cracks
    var tg = targets[0], onTarget = !!tg && (x - tg.x) * (x - tg.x) + (y - tg.y) * (y - tg.y) <= TGT_R * TGT_R;
    if (onTarget) hitTarget(tg, dx, dy);
    else {
      cracks.push(makeCracks(x, y));
      if (cracks.length > 5) cracks.shift();
      bursts.push({ x: x, y: y, t: 0 });
    }
    for (i = 0; i < 12; i++) {                           // the rock breaks into pieces
      var a = rnd(0, 6.2832), sp = rnd(110, 430);
      chunks.push({
        x: x, y: y, vx: Math.cos(a) * sp + dx * 130, vy: Math.sin(a) * sp + dy * 130, t: 0, life: rnd(0.45, 0.95),
        r: rnd(1.6, i < 4 ? 6.5 : 3.6), pts: outline(5, 0.4), rot: rnd(0, 6.28), spin: rnd(-14, 14), craters: []
      });
    }
    for (i = 0; i < 18; i++) {                           // dust
      var a2 = rnd(0, 6.2832), s2 = rnd(50, 300);
      chunks.push({ x: x, y: y, vx: Math.cos(a2) * s2, vy: Math.sin(a2) * s2, t: 0, life: rnd(0.3, 0.7), r: rnd(0.8, 1.6), pts: null });
    }
    // the background jolts for a moment
    var bg = document.getElementById('field');
    if (bg && bg.animate && !onTarget) {
      bg.animate([
        { transform: 'translate(' + (dx * 6).toFixed(1) + 'px,' + (dy * 6).toFixed(1) + 'px)' },
        { transform: 'translate(' + (-dx * 4).toFixed(1) + 'px,' + (-dy * 4).toFixed(1) + 'px)' },
        { transform: 'translate(' + (dx * 2).toFixed(1) + 'px,' + (dy * 2).toFixed(1) + 'px)' },
        { transform: 'none' }
      ], { duration: 260, easing: 'ease-out' });
    }
  }

  function wake() {
    if (raf || paused || document.hidden) return;
    cv.style.display = '';
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; rocks.length = 0; chunks.length = 0; cracks.length = 0; bursts.length = 0; notes.length = 0;
    rings.length = 0; streaks.length = 0; meteors.length = 0; queue.length = 0; banner = null;
    if (targets.length) endTarget(rnd(6, 10));
    c.clearRect(0, 0, W, H);
    cv.style.display = 'none';
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, Math.max(1 / 240, (now - last) / 1000)); last = now;
    var i, k, u;
    c.clearRect(0, 0, W, H);
    c.lineCap = 'round'; c.lineJoin = 'round';

    // cracks: they spread out from the hit, hold, then fade
    for (i = cracks.length - 1; i >= 0; i--) {
      var cr = cracks[i]; cr.t += dt;
      if (cr.t >= HOLD + FADE) { cracks.splice(i, 1); continue; }
      if (cr.t < 0.17) { paint(c, cr, cr.t / 0.17 * (cr.far + 20)); continue; }
      if (!cr.img) keep(cr);
      c.globalAlpha = cr.t < HOLD ? 1 : 1 - (cr.t - HOLD) / FADE;
      c.drawImage(cr.img, cr.bx, cr.by, cr.bw, cr.bh);
    }
    c.lineCap = 'round'; c.lineJoin = 'round';

    // the flash and the ring at the moment of the hit
    for (i = bursts.length - 1; i >= 0; i--) {
      var b = bursts[i]; b.t += dt; u = b.t / 0.5;
      if (u >= 1) { bursts.splice(i, 1); continue; }
      if (u < 0.4) {
        var fr = 26 + u * 190, fl = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, fr), fa = Math.pow(1 - u / 0.4, 2) * 0.8;
        fl.addColorStop(0, 'rgba(255,246,225,' + fa.toFixed(3) + ')'); fl.addColorStop(1, 'rgba(255,200,140,0)');
        c.globalAlpha = 1; c.fillStyle = fl; c.fillRect(b.x - fr, b.y - fr, fr * 2, fr * 2);
      }
      c.globalAlpha = (1 - u) * 0.7; c.strokeStyle = b.good ? GOOD : light; c.lineWidth = 1 + (1 - u) * 2.5;
      c.beginPath(); c.arc(b.x, b.y, 10 + (1 - Math.pow(1 - u, 3)) * (b.good ? 70 : 110), 0, 6.2832); c.stroke();
    }

    // the target: it drifts across, and leaves at the far side if nothing hits it
    for (i = targets.length - 1; i >= 0; i--) {
      var tg = targets[i]; tg.t += dt;
      tg.x += tg.vx * dt; tg.y = heightAt(tg, tg.t);
      if (tg.x < -60 || tg.x > W + 60 || blocked()) { endTarget(rnd(TGT_GAP[0], TGT_GAP[1])); continue; }
      drawTarget(tg);
    }
    c.lineCap = 'round'; c.lineJoin = 'round';

    // rank displays: rings, rays, meteors and timed bursts
    for (i = queue.length - 1; i >= 0; i--) { queue[i].t -= dt; if (queue[i].t <= 0) { var qf = queue[i].fn; queue.splice(i, 1); qf(); } }
    for (i = rings.length - 1; i >= 0; i--) {
      var rg = rings[i]; rg.t += dt;
      if (rg.t < 0) continue;
      u = rg.t / rg.life;
      if (u >= 1) { rings.splice(i, 1); continue; }
      c.globalAlpha = (1 - u) * 0.8; c.strokeStyle = rg.col; c.lineWidth = 1 + (1 - u) * 3;
      c.beginPath(); c.arc(rg.x, rg.y, 12 + (1 - Math.pow(1 - u, 3)) * rg.max, 0, 6.2832); c.stroke();
    }
    for (i = streaks.length - 1; i >= 0; i--) {
      var sk = streaks[i]; sk.t += dt;
      if (sk.t < 0) continue;
      u = sk.t / sk.life;
      if (u >= 1) { streaks.splice(i, 1); continue; }
      var hd = (1 - Math.pow(1 - u, 2.4)) * sk.len, tl = hd * (0.25 + 0.75 * u), ca = Math.cos(sk.a), sa = Math.sin(sk.a);
      c.globalAlpha = (1 - u) * 0.75; c.strokeStyle = light; c.lineWidth = 1.8;
      line2(sk.x + ca * (24 + tl), sk.y + sa * (24 + tl), sk.x + ca * (24 + hd), sk.y + sa * (24 + hd));
    }
    for (i = meteors.length - 1; i >= 0; i--) {
      var mt = meteors[i]; mt.t += dt;
      if (mt.t < 0) continue;
      mt.x += mt.vx * dt; mt.y += mt.vy * dt; mt.rot += mt.spin * dt;
      if (mt.y > H + 60 || mt.x < -0.7 * W || mt.x > 1.7 * W) { meteors.splice(i, 1); continue; }
      var tx = mt.x - mt.vx * 0.17, ty = mt.y - mt.vy * 0.17, tg2 = c.createLinearGradient(mt.x, mt.y, tx, ty);
      tg2.addColorStop(0, 'rgba(255,236,205,.75)'); tg2.addColorStop(1, 'rgba(255,200,140,0)');
      c.globalAlpha = 1; c.strokeStyle = tg2; c.lineWidth = mt.r * 0.9; line2(mt.x, mt.y, tx, ty);
      drawRock(mt.x, mt.y, mt.r, mt.rot, mt, 1);
    }
    c.lineCap = 'round'; c.lineJoin = 'round';

    // pieces and dust
    var drag = Math.exp(-dt * 2.4);
    for (i = chunks.length - 1; i >= 0; i--) {
      k = chunks[i]; k.t += dt;
      if (k.t >= k.life) { chunks.splice(i, 1); continue; }
      k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= drag; k.vy *= drag;
      u = 1 - k.t / k.life;
      if (k.pts) { k.rot += k.spin * dt; drawRock(k.x, k.y, k.r, k.rot, k, Math.min(1, u * 1.8)); }
      else if (k.seg != null) {                         // one side of a target that was hit
        k.seg += k.spin * dt;
        c.globalAlpha = u; c.strokeStyle = hot; c.lineWidth = 1.5;
        line2(k.x - Math.cos(k.seg) * k.r, k.y - Math.sin(k.seg) * k.r, k.x + Math.cos(k.seg) * k.r, k.y + Math.sin(k.seg) * k.r);
      }
      else { c.globalAlpha = u * 0.75; c.fillStyle = k.col || light; c.beginPath(); c.arc(k.x, k.y, k.r, 0, 6.2832); c.fill(); }
    }

    // asteroids in flight: they start large and close, and shrink as they fly at the screen
    for (i = rocks.length - 1; i >= 0; i--) {
      k = rocks[i]; k.t += dt; u = k.t / FLY;
      if (u >= 1) { rocks.splice(i, 1); impact(k); continue; }
      k.rot += k.spin * dt;
      for (var g = 3; g >= 0; g--) {                    // three faint copies behind it, then the rock
        var ug = Math.max(0, u - g * 0.055), e = Math.pow(ug, 1.7);
        drawRock(k.sx + (k.x - k.sx) * e, k.sy + (k.y - k.sy) * e, k.r * (2.3 - 1.3 * e), k.rot - g * 0.25, k, g ? 0.1 + 0.05 * (3 - g) : 1);
      }
    }

    // the count after a hit: it jumps in, rises and fades
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (i = notes.length - 1; i >= 0; i--) {
      var nt = notes[i]; nt.t += dt; u = nt.t / 1.3;
      if (u >= 1) { notes.splice(i, 1); continue; }
      c.font = '600 ' + (14 * (nt.t < 0.12 ? 1.4 - 0.4 * (nt.t / 0.12) : 1)).toFixed(1) + 'px ' + mono;
      var ny = nt.y - (1 - Math.pow(1 - u, 2.2)) * 26;
      c.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
      c.lineWidth = 4; c.strokeStyle = ink; c.strokeText(nt.text, nt.x, ny);
      c.fillStyle = nt.colour; c.fillText(nt.text, nt.x, ny);
    }
    if (banner) drawBanner(dt);
    c.globalAlpha = 1;

    if (!rocks.length && !chunks.length && !cracks.length && !bursts.length && !targets.length && !notes.length &&
        !rings.length && !streaks.length && !meteors.length && !queue.length && !banner) {
      c.clearRect(0, 0, W, H); cv.style.display = 'none'; return;
    }
    raf = requestAnimationFrame(frame);
  }

  function fire(x, y) {
    var now = performance.now();
    sync(now);
    if (ammo <= 0) { api.dudAt = now; return; }         // none left: the reticle shows the wait
    ammo--; lastShot = now;
    sync(now);
    if (targets.length) { api.shots++; api.allShots++; api.scoreAt = now; save(); }   // a throw while a target is up counts
    throwRock(x, y);
    wake();
  }
  // where to throw to hit the target that is up now, or null (used when testing)
  api.aim = function () {
    var tg = targets[0];
    return tg ? { x: tg.x + tg.vx * FLY, y: heightAt(tg, tg.t + FLY) } : null;
  };
  api.fire = function (x, y) {
    if (paused) return false;
    fire(x == null ? W * rnd(0.3, 0.7) : x, y == null ? H * rnd(0.3, 0.6) : y);
    return true;
  };

  /* A click is a press and release in the same spot, so dragging to select text throws
     nothing. On a touch screen it is a short tap with the finger staying put: a swipe to
     scroll, a long press and a pinch all throw nothing. */
  var down = null;
  window.addEventListener('pointerdown', function (e) {
    down = null;
    if (paused || e.isPrimary === false || (e.pointerType !== 'touch' && e.button !== 0)) return;
    if (root.classList.contains('intro')) return;
    var t = e.target;
    if (t && t.closest && t.closest(SKIP)) return;
    down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, touch: e.pointerType === 'touch', sy: window.scrollY };
  }, { passive: true });
  window.addEventListener('pointerup', function (e) {
    var d = down; down = null;
    if (!d || paused || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (dx * dx + dy * dy > (d.touch ? 100 : 36) || performance.now() - d.t > (d.touch ? 350 : 500)) return;
    if (Math.abs(window.scrollY - d.sy) > 2) return;    // the page moved under the finger
    fire(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener('pointercancel', function () { down = null; }, { passive: true });   // the browser took the touch over to scroll
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  window.addEventListener('resize', function () { size(); }, { passive: true });

  api.setPaused = function (v) { paused = !!v; api.paused = paused; if (paused) stop(); };
  api.readPalette = readPalette;

  size();
  readPalette();
  syncRank();
  schedule(TGT_FIRST);
})();
