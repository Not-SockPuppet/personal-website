/* Cursor boosters.

   On a mouse or trackpad, a rocket flame trails behind the pointer. The faster the
   pointer moves, the wider and longer the flame gets. It passes through five stages
   on the way up, and at each one there is a ring and a burst of sparks.
   A speed figure in "mph" goes with it: gains pop up beside the pointer ("+40 MPH"),
   and a new top speed is called out when the pointer stops. The fastest speed ever
   reached is saved in this browser (nowhere else), and beating it on a later visit
   is called out as a record.

   The speed bar and the mph figure under the reticle are drawn by js/site.js from
   the numbers this file exposes.

   Nothing here needs editing. Turn it off with  cursorBoosters: false  in content.js.
   It is off on touch screens, when motion is reduced, and while motion is paused.

   Exposes window.BOOST = { on, level, max, mph, fill, best, record, colourAt(t), clearSaved(),
   setPaused(v), readPalette() }. "level" is the stage the flame has reached (0 to 5),
   "mph" the speed figure, "fill" how full the speed bar is (0 to 1), "best" the top
   speed of this visit and "record" the top speed of every visit. */
(function () {
  'use strict';

  var S = window.SITE || {};

  // The speed bar runs red, orange, yellow, green. t is 0 (slow) to 1 (fast).
  var RAMP = [[229, 72, 77], [245, 137, 59], [244, 208, 63], [87, 217, 138]];
  function colourAt(t) {
    t = Math.max(0, Math.min(1, t)) * (RAMP.length - 1);
    var i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i, a = RAMP[i], b = RAMP[i + 1];
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')';
  }

  var api = window.BOOST = {
    on: false, level: 0, max: 5, mph: 0, fill: 0, best: 0, record: 0, colourAt: colourAt,
    clearSaved: function () {}, setPaused: function () {}, readPalette: function () {}
  };

  // the record from earlier visits
  var KEY = 'pw.topSpeed', earlier = 0;
  try { earlier = Math.max(0, Math.min(9999, parseFloat(localStorage.getItem(KEY)) || 0)); } catch (e) {}
  api.record = earlier;
  api.clearSaved = function () {
    earlier = 0; api.record = api.best;
    try { localStorage.removeItem(KEY); } catch (e) {}
  };

  if (S.cursorBoosters === false || window.REDUCE_MOTION) return;
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var cv = document.createElement('canvas');
  var c = cv.getContext ? cv.getContext('2d') : null;
  if (!c) return;
  cv.id = 'boost';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.display = 'none';                    // an empty full-screen layer still costs the browser work, so it is only shown while in use
  document.body.appendChild(cv);
  api.on = true;

  var MPH = 0.1;                                // one "mph" is ten pixels a second
  var STEPS = [150, 500, 1000, 1600, 2300];     // speed, in pixels a second, of each stage; the flame lights at the first
  var FULL = 2500;                              // speed at which the bar is full
  var HOLD = 0.78;        // a stage holds until the speed falls this far below its step
  var BACK = 14;          // how far behind the pointer the flame starts
  var GAIN = 20;          // smallest gain, in mph, that gets a pop-up
  var RECORD = 150;       // a top speed is only called out above this

  // flame colours, from the white centre out to the red edge
  var CORE = '#FFF6DC', MID = '#FFC44D', BODY = '#FF7A2E', EDGE = '#E5371F';

  var W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    if (W * H * dpr * dpr > 3.4e6) dpr = Math.sqrt(3.4e6 / (W * H));    // a ceiling for very large screens
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = null;
  }

  var tick = '#E9EEF0', ink = '#080B0E', mono = 'monospace';
  function readPalette() {
    var cs = getComputedStyle(document.documentElement);
    function v(name, fb) { return (cs.getPropertyValue(name) || '').trim() || fb; }
    tick = v('--bone', '#E9EEF0');
    ink = v('--ink', '#080B0E');
    mono = v('--mono', 'monospace');
  }

  // ---- pointer state ----
  var mx = 0, my = 0, lx = 0, ly = 0, have = false;     // pointer now, pointer last frame
  var ux = 1, uy = 0, aimed = false;                    // direction of travel
  var spd = 0, level = 0, span = 0.2;
  var lit = 0, big = 0, flick = 1, acc = 0;            // flame on/off, its size (0 to 1), its waver, sparks owed
  var raf = 0, last = 0, idle = 0, seen = 0, paused = false, dirty = null;
  var base = 0, rising = false, riseFrom = 0, riseAt = 0, riseTop = 0, runPeak = 0, best = 0;

  /* Speed is the distance the pointer covered in the last 90 ms. Measuring it frame
     by frame reads high whenever the frames or the mouse reports come unevenly. */
  var WIN = 90, RING = 64, st = new Float64Array(RING), sd = new Float32Array(RING), sh = 0, sx = 0, sy = 0;
  function note(x, y, t) {
    var ddx = x - sx, ddy = y - sy;
    sx = x; sy = y;
    st[sh] = t; sd[sh] = Math.sqrt(ddx * ddx + ddy * ddy); sh = (sh + 1) % RING;
  }
  function recent(now) {
    var sum = 0, from = now - WIN, i = sh, k;
    for (k = 0; k < RING; k++) {                        // newest report first
      i = (i + RING - 1) % RING;
      if (now - st[i] > WIN) { from = Math.max(st[i], now - WIN - 40); break; }   // the counted reports start here
      sum += sd[i];
    }
    return sum / ((now - from) / 1000);
  }

  /* The path the pointer has just taken. The flames are drawn along it, so they
     bend with the movement instead of sticking straight out. */
  var HN = 72, hx = new Float32Array(HN), hy = new Float32Array(HN), hu = new Float32Array(HN), hv = new Float32Array(HN);
  var ht = new Float64Array(HN), hb = new Uint8Array(HN), hh = 0, hc = 0, cut = true;
  function push(x, y, t) {
    hh = (hh + 1) % HN;
    hx[hh] = x; hy[hh] = y; hu[hh] = ux; hv[hh] = uy; ht[hh] = t; hb[hh] = cut ? 1 : 0;
    cut = false;
    if (hc < HN) hc++;
  }

  // ---- sparks ----
  var MAX = 420;
  var px = new Float32Array(MAX), py = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
  var age = new Float32Array(MAX), life = new Float32Array(MAX);
  var n = 0;
  function spark(x, y, dx, dy, sec) {
    if (n >= MAX) return;
    px[n] = x; py[n] = y; vx[n] = dx; vy[n] = dy; age[n] = 0; life[n] = sec; n++;
  }

  // ---- rings (a booster lighting) and pop-up figures ----
  var rings = [], pops = [];
  function ring(x, y, lv) { rings.push({ x: x, y: y, t: 0, lv: lv }); if (rings.length > 6) rings.shift(); }
  function pop(text, x, y, colour, big) {
    var left = x > W - 150;                             // near the right edge, sit on the other side
    pops.push({ text: text, x: x + (left ? -18 : 18), y: y - 20, t: 0, colour: colour, big: !!big, left: left });
    if (pops.length > 8) pops.shift();
  }

  function clear() {
    if (dirty && dirty[2] > dirty[0]) c.clearRect(dirty[0], dirty[1], dirty[2] - dirty[0], dirty[3] - dirty[1]);
    else if (!dirty) c.clearRect(0, 0, W, H);
    dirty = [1e9, 1e9, -1e9, -1e9];
  }
  function grow(x, y, r) {
    if (x - r < dirty[0]) dirty[0] = x - r;
    if (y - r < dirty[1]) dirty[1] = y - r;
    if (x + r > dirty[2]) dirty[2] = x + r;
    if (y + r > dirty[3]) dirty[3] = y + r;
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; n = 0; spd = 0; level = 0; lit = 0; big = 0; base = 0; rising = false; runPeak = 0; hc = 0; cut = true;
    rings.length = 0; pops.length = 0;
    api.level = 0; api.mph = 0; api.fill = 0;
    dirty = null; c.clearRect(0, 0, W, H);
    cv.style.display = 'none';
  }
  function wake() {
    if (raf || paused || document.hidden) return;
    cv.style.display = '';
    last = performance.now(); lx = mx; ly = my; idle = 0;
    raf = requestAnimationFrame(frame);
  }

  // one strip of flame between two points of the path, as a four-sided shape
  function quad(a, b, m) {
    c.beginPath();
    c.moveTo(a.x + a.nx * a.w * m, a.y + a.ny * a.w * m);
    c.lineTo(b.x + b.nx * b.w * m, b.y + b.ny * b.w * m);
    c.lineTo(b.x - b.nx * b.w * m, b.y - b.ny * b.w * m);
    c.lineTo(a.x - a.nx * a.w * m, a.y - a.ny * a.w * m);
    c.fill();
  }
  var P = { x: 0, y: 0, nx: 0, ny: 0, w: 0, a: 0 }, Q = { x: 0, y: 0, nx: 0, ny: 0, w: 0, a: 0 };
  function point(o, i, a, w0) {
    o.nx = -hv[i]; o.ny = hu[i];
    o.x = hx[i] - hu[i] * BACK;
    o.y = hy[i] - hv[i] * BACK;
    // narrow at the nozzle, widest just behind it, then a long taper
    o.a = a; o.w = w0 * Math.pow(Math.max(0, 1 - a), 1.15) * (0.5 + 0.5 * Math.min(1, a / 0.1)) + 0.25;
  }

  function flame(tnow) {
    var e = lit;
    if (e < 0.02 || hc < 2) return;
    var T = span * (0.85 + 0.3 * flick), w0 = (3.2 + 11.5 * Math.pow(big, 0.75)) * (0.88 + 0.24 * flick) * (0.5 + 0.5 * e);
    var i0 = hh, a0 = Math.max(0, (tnow - ht[i0]) / T), k;
    if (a0 >= 1) return;
    point(P, i0, a0, w0);
    for (k = 1; k < hc; k++) {
      if (hb[i0]) break;                                // the path was broken here
      var i1 = (i0 + HN - 1) % HN, a1 = (tnow - ht[i1]) / T;
      point(Q, i1, Math.min(1, a1), w0);
      if (a1 > 1) {                                     // the flame ends part-way along this strip
        var f = (1 - a0) / (a1 - a0);
        Q.x = P.x + (Q.x - P.x) * f; Q.y = P.y + (Q.y - P.y) * f; Q.w = 0.25;
      }
      var a = (a0 + Math.min(1, a1)) / 2, fade = 1 - a;
      c.fillStyle = EDGE; c.globalAlpha = 0.16 * fade * e; quad(P, Q, 2.5);
      c.fillStyle = BODY; c.globalAlpha = 0.8 * Math.pow(fade, 1.2) * e; quad(P, Q, 1.2);
      if (a < 0.72) { c.fillStyle = MID; c.globalAlpha = 0.85 * (1 - a / 0.72) * e; quad(P, Q, 0.7); }
      if (a < 0.44) { c.fillStyle = CORE; c.globalAlpha = (1 - a / 0.44) * e; quad(P, Q, 0.36); }
      grow(P.x, P.y, P.w * 2.6 + 3); grow(Q.x, Q.y, Q.w * 2.6 + 3);
      if (a1 >= 1) break;
      var sw = P; P = Q; Q = sw;
      i0 = i1; a0 = a1;
    }
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, Math.max(1 / 240, (now - last) / 1000)); last = now;
    var tnow = now / 1000;
    var dx = mx - lx, dy = my - ly, dist = Math.sqrt(dx * dx + dy * dy);
    var inst = have ? recent(now) : 0;
    var i;

    // speed rises quickly and falls more slowly, so the count does not flicker
    spd += (inst - spd) * (1 - Math.exp(-dt * (inst > spd ? 14 : 6)));
    if (dist > 0.5) {
      var nx = dx / dist, ny = dy / dist;
      if (!aimed) { ux = nx; uy = ny; aimed = true; }
      else {
        var k = 1 - Math.exp(-dt * (20 + spd / 60));    // turn faster at speed, so the flames stay behind the pointer
        ux += (nx - ux) * k; uy += (ny - uy) * k;
        var m = Math.sqrt(ux * ux + uy * uy);
        if (m < 1e-3) { ux = nx; uy = ny; } else { ux /= m; uy /= m; }
      }
      if (have) push(mx, my, tnow);
    }

    var lv = 0;
    for (i = 0; i < STEPS.length; i++) if (spd >= STEPS[i]) lv = i + 1;
    if (lv < level && spd > STEPS[level - 1] * HOLD) lv = level;

    var mph = spd * MPH;
    // the flame reaches its next stage: a ring, and sparks thrown out behind
    if (lv > level && have) {
      ring(mx, my, lv);
      for (i = 0; i < 8 + lv * 5; i++) {
        var ang = Math.atan2(-uy, -ux) + (Math.random() - 0.5) * 2.3, sp = 160 + Math.random() * (260 + lv * 60);
        spark(mx - ux * BACK, my - uy * BACK, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.25 + Math.random() * 0.35);
      }
    }
    level = lv;
    api.level = lv; api.mph = mph; api.fill = Math.min(1, spd / FULL);

    // gains: while the speed climbs the gain adds up, and it pops up as one figure
    // when the climb ends (or after 0.4 s, if it is still climbing)
    if (mph < base) base = Math.max(mph, base - 400 * dt);
    if (!rising) {
      if (mph - base >= GAIN) { rising = true; riseFrom = base; riseAt = now; riseTop = mph; }
    } else {
      if (mph > riseTop) riseTop = mph;
      if (mph < riseTop * 0.94 || now - riseAt > 400) {
        var gain = Math.round((riseTop - riseFrom) / 10) * 10;
        if (have && gain >= GAIN) pop('+' + gain + ' MPH', mx, my, colourAt(riseTop / MPH / FULL), false);
        rising = false; base = riseTop;
      }
    }
    // top speed: called out once the pointer has slowed again
    if (mph > runPeak) runPeak = mph;
    if (mph < 8 && runPeak > 0) {
      if (runPeak >= RECORD && runPeak > best + 5) {
        best = runPeak; api.best = best;
        // faster than any earlier visit: say so, and keep it
        var beat = earlier > 0 && best > earlier + 5;
        if (best > api.record) { api.record = best; try { localStorage.setItem(KEY, String(Math.round(best))); } catch (e) {} }
        pop((beat ? 'RECORD ' : 'TOP ') + Math.round(runPeak) + ' MPH', mx, my, colourAt(Math.min(1, runPeak / MPH / FULL)), true);
      }
      runPeak = 0;
    }

    // the flame eases in and out, grows with speed, and wavers a little
    var target = Math.min(0.34, Math.max(0.07, (50 + 330 * api.fill) / Math.max(spd, 1)));
    span += (target - span) * (1 - Math.exp(-dt * 10));
    big += (api.fill - big) * (1 - Math.exp(-dt * 9));
    lit += ((lv ? 1 : 0) - lit) * (1 - Math.exp(-dt * (lv ? 22 : 12)));
    flick += (Math.random() - flick) * (1 - Math.exp(-dt * 30));
    var alive = lit > 0.02;

    // sparks thrown back from the flame, more of them and wider as it grows
    if (lv && have && dist > 0.5) {
      acc += (18 + 70 * big) * dt;
      while (acc >= 1) {
        acc -= 1;
        var t = Math.random(), off = (Math.random() - 0.5) * (6 + 22 * big);
        var back = 60 + Math.random() * 260, side = (Math.random() - 0.5) * 260;
        spark(lx + dx * t - ux * BACK - uy * off, ly + dy * t - uy * BACK + ux * off,
          -ux * back - uy * side, -uy * back + ux * side, 0.22 + Math.random() * 0.4);
      }
    }

    clear();
    c.globalCompositeOperation = 'lighter';
    if (alive) flame(tnow);

    // sparks: short bright streaks that cool from yellow to red
    var drag = Math.exp(-dt * 3);
    c.lineWidth = 1.4; c.lineCap = 'round';
    for (i = n - 1; i >= 0; i--) {
      age[i] += dt;
      if (age[i] >= life[i]) {                          // spent: move the last one into its place
        n--;
        px[i] = px[n]; py[i] = py[n]; vx[i] = vx[n]; vy[i] = vy[n]; age[i] = age[n]; life[i] = life[n];
        continue;
      }
      px[i] += vx[i] * dt; py[i] += vy[i] * dt; vx[i] *= drag; vy[i] *= drag;
      var f = 1 - age[i] / life[i];
      c.globalAlpha = Math.min(1, f * 1.6);
      c.strokeStyle = f > 0.6 ? CORE : f > 0.3 ? MID : BODY;
      c.beginPath(); c.moveTo(px[i], py[i]); c.lineTo(px[i] - vx[i] * 0.028, py[i] - vy[i] * 0.028); c.stroke();
      grow(px[i], py[i], 14);
    }

    c.globalCompositeOperation = 'source-over';
    // the ring from a booster lighting
    for (i = rings.length - 1; i >= 0; i--) {
      var g = rings[i]; g.t += dt;
      var u = g.t / 0.42;
      if (u >= 1) { rings.splice(i, 1); continue; }
      var ease = 1 - Math.pow(1 - u, 3), rr = 9 + ease * (24 + g.lv * 9);
      c.globalAlpha = (1 - u) * 0.85; c.lineWidth = 1.5 + (1 - u) * 1.5;
      c.strokeStyle = colourAt((g.lv - 1) / 4);
      c.beginPath(); c.arc(g.x, g.y, rr, 0, 6.2832); c.stroke();
      grow(g.x, g.y, rr + 4);
    }

    // a short mark for the nozzle, which widens with the flame
    if (alive && have) {
      var bx = mx - ux * (BACK - 6), by = my - uy * (BACK - 6);
      c.strokeStyle = tick; c.lineWidth = 2.5 + 7 * big; c.lineCap = 'butt';
      c.globalAlpha = Math.min(1, lit);
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - ux * 6, by - uy * 6); c.stroke();
      grow(mx, my, BACK + 24);
    }

    // pop-up figures: they jump in, rise and fade
    c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (i = pops.length - 1; i >= 0; i--) {
      var p = pops[i]; p.t += dt;
      var dur = p.big ? 1.5 : 0.85, q = p.t / dur;
      if (q >= 1) { pops.splice(i, 1); continue; }
      var jump = p.t < 0.12 ? 1.4 - 0.4 * (p.t / 0.12) : 1;
      var py2 = p.y - (1 - Math.pow(1 - q, 2.2)) * (p.big ? 34 : 28);
      c.font = '600 ' + ((p.big ? 15 : 13) * jump).toFixed(1) + 'px ' + mono;
      c.textAlign = p.left ? 'right' : 'left';
      c.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
      c.lineWidth = 4; c.strokeStyle = ink; c.strokeText(p.text, p.x, py2);
      c.fillStyle = p.colour; c.fillText(p.text, p.x, py2);
      grow(p.x, py2, p.big ? 190 : 120);
    }
    c.globalAlpha = 1;

    lx = mx; ly = my;
    idle = dist > 0 ? 0 : idle + dt;
    if (n === 0 && !alive && !rings.length && !pops.length && spd < 8 && idle > 0.3) { stop(); return; }   // nothing left to draw
    raf = requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || paused) return;
    var t = performance.now(), jx = e.clientX - mx, jy = e.clientY - my;
    mx = e.clientX; my = e.clientY;
    // the first report, or a long jump after a rest (the pointer came back in somewhere
    // else): start from here instead of counting the jump as speed
    if (!have || (t - seen > 150 && jx * jx + jy * jy > 6400)) { have = true; lx = sx = mx; ly = sy = my; cut = true; }
    seen = t;
    note(mx, my, t);
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { have = false; cut = true; });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); have = false; } });
  window.addEventListener('resize', function () { size(); }, { passive: true });

  api.setPaused = function (v) { paused = !!v; if (paused) { stop(); have = false; } };
  api.readPalette = readPalette;

  size();
  readPalette();
})();
