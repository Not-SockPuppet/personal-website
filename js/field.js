/* =====================================================================
   Background: space. Three layers of stars at different depths, a faint
   nebula, constellations, and a ring that travels outward when the page is
   clicked.
   Scrolling moves the layers at different speeds, and a fast scroll draws
   the stars out into short lines. The same shader plays the fly-through
   that runs before the name appears. Plain WebGL2, no libraries.
   Colours come from the palette in css/style.css.

   - Stars do not flicker. They only move when the page or the pointer does.
   - Resolution is capped and lowered automatically on slow devices.
   - When nothing is moving, only a few frames a second are drawn.
   - Rendering stops while the tab is hidden.
   - With "reduce motion" switched on, one still frame is drawn instead.
   site.js drives it through window.FIELD.
   ===================================================================== */
(function () {
  'use strict';

  function noop() {}
  var api = {
    ok: false, setIntensity: noop, setShift: noop, setScroll: noop, setBias: noop, redraw: noop,
    readPalette: noop, setPaused: noop, setSpan: noop, clearSaved: noop, sky: function () { return []; },
    jump: function (cb) { if (cb) cb(); return false; }, arrive: noop
  };
  window.FIELD = api;

  var root = document.documentElement;
  var canvas = document.getElementById('field');
  if (!canvas) return;

  var gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      antialias: false, alpha: false, depth: false, stencil: false,
      powerPreference: 'high-performance',
      // with reduced motion only a few still frames are drawn, so the last one must be kept
      preserveDrawingBuffer: !!window.REDUCE_MOTION
    });
  } catch (e) { gl = null; }
  if (!gl) { root.classList.add('no-webgl'); return; }

  var VERT = '#version 300 es\nin vec2 aPos;\nvoid main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';

  /* Two shaders share this top part. The nebula is soft, so it is drawn on its own at a
     third of the screen's size in CSS pixels, a few times a second, into a texture. The
     main shader then only has to look that texture up and draw the stars over it. Drawing
     the nebula for every pixel of every frame took most of the time before. */
  var COMMON = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 outColor;',
    'uniform vec2  uRes;',
    'uniform float uTime;',
    'uniform vec2  uMouse;',      // pointer, in the same centred space as ps
    'uniform float uMouseOn;',
    'uniform float uIntensity;',  // how bright the stars and nebula are, 0..1
    'uniform float uShift;',      // page progress; warms the nebula
    'uniform float uScroll;',     // scroll position in screen heights
    'uniform float uVel;',        // scroll speed in screen heights a second
    'uniform vec3  uPing;',       // xy = position, z = age in seconds (negative = none)
    'uniform vec2  uBias;',       // direction in which the nebula gets brighter
    'uniform float uBiasAmt;',
    'uniform vec3  uColA;',       // a few stars (--alt)
    'uniform vec3  uColB;',       // cool stars and nebula (--accent)
    'uniform vec3  uColHot;',     // warm stars and the click ring (--hot)
    'uniform vec3  uBone;',       // most stars (--bone)
    'uniform vec3  uInk;',        // page background (--ink)
    'uniform vec3  uHaze;',       // nebula base (--deep)
    'uniform float uPx;',         // device pixels per CSS pixel
    'uniform float uWarp;',       // fly-through: 0 = still, 1 = full speed
    'uniform float uWarpT;',      // distance travelled in the fly-through
    'uniform float uFlash;',      // the flash on arrival
    'uniform sampler2D uNeb;',    // the nebula, drawn small by the other shader

    // hash without trigonometry (Dave Hoskins)
    'float hash(vec2 p){',
    '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
    '  p3 += dot(p3, p3.yzx + 33.33);',
    '  return fract((p3.x + p3.y) * p3.z);',
    '}',
    'vec2 hash2(vec2 p){',
    '  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));',
    '  p3 += dot(p3, p3.yzx + 33.33);',
    '  return fract((p3.xx + p3.yz) * p3.zy);',
    '}',
    'float noise(vec2 p){',
    '  vec2 i = floor(p), f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
    '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',
    'float fbm(vec2 p){',
    '  float v = 0.0, a = 0.5;',
    '  for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }',
    '  return v * 1.0667;',
    '}'
  ];

  // The nebula shader. Its output is stored 1.8 times brighter to use more of the texture's range.
  var FRAG_NEB = COMMON.concat([
    'void main(){',
    '  vec2 n  = gl_FragCoord.xy / uRes;',
    '  vec2 ps = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;',
    '  float t = uTime;',
    // slow clouds in the dim palette colour, with darker lanes through them
    '  vec2 np = ps * 1.15 + vec2(t * 0.0045, -uScroll * 0.03);',
    '  float w1 = fbm(np * 1.9 + vec2(4.1, 2.3));',
    '  float n1 = fbm(np * 1.25 + (w1 - 0.5) * 1.1);',
    '  float n2 = fbm(np * 2.6 + vec2(9.2, 3.1) - t * 0.006);',
    '  float cloud = smoothstep(0.38, 0.84, n1);',
    '  float bias = mix(1.0, smoothstep(0.05, 0.95, dot(n - 0.5, uBias) + 0.5), uBiasAmt);',
    '  vec3 neb = uHaze * (0.30 + 2.3 * cloud);',
    '  neb += uColB * 0.095 * cloud * smoothstep(0.45, 0.9, n2);',
    '  neb += uColHot * 0.055 * cloud * smoothstep(0.55, 0.95, 1.0 - n2) * (0.35 + 0.65 * uShift);',
    '  neb *= 0.5 + 0.5 * smoothstep(0.25, 0.6, n2);',
    '  neb *= bias * (0.30 + 0.70 * uIntensity);',
    '  outColor = vec4(neb * 1.8, 1.0);',
    '}'
  ]).join('\n');

  var FRAG = COMMON.concat([
    // One layer of stars. q is in CSS pixels, so the sky is equally dense on every screen.
    // Each grid cell holds at most one star, placed away from the cell edges.
    'vec3 stars(vec2 q, float cell, float seed, float amount, float size, float stretch, float glow){',
    '  vec2 g = q / cell + seed * 17.3;',
    '  vec2 id = floor(g);',
    '  if (hash(id * 1.37 + seed) > amount) return vec3(0.0);',
    '  vec2 rnd = hash2(id + seed * 13.7);',
    '  vec2 d = (fract(g) - (0.24 + 0.52 * rnd)) * cell;',
    '  d.y /= stretch;',                                    // a fast scroll draws the star out into a line
    '  float dd = dot(d, d);',
    // most pixels are nowhere near the star in their cell, so they stop here
    '  float reach = size * 1.6 * (glow > 0.0 ? 22.0 : 3.6);',
    '  if (dd > reach * reach) return vec3(0.0);',
    '  float mag = hash(id + 7.7 + seed);',
    '  float m4 = mag * mag * mag * mag;',                  // most stars faint, a few bright
    '  float s = size * (0.8 + 0.8 * m4);',
    '  float v = exp(-dd / (s * s)) * (0.2 + 0.8 * m4);',
    // the brightest near stars get a soft halo and four thin spikes
    '  if (glow > 0.0) v += glow * m4 * (0.15 * exp(-sqrt(dd) / (s * 2.6))',
    '     + 0.20 * exp(-abs(d.x) * 1.5 / s) * exp(-abs(d.y) / (s * 5.0))',
    '     + 0.20 * exp(-abs(d.y) * 1.5 / s) * exp(-abs(d.x) / (s * 5.0)));',
    '  v /= sqrt(stretch);',
    '  float th = hash(id + 3.1 + seed);',
    '  vec3 tint = mix(uBone, uColB, smoothstep(0.5, 0.85, th) * 0.8);',
    '  tint = mix(tint, uColHot, step(0.94, th) * 0.75);',
    '  tint = mix(tint, uColA, step(th, 0.08) * 0.6);',
    '  return tint * v;',
    '}',

    // Fly-through: stars travelling outward from the centre, drawn as lines that
    // lengthen with speed. One star for each slice of the circle.
    'float streaks(vec2 ps, float n, float seed, float travel, float len, float px){',
    '  float r = length(ps);',
    '  float ca = (atan(ps.y, ps.x) * 0.15915494 + 0.5) * n;',
    '  float id = floor(ca);',
    '  vec2 rnd = hash2(vec2(id, seed * 31.7));',
    '  if (rnd.x < 0.28) return 0.0;',
    '  float fa = fract(ca) - 0.5 - (rnd.y - 0.5) * 0.5;',
    '  float z = fract(rnd.y * 7.31 + travel * (0.35 + 0.65 * hash(vec2(seed, id))));',
    '  float head = z * z * 1.7 + 0.02;',
    '  float tail = min(head * (1.0 - len), head - 3.0 * px);',
    '  float along = smoothstep(tail, head, r) * (1.0 - smoothstep(head, head + 1.5 * px, r));',
    '  float w = abs(fa) * (6.2831853 / n) * r;',
    '  float th = px * (0.7 + 1.6 * z);',
    '  float across = 1.0 - smoothstep(th * 0.4, th * 1.4, w);',
    '  return along * across * smoothstep(0.0, 0.12, z) * (0.35 + 0.65 * rnd.x);',
    '}',

    'void main(){',
    '  vec2 n  = gl_FragCoord.xy / uRes;',
    '  vec2 ps = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;',   // screen space, aspect-correct
    '  float cssH = uRes.y / uPx;',                           // screen height in CSS pixels
    '  float px = 1.0 / cssH;',                               // one CSS pixel in ps units
    '  float t = uTime;',
    '  float r = length(ps);',
    '  float wAmt = smoothstep(0.02, 0.5, uWarp);',

    // nebula: drawn small by the other shader, looked up here
    '  vec3 neb = texture(uNeb, n).rgb / 1.8;',

    // stars: far, middle and near. Nearer layers move further with the scroll and the pointer.
    '  vec2 sp = ps / (1.0 + 0.9 * uWarp);',                  // the sky rushes outward as the fly-through starts
    '  vec2 m = uMouse * uMouseOn;',
    '  float sv = abs(uVel) * cssH / 60.0;',                  // pixels the page moves in one frame
    '  vec3 st = stars((sp + vec2(0.0, -uScroll * 0.04) + m * 0.006) * cssH, 26.0, 1.0, 0.55, 0.85,',
    '                  1.0 + min(sv * 0.04 / 0.85, 3.0), 0.0) * 0.8;',
    '  st += stars((sp + vec2(0.0, -uScroll * 0.09) + m * 0.014) * cssH, 58.0, 2.0, 0.50, 1.10,',
    '              1.0 + min(sv * 0.09 / 1.10, 5.0), 0.0);',
    '  st += stars((sp + vec2(0.0, -uScroll * 0.18) + m * 0.030) * cssH, 132.0, 3.0, 0.36, 1.45,',
    '              1.0 + min(sv * 0.18 / 1.45, 7.0), 1.0) * 1.15;',

    // the pointer brightens the stars around it
    '  float dm = length(ps - uMouse);',
    '  float prox = uMouseOn * exp(-dm * dm * 14.0);',

    // click: a ring travels outward and lights the stars it passes
    '  float pingGlow = 0.0, pingLine = 0.0;',
    '  if (uPing.z >= 0.0){',
    '    float dp = length(ps - uPing.xy);',
    '    float front = uPing.z * 0.62;',
    '    pingGlow = exp(-pow((dp - front) * 8.0, 2.0)) * exp(-uPing.z * 1.25);',
    '    pingLine = exp(-pow((dp - front) * 70.0, 2.0)) * exp(-uPing.z * 1.6);',
    '  }',

    '  vec3 col = uInk + neb * (1.0 - 0.85 * wAmt);',
    '  col += st * (0.5 + 0.5 * uIntensity) * (1.0 + 1.6 * prox + 3.2 * pingGlow) * (1.0 - wAmt);',
    '  col += uColHot * (pingLine * 0.26 + pingGlow * 0.035);',

    // fly-through
    '  if (uWarp > 0.001){',
    '    float len = min(0.94, uWarp * uWarp * 0.95);',
    '    float s1 = streaks(ps, 64.0, 1.0, uWarpT, len, px);',
    '    float s2 = streaks(ps, 118.0, 2.0, uWarpT * 1.3, len, px);',
    '    float s3 = streaks(ps, 190.0, 3.0, uWarpT * 0.8, len, px);',
    '    vec3 wc = uBone * s1 + mix(uBone, uColB, 0.65) * s2 + mix(uBone, uColHot, 0.4) * s3 * 0.8;',
    '    wc *= (0.7 + 1.1 * uWarp) * smoothstep(0.0, 0.03, r);',
    '    wc += uColB * uWarp * uWarp * 0.10 * exp(-r * r * 6.0);',   // light ahead
    '    col += wc * wAmt;',
    '  }',
    '  col = mix(col, mix(uBone, uColB, 0.35), uFlash * (0.30 + 0.70 * exp(-r * r * 2.6)));',

    '  float vig = smoothstep(1.25, 0.30, length((n - 0.5) * vec2(1.15, 1.0)) * 1.55);',
    '  col *= mix(0.6, 1.0, vig);',
    // no dither here: the grain layer in css/style.css already breaks up banding, and noise
    // drawn at this canvas's lower resolution shows up as a faint grid once it is scaled
    '  outColor = vec4(col, 1.0);',
    '}'
  ]).join('\n');


  /* ------------------------------------------------------------------
     Constellations. Seven real ones are spread down the sky, so different ones are in
     view at different places on the page, and one more is hidden: its stars are there
     but its lines only appear once the pointer finds it (or a tap lands on it). The
     hidden one spells the initials of the name in content.js.

     Each constellation is a handful of stars and the lines between them, drawn as a
     few dozen small shapes on top of the background, which costs almost nothing.
     The shapes are drawn from memory of the usual star-chart figures: recognisable,
     not exact, and placed to suit the page rather than where they are in the real sky.

     A star is [x, y, brightness, warm]. x and y run from -1 to 1 with y up.
     ------------------------------------------------------------------ */
  var SKY_ON = !(window.SITE && window.SITE.constellations === false);
  var SKY_PAR = 0.13;                 // how far this layer moves with the scroll (the star layers use 0.04 to 0.18)
  var SKY_KEY = 'pw.sky';             // where "the hidden one was found" is saved in this browser
  var SKY = [
    { name: 'Ursa Major', s: 0.19, x: 0.46,
      st: [[-1.0, 0.10, 0.7], [-0.62, 0.30, 0.8], [-0.30, 0.22, 0.8], [0.0, 0.13, 0.5], [0.10, -0.22, 0.6], [0.58, -0.26, 0.65], [0.62, 0.16, 0.85]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { name: 'Cassiopeia', s: 0.115, x: -0.10,
      st: [[0.92, 0.30, 0.7], [0.45, -0.38, 0.85], [0.0, 0.06, 0.9], [-0.46, -0.30, 0.7], [-0.9, 0.34, 0.55]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { name: 'Orion', s: 0.2, x: 0.64,
      st: [[-0.45, 0.60, 1, 1], [0.38, 0.54, 0.75], [-0.14, -0.03, 0.7], [0.0, 0.03, 0.75], [0.14, 0.09, 0.65], [-0.32, -0.64, 0.7], [0.42, -0.60, 1], [-0.02, 0.86, 0.45]],
      ln: [[7, 0], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]] },
    { name: 'Cygnus', s: 0.19, x: -0.62,
      st: [[0.0, 0.86, 1], [0.0, 0.32, 0.8], [0.05, -0.28, 0.5], [0.10, -0.9, 0.7], [0.66, 0.02, 0.7], [-0.60, 0.50, 0.65]],
      ln: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
    { name: 'Leo', s: 0.2, x: 0.30,
      st: [[0.60, -0.40, 1], [0.55, -0.08, 0.5], [0.40, 0.17, 0.8], [0.52, 0.46, 0.5], [0.76, 0.60, 0.5], [0.92, 0.38, 0.6], [-0.92, -0.20, 0.85], [-0.50, 0.15, 0.7], [-0.45, -0.26, 0.6]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 7], [7, 6], [6, 8], [8, 0], [7, 8]] },
    { name: 'Scorpius', s: 0.21, x: -0.56,
      st: [[0.74, 0.84, 0.6], [0.82, 0.58, 0.7], [0.84, 0.32, 0.55], [0.46, 0.36, 1, 1], [0.30, 0.14, 0.55], [0.10, -0.2, 0.7], [0.0, -0.5, 0.55], [-0.05, -0.76, 0.55],
           [-0.30, -0.92, 0.6], [-0.60, -0.86, 0.7], [-0.82, -0.62, 0.55], [-0.76, -0.42, 0.6], [-0.92, -0.32, 0.85]],
      ln: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12]] },
    { name: 'Lyra', s: 0.12, x: 0.10,
      st: [[0.0, 0.82, 1], [0.14, 0.34, 0.5], [-0.30, 0.10, 0.5], [-0.10, -0.74, 0.7], [0.34, -0.50, 0.65]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] }
  ];
  // Capital letters as a few straight strokes on a grid 4 wide and 6 tall, for the hidden one.
  var LETTERS = {
    A: [[0, 0, 2, 6, 4, 0], [1, 3, 3, 3]], B: [[0, 0, 0, 6, 3, 5, 0, 3, 4, 1.5, 0, 0]], C: [[4, 5, 2, 6, 0, 3, 2, 0, 4, 1]],
    D: [[0, 0, 0, 6, 3, 5, 4, 3, 3, 1, 0, 0]], E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3, 3]], F: [[4, 6, 0, 6, 0, 0], [0, 3, 3, 3]],
    G: [[4, 5, 2, 6, 0, 3, 2, 0, 4, 1, 4, 3, 2, 3]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[2, 0, 2, 6], [1, 6, 3, 6], [1, 0, 3, 0]],
    J: [[3, 6, 3, 1, 2, 0, 0, 1]], K: [[0, 0, 0, 6], [4, 6, 0, 3, 4, 0]], L: [[0, 6, 0, 0, 4, 0]], M: [[0, 0, 0, 6, 2, 3, 4, 6, 4, 0]],
    N: [[0, 0, 0, 6, 4, 0, 4, 6]], O: [[2, 6, 0, 3, 2, 0, 4, 3, 2, 6]], P: [[0, 0, 0, 6, 4, 5, 0, 3]], Q: [[2, 6, 0, 3, 2, 0, 4, 3, 2, 6], [3, 1, 4, 0]],
    R: [[0, 0, 0, 6, 4, 5, 0, 3, 4, 0]], S: [[4, 5, 2, 6, 0, 4.5, 4, 1.5, 2, 0, 0, 1]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], U: [[0, 6, 0, 2, 2, 0, 4, 2, 4, 6]],
    V: [[0, 6, 2, 0, 4, 6]], W: [[0, 6, 1, 0, 2, 3, 3, 0, 4, 6]], X: [[0, 0, 4, 6], [0, 6, 4, 0]], Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]], Z: [[0, 6, 4, 6, 0, 0, 4, 0]]
  };

  // The hidden constellation: the first letter of the first and of the last word of the name.
  function initials() {
    var name = String((window.SITE && window.SITE.name) || '').trim(), words = name.split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    var chars = [words[0].charAt(0).toUpperCase()];
    if (words.length > 1) chars.push(words[words.length - 1].charAt(0).toUpperCase());
    chars = chars.filter(function (ch) { return LETTERS[ch]; });
    if (!chars.length) return null;
    var seed = 7, st = [], ln = [], seen = {};
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    chars.forEach(function (ch, ci) {
      var cx = chars.length > 1 ? (ci ? 0.5 : -0.5) : 0;
      LETTERS[ch].forEach(function (stroke) {
        var prev = -1;
        for (var k = 0; k < stroke.length; k += 2) {
          var key = ci + ':' + stroke[k] + ':' + stroke[k + 1], idx = seen[key];
          if (idx == null) {
            // a little off the grid, so it reads as stars and not as type
            idx = seen[key] = st.length;
            st.push([cx + (stroke[k] / 4 - 0.5) * 0.72 + (rand() - 0.5) * 0.07, (stroke[k + 1] / 6 - 0.5) * 1.3 + (rand() - 0.5) * 0.07, 0.5 + rand() * 0.45]);
          }
          if (prev >= 0) ln.push([prev, idx]);
          prev = idx;
        }
      });
    });
    return { name: name, s: 0.16, x: 0.74, st: st, ln: ln, hidden: true };
  }

  var SKY_VERT = [
    '#version 300 es',
    'precision highp float;',
    'layout(location = 0) in vec2 aA;',     // a line: where it starts. A star: where it is. In screen heights, y up.
    'layout(location = 1) in vec2 aB;',     // a line: where it ends
    'layout(location = 2) in vec2 aC;',     // which corner of the small shape this is
    'layout(location = 3) in vec4 aM;',     // which constellation, two values, and 0 for a line or 1 for a star
    'uniform vec2  uRes;',
    'uniform float uPx;',
    'uniform vec2  uOff;',
    'uniform float uZoom;',
    'uniform vec2  uState[12];',            // for each constellation: how bright (0 to 1), how much of it is drawn (0 to 1)
    'out vec2 vC;',
    'out vec3 vM;',
    'out vec2 vS;',
    'vec2 toPx(vec2 sky){ return (sky + uOff) * uZoom * uRes.y + 0.5 * uRes; }',
    'void main(){',
    '  vec2 a = toPx(aA), b = toPx(aB), p;',
    '  if (aM.w < 0.5){',
    '    vec2 d = b - a;',
    '    float len = max(length(d), 0.001);',
    '    d /= len;',
    '    float gap = min(7.0 * uPx, len * 0.3);',          // lines stop short of the stars, as on a star chart
    '    a += d * gap; b -= d * gap;',
    '    p = mix(a, b, aC.x) + vec2(-d.y, d.x) * aC.y * 1.6 * uPx;',
    '    vC = vec2(mix(aM.y, aM.z, aC.x), aC.y);',
    '  } else {',
    '    p = a + aC * (7.0 + 9.0 * aM.y) * uPx;',
    '    vC = aC;',
    '  }',
    '  vM = aM.yzw;',
    '  vS = uState[int(aM.x + 0.5)];',
    '  gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0);',
    '}'
  ].join('\n');

  var SKY_FRAG = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vC;',
    'in vec3 vM;',
    'in vec2 vS;',
    'uniform vec2  uRes;',
    'uniform float uAmt;',
    'uniform vec3  uLine;',
    'uniform vec3  uStar;',
    'uniform vec3  uHot;',
    'out vec4 outColor;',
    'void main(){',
    '  vec2 n = gl_FragCoord.xy / uRes;',
    '  float vig = mix(0.6, 1.0, smoothstep(1.25, 0.30, length((n - 0.5) * vec2(1.15, 1.0)) * 1.55));',
    '  vec3 c;',
    '  if (vM.z < 0.5){',
    '    float drawn = vS.y * 1.03;',
    '    if (vC.x > drawn) discard;',
    '    float edge = 1.0 - smoothstep(0.25, 1.0, abs(vC.y));',
    '    c = uLine * edge * smoothstep(drawn, drawn - 0.025, vC.x) * (0.24 + 0.5 * vS.x);',
    '  } else {',
    '    float d2 = dot(vC, vC), r = sqrt(d2), mag = vM.x;',
    '    float v = exp(-d2 * 34.0) * (0.75 + 0.45 * mag) + 0.26 * exp(-r * 5.0);',
    '    v += 0.24 * mag * (exp(-abs(vC.x) * 30.0) * exp(-abs(vC.y) * 3.4) + exp(-abs(vC.y) * 30.0) * exp(-abs(vC.x) * 3.4));',
    '    c = mix(uStar, uHot, vM.y * 0.7) * v * (1.0 - smoothstep(0.75, 1.0, r)) * (0.8 + 0.7 * vS.x);',
    '  }',
    '  outColor = vec4(c * uAmt * vig, 1.0);',
    '}'
  ].join('\n');

  var sky = null;                     // the constellations in use, or null when they are switched off
  var progS = null, US = {}, vaoMain = null, vaoSky = null, skyBuf = null, skyCount = 0;
  var skyState = new Float32Array(24), span = 12, skyTag = null, skyTagKey = '';
  var hoverIdx = -1, tapIdx = -1, tapUntil = 0, shownIdx = -1, skyHold = false, flareUntil = 0;

  function skyInit() {
    if (!SKY_ON) return;
    sky = SKY.map(function (o) { return { name: o.name, s: o.s, x: o.x, st: o.st, ln: o.ln, hidden: false }; });
    var own = initials();
    if (own) sky.push(own);
    var found = false;
    try { found = localStorage.getItem(SKY_KEY) === '1'; } catch (e) {}
    sky.forEach(function (o) { o.glow = 0; o.glowT = 0; o.drawn = o.hidden && !found ? 0 : 1; o.found = !o.hidden || found; o.cx = 0; o.cy = 0; o.r = 0.1; o.low = 0; });
    // the name of the constellation under the pointer
    skyTag = document.createElement('div');
    skyTag.id = 'skyTag'; skyTag.className = 'mono'; skyTag.setAttribute('aria-hidden', 'true');
    canvas.insertAdjacentElement('afterend', skyTag);
  }

  // Work out where each constellation sits for this window and page length, and hand the shapes to the graphics card.
  function buildSky() {
    if (!sky || !progS || !cssH) return;
    var half = cssW / cssH / 2;
    var k = Math.max(0.5, Math.min(1, (cssW / cssH) / 1.45));       // smaller on a narrow screen
    var T = SKY_PAR * span;                                          // how far the sky travels over the whole page, in screen heights
    var real = sky.filter(function (o) { return !o.hidden; }), bottom = Math.max(0.9, T + 0.2), data = [];
    function corner(ax, ay, bx, by, u, v, id, m1, m2, kind) { data.push(ax, ay, bx, by, u, v, id, m1, m2, kind); }
    sky.forEach(function (o, id) {
      var i = real.indexOf(o), size = o.s * k;
      // the first two are in view when the page opens; the rest are spread down to the end of the page
      if (o.hidden) o.cy = 0.2 - T;
      else o.cy = i === 0 ? 0.30 : i === 1 ? 0.03 : -0.42 - (bottom - 0.42) * ((i - 2) / Math.max(1, real.length - 3));
      o.cx = o.x * Math.max(0, half - size - 0.03);
      o.r = size + 0.04;
      o.low = Math.min.apply(null, o.st.map(function (s) { return s[1]; })) * size;     // its lowest star, for the name under it
      var total = 0, lens = o.ln.map(function (l) {
        var a = o.st[l[0]], b = o.st[l[1]], d = Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
        total += d; return d;
      }), at = 0;
      o.ln.forEach(function (l, j) {
        var a = o.st[l[0]], b = o.st[l[1]], t0 = at / total, t1 = (at + lens[j]) / total;
        var ax = o.cx + a[0] * size, ay = o.cy + a[1] * size, bx = o.cx + b[0] * size, by = o.cy + b[1] * size;
        at += lens[j];
        [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]].forEach(function (c) { corner(ax, ay, bx, by, c[0], c[1], id, t0, t1, 0); });
      });
      o.st.forEach(function (s) {
        var x = o.cx + s[0] * size, y = o.cy + s[1] * size;
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (c) { corner(x, y, x, y, c[0], c[1], id, s[2], s[3] ? 1 : 0, 1); });
      });
    });
    skyCount = data.length / 10;
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    skyTagKey = '';
    dirty = true;
  }

  function drawSky() {
    if (!sky || !skyCount) return;
    var wAmt = Math.min(1, Math.max(0, (warp - 0.02) / 0.48)); wAmt = wAmt * wAmt * (3 - 2 * wAmt);
    var amt = (0.34 + 0.66 * intensity) * (1 - wAmt);
    if (amt < 0.004) return;
    for (var i = 0; i < sky.length && i < 12; i++) { skyState[i * 2] = sky[i].glow; skyState[i * 2 + 1] = sky[i].drawn; }
    gl.useProgram(progS);
    gl.bindVertexArray(vaoSky);
    gl.uniform2f(US.uRes, canvas.width, canvas.height);
    gl.uniform1f(US.uPx, canvas.width / Math.max(1, cssW));
    gl.uniform2f(US.uOff, -mouse.x * mouse.on * 0.02, scroll * SKY_PAR - mouse.y * mouse.on * 0.02);
    gl.uniform1f(US.uZoom, 1 + 0.9 * warp);
    gl.uniform2fv(US.uState, skyState);
    gl.uniform1f(US.uAmt, amt);
    gl.uniform3fv(US.uLine, PAL.b);
    gl.uniform3fv(US.uStar, PAL.bone);
    gl.uniform3fv(US.uHot, PAL.hot);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);                       // light adds to the sky behind it
    gl.drawArrays(gl.TRIANGLES, 0, skyCount);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(vaoMain);
    gl.useProgram(prog);
  }

  // where a point of the sky is on screen right now, in the same centred space as the pointer
  function skyAt(o) {
    var zoom = 1 + 0.9 * warp;
    return { x: (o.cx - mouse.x * mouse.on * 0.02) * zoom, y: (o.cy + scroll * SKY_PAR - mouse.y * mouse.on * 0.02) * zoom };
  }
  function skyUnder(x, y, slack) {
    var best = -1, bd = 1e9;
    for (var i = 0; i < sky.length; i++) {
      var p = skyAt(sky[i]), d = Math.sqrt((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y)) - sky[i].r * slack;
      if (d < 0 && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function skyFind(o) {
    if (o.found) return;
    o.found = true;
    try { localStorage.setItem(SKY_KEY, '1'); } catch (e) {}
  }
  // a click or a tap: on a touch screen it lights the constellation under the finger for a moment
  function skyTap(x, y, touch) {
    if (!sky || jump) return;
    var i = skyUnder(x, y, 1);
    if (i < 0) return;
    if (sky[i].hidden) skyFind(sky[i]);
    if (touch) { tapIdx = i; tapUntil = performance.now() + 2600; }
  }
  // Once a frame: which constellation the pointer is on, and the easing of the light and the lines.
  function skyTick(dt) {
    if (!sky) return false;
    hoverIdx = mouse.onT > 0.5 && !jump ? skyUnder(mouse.tx, mouse.ty, 0.85) : -1;
    // after a reset the pointer has to leave the hidden one before it can be found again
    if (skyHold && (hoverIdx < 0 || !sky[hoverIdx].hidden)) skyHold = false;
    if (hoverIdx >= 0 && sky[hoverIdx].hidden && !skyHold) skyFind(sky[hoverIdx]);
    if (tapIdx >= 0 && performance.now() > tapUntil) tapIdx = -1;
    var lit = hoverIdx >= 0 ? hoverIdx : tapIdx, moving = false;
    var flare = performance.now() < flareUntil;         // every constellation lit for a moment (a new rank)
    if (flare) moving = true;
    for (var i = 0; i < sky.length; i++) {
      var o = sky[i];
      o.glowT = (i === lit || flare) && o.found ? 1 : 0;
      if (Math.abs(o.glowT - o.glow) > 0.004) { o.glow += (o.glowT - o.glow) * (1 - Math.exp(-dt * 7)); moving = true; } else o.glow = o.glowT;
      if (o.found && o.drawn < 1) { o.drawn = Math.min(1, o.drawn + dt * 0.75); moving = true; }      // the lines trace themselves in
    }
    // the name sits under the constellation while it is lit
    var show = lit >= 0 && sky[lit].found ? lit : -1;
    if (show !== shownIdx) {
      shownIdx = show;
      if (show >= 0) skyTag.textContent = sky[show].name;
      skyTag.classList.toggle('is-on', show >= 0);
    }
    if (show >= 0) {
      var p = skyAt(sky[show]);
      var px = Math.round(cssW / 2 + p.x * cssH), py = Math.round(cssH / 2 - (p.y + sky[show].low * (1 + 0.9 * warp)) * cssH + 20);
      var key = px + ',' + py;
      if (key !== skyTagKey) { skyTagKey = key; skyTag.style.transform = 'translate3d(' + px + 'px,' + Math.min(py, cssH - 24) + 'px,0) translateX(-50%)'; }
    }
    return moving;
  }

  var prog = null, U = {};            // the main shader and where its settings go
  var progN = null, UN = {};          // the nebula shader
  var nebTex = null, nebFbo = null, nebW = 2, nebH = 2;
  var NEB_DIV = 3;                    // the nebula is drawn at 1/3 of the screen's size in CSS pixels
  var NAMES = ['uRes', 'uTime', 'uMouse', 'uMouseOn', 'uIntensity', 'uShift', 'uScroll', 'uVel', 'uPing', 'uBias', 'uBiasAmt',
               'uColA', 'uColB', 'uColHot', 'uBone', 'uInk', 'uHaze', 'uPx', 'uWarp', 'uWarpT', 'uFlash', 'uNeb'];

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (window.console) console.warn('[field] shader did not compile:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  function link(fragSrc, vertSrc) {
    var vs = compile(gl.VERTEX_SHADER, vertSrc || VERT), fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (window.console) console.warn('[field] program did not link:', gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  function build() {
    prog = link(FRAG); progN = link(FRAG_NEB);
    if (!prog || !progN) return false;
    gl.useProgram(prog);
    vaoMain = gl.createVertexArray();
    gl.bindVertexArray(vaoMain);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // one oversized triangle covers the screen
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    NAMES.forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); UN[n] = gl.getUniformLocation(progN, n); });
    nebTex = gl.createTexture(); nebFbo = gl.createFramebuffer();
    nebStale = true;
    // the constellations: their own small shader and their own list of shapes
    progS = SKY_ON ? link(SKY_FRAG, SKY_VERT) : null;
    if (progS) {
      ['uRes', 'uPx', 'uOff', 'uZoom', 'uAmt', 'uLine', 'uStar', 'uHot'].forEach(function (n) { US[n] = gl.getUniformLocation(progS, n); });
      US.uState = gl.getUniformLocation(progS, 'uState[0]');
      vaoSky = gl.createVertexArray();
      gl.bindVertexArray(vaoSky);
      skyBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      for (var a = 0; a < 4; a++) gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 40, 0);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 40, 8);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 40, 16);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 40, 24);
      gl.bindVertexArray(vaoMain);
      gl.useProgram(prog);
    }
    return true;
  }
  if (!build()) { root.classList.add('no-webgl'); return; }

  var reduce = !!window.REDUCE_MOTION;
  var dprCap = 1.5;                   // stars want a little more sharpness than a soft background
  var MAX_PX = 3.4e6;                 // most pixels the canvas may have before "scale" is applied
  var scale = 1;                      // lowered automatically if frames run slow
  var cssW = 0, cssH = 0;
  var time = 31.0;
  var intensity = 1, intensityT = 1;
  var shift = 0, shiftT = 0;
  var bias = 0.85, biasT = 0.85;
  var scroll = 0, scrollPrev = 0, vel = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, onT: 0 };
  var ping = { x: 0, y: 0, t: -1 };
  var dirty = true, last = performance.now(), idle = 0, paused = false, drewLast = false;
  var winSum = 0, winN = 0, prevAvg = 0, prevScale = 1, checking = false, locked = false;

  // Fly-through. JUMP_T seconds of acceleration, then the arrival: a flash, and the
  // lines collapse back into still stars.
  var JUMP_T = 2.1;
  var jump = null, warp = 0, warpT = 0, flash = 0;

  // The palette lives in css/style.css. Read it from there so the two never drift apart.
  var PAL = {};
  function readPalette() {
    var cs = getComputedStyle(root);
    function rgb(name, fallback) {
      var v = (cs.getPropertyValue(name) || '').trim();
      var m = /^#([0-9a-f]{6})$/i.exec(v);
      if (!m) return fallback;
      var n = parseInt(m[1], 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    PAL.a = rgb('--alt', [0.655, 0.769, 0.627]);
    PAL.b = rgb('--accent', [0.549, 0.796, 0.961]);
    PAL.hot = rgb('--hot', [1.0, 0.416, 0.302]);
    PAL.bone = rgb('--bone', [0.914, 0.933, 0.941]);
    PAL.ink = rgb('--ink', [0.031, 0.043, 0.055]);
    var deep = rgb('--deep', [0.173, 0.337, 0.463]);
    PAL.haze = [deep[0] * 0.3, deep[1] * 0.3, deep[2] * 0.3];
    dirty = true; nebStale = true;
  }

  function resize(force) {
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    // phones change the viewport height when the address bar hides; ignore that
    if (!force && w === cssW && Math.abs(h - cssH) < 130) return;
    cssW = w; cssH = h;
    var dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    // a ceiling on the pixel count, so a very large window or a 4K screen costs no more than a laptop screen
    if (w * h * dpr * dpr > MAX_PX) dpr = Math.sqrt(MAX_PX / (w * h));
    dpr *= scale;
    canvas.width = Math.max(2, Math.round(w * dpr));
    canvas.height = Math.max(2, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    // the small texture the nebula is drawn into
    nebW = Math.max(2, Math.round(w / NEB_DIV)); nebH = Math.max(2, Math.round(h / NEB_DIV));
    gl.bindTexture(gl.TEXTURE_2D, nebTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, nebW, nebH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, nebFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, nebTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    dirty = true; nebStale = true;
    buildSky();
  }

  function toField(cx, cy) {
    return { x: (cx - cssW / 2) / cssH, y: -(cy - cssH / 2) / cssH };
  }

  /* The nebula drifts slowly, so it is drawn again only ten times a second, or at once
     when something it depends on changes (the scroll position, its brightness, the
     palette, the size of the window). The pointer and the click ring do not affect it. */
  var nebStale = true, nebAt = { time: -1e9, scroll: 0, intensity: -1, shift: -1, bias: -1 };
  function drawNebula() {
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, nebFbo);
    gl.viewport(0, 0, nebW, nebH);
    gl.useProgram(progN);
    gl.uniform2f(UN.uRes, nebW, nebH);
    gl.uniform1f(UN.uTime, time);
    gl.uniform1f(UN.uIntensity, intensity);
    gl.uniform1f(UN.uShift, shift);
    gl.uniform1f(UN.uScroll, scroll);
    if (cssW < 900 || cssH > cssW) gl.uniform2f(UN.uBias, 0.0, 1.0);   // narrow screens: brighter at the top
    else gl.uniform2f(UN.uBias, 1.0, 0.12);                            // wide screens: brighter on the right
    gl.uniform1f(UN.uBiasAmt, bias);
    gl.uniform3fv(UN.uColB, PAL.b);
    gl.uniform3fv(UN.uColHot, PAL.hot);
    gl.uniform3fv(UN.uHaze, PAL.haze);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(prog);
    nebStale = false;
    nebAt.time = time; nebAt.scroll = scroll; nebAt.intensity = intensity; nebAt.shift = shift; nebAt.bias = bias;
  }

  function draw() {
    if (nebStale || time - nebAt.time > 0.1 || scroll !== nebAt.scroll || Math.abs(intensity - nebAt.intensity) > 0.002 ||
        Math.abs(shift - nebAt.shift) > 0.002 || Math.abs(bias - nebAt.bias) > 0.002) drawNebula();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, nebTex);
    gl.uniform1i(U.uNeb, 0);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, time);
    gl.uniform2f(U.uMouse, mouse.x, mouse.y);
    gl.uniform1f(U.uMouseOn, mouse.on);
    gl.uniform1f(U.uIntensity, intensity);
    gl.uniform1f(U.uShift, shift);
    gl.uniform1f(U.uScroll, scroll);
    gl.uniform1f(U.uVel, vel);
    gl.uniform3f(U.uPing, ping.x, ping.y, ping.t);
    gl.uniform3fv(U.uColA, PAL.a);
    gl.uniform3fv(U.uColB, PAL.b);
    gl.uniform3fv(U.uColHot, PAL.hot);
    gl.uniform3fv(U.uBone, PAL.bone);
    gl.uniform3fv(U.uInk, PAL.ink);
    gl.uniform3fv(U.uHaze, PAL.haze);
    gl.uniform1f(U.uPx, canvas.width / Math.max(1, cssW));
    gl.uniform1f(U.uWarp, warp);
    gl.uniform1f(U.uWarpT, warpT);
    gl.uniform1f(U.uFlash, flash);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawSky();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var raw = (now - last) / 1000;
    var dt = Math.min(0.05, Math.max(0, raw));
    last = now;
    if (document.hidden) return;

    var kI = 1 - Math.exp(-dt * 3.2);
    var settling = Math.abs(intensityT - intensity) > 0.002 || Math.abs(shiftT - shift) > 0.002 ||
                   Math.abs(biasT - bias) > 0.002;
    intensity += (intensityT - intensity) * kI;
    shift += (shiftT - shift) * kI;
    bias += (biasT - bias) * kI;

    if (reduce) {
      if (dirty || settling) { draw(); dirty = false; }
      return;
    }

    var kM = 1 - Math.pow(0.002, dt);                 // frame-rate independent damping
    mouse.x += (mouse.tx - mouse.x) * kM;
    mouse.y += (mouse.ty - mouse.y) * kM;
    mouse.on += (mouse.onT - mouse.on) * (1 - Math.exp(-dt * 4));
    if (ping.t >= 0) { ping.t += dt; if (ping.t > 4.5) ping.t = -1; }

    // scroll speed, smoothed, in screen heights a second
    if (dt > 0) {
      vel += ((scroll - scrollPrev) / Math.max(dt, 0.004) - vel) * (1 - Math.exp(-dt * 9));
      if (Math.abs(vel) < 0.003) vel = 0;
    }
    scrollPrev = scroll;

    if (jump) {
      jump.t += Math.min(0.25, Math.max(0, raw));       // real time, so a slow device still arrives on schedule
      if (!jump.arrived) {
        var u = Math.min(1, jump.t / JUMP_T);
        warp = Math.pow(u, 1.7);
        if (u >= 1) {
          jump.arrived = true;
          flash = jump.cut ? 0.4 : 0.8;
          var cb = jump.cb; jump.cb = null;
          if (cb) cb();
        }
      } else {
        warp *= Math.exp(-dt * 8);
        flash *= Math.exp(-dt * 4.4);
        if (warp < 0.003 && flash < 0.004) { warp = 0; flash = 0; jump = null; }
      }
      warpT += dt * (0.04 + 1.5 * warp * warp);
    }

    var skyMoving = skyTick(dt);
    var busy = !!jump || vel !== 0 || ping.t >= 0 || skyMoving ||
               Math.abs(mouse.tx - mouse.x) > 1e-4 || Math.abs(mouse.ty - mouse.y) > 1e-4 ||
               Math.abs(mouse.onT - mouse.on) > 0.01;

    if (paused) {
      // motion is paused: the picture only changes when the visitor does something
      if (!(dirty || settling || busy)) { drewLast = false; return; }
      draw(); dirty = false;
      return;
    }
    time += dt;

    // nothing is moving except the slow drift of the nebula: ten frames a second is enough
    if (!(dirty || settling || busy)) {
      idle++;
      if (idle % 6) { drewLast = false; return; }
    }
    draw();
    dirty = false;

    // Drop resolution if the device cannot keep up. Only frames drawn back to back are
    // timed. If a lower resolution does not make frames faster, something else is limiting
    // the frame rate (low power mode, a throttled tab), so the change is undone and the
    // check stops.
    var timed = drewLast; drewLast = true;
    if (!locked && timed && raw > 0 && raw < 0.2) {
      winSum += raw; winN++;
      if (winN >= 80) {
        var avg = winSum / winN; winSum = 0; winN = 0;
        if (checking) {
          checking = false;
          if (avg > prevAvg * 0.88) { scale = prevScale; locked = true; resize(true); return; }
        }
        if (avg > 1 / 45 && scale > 0.5) {
          prevAvg = avg; prevScale = scale; checking = true;
          scale = Math.max(0.5, scale * 0.75); resize(true);
        }
      }
    }
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { resize(false); }, 120);
  });
  window.addEventListener('orientationchange', function () { setTimeout(function () { resize(true); }, 250); });

  if (!reduce) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var f = toField(e.clientX, e.clientY);
      mouse.tx = f.x; mouse.ty = f.y; mouse.onT = 1;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { mouse.onT = 0; });
    window.addEventListener('blur', function () { mouse.onT = 0; });
    window.addEventListener('pointerdown', function (e) {
      if (e.button || jump) return;
      var f = toField(e.clientX, e.clientY);
      ping.x = f.x; ping.y = f.y; ping.t = 0;
      skyTap(f.x, f.y, e.pointerType === 'touch');
    }, { passive: true });
  }

  document.addEventListener('visibilitychange', function () { last = performance.now(); dirty = true; });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', function () { if (build()) { readPalette(); resize(true); } });

  function c01(v) { v = +v; return v !== v ? 0 : v < 0 ? 0 : v > 1 ? 1 : v; }
  api.ok = true;
  api.setIntensity = function (v) { intensityT = c01(v); };
  api.setShift = function (v) { shiftT = c01(v); };
  api.setBias = function (v) { biasT = c01(v); };
  api.setScroll = function (v) { v = reduce ? 0 : +v || 0; if (v !== scroll) { scroll = v; dirty = true; } };
  api.setPaused = function (v) { paused = !!v; dirty = true; };
  api.redraw = function () { dirty = true; };
  api.readPalette = readPalette;
  // How long the page is, in screen heights of scrolling. The constellations are spread over that distance.
  api.setSpan = function (v) {
    v = +v || 0;
    if (v > 0 && Math.abs(v - span) > span * 0.02) { span = v; buildSky(); }
  };
  // The constellations, for the console: [{ name, hidden, found }]
  api.sky = function () {
    return (sky || []).map(function (o) { return { name: o.name, hidden: !!o.hidden, found: !!o.found }; });
  };
  // Light every constellation for a few seconds.
  api.flare = function (sec) { if (reduce || !sky) return; flareUntil = performance.now() + (sec || 3) * 1000; dirty = true; };
  // Forget that the hidden constellation was found.
  api.clearSaved = function () {
    try { localStorage.removeItem(SKY_KEY); } catch (e) {}
    (sky || []).forEach(function (o) { if (o.hidden) { o.found = false; o.drawn = 0; o.glow = 0; } });
    skyHold = true;
    dirty = true;
  };
  // Start the fly-through. cb runs at the moment of arrival. Returns false (and runs cb
  // at once) when it cannot play.
  api.jump = function (cb) {
    if (reduce || paused || jump) { if (cb) cb(); return false; }
    jump = { t: 0, arrived: false, cut: false, cb: cb };
    warp = 0; flash = 0;
    return true;
  };
  // Cut the fly-through short: arrive on the next frame.
  api.arrive = function () {
    if (jump && !jump.arrived) { jump.cut = jump.t < JUMP_T * 0.8; jump.t = JUMP_T; }
  };

  skyInit();
  readPalette();
  resize(true);
  requestAnimationFrame(frame);
})();
