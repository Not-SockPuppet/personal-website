/* "What this page can see about you".

   A panel that lists what any website can read from a visitor's browser without
   asking: the browser and system, the screen, the time zone, the languages, the
   graphics chip and so on. It is read by the visitor's own browser at the moment
   the panel opens and is shown only to them. Nothing is stored and nothing is sent.

   It opens from the eye button in the menu bar, from the link at the foot of the
   page, and from the command console ("scan").

   The heading and the two paragraphs come from  visitorPanel  in content.js.
   Turn the panel off with  visitorPanel: { show: false }.

   Exposes window.SEEN = { on, open(), read(), line() }. read() gives the rows as
   [{ k, v }], and line() one sentence for the console's "whoami". */
(function () {
  'use strict';

  var S = window.SITE || {}, UI = window.SITE_UI;
  var cfg = S.visitorPanel || {};
  var api = window.SEEN = { on: false, open: function () {}, read: function () { return []; }, line: function () { return ''; } };
  var box = document.getElementById('seen');
  if (!UI || !box || cfg.show === false) return;

  var TEXT = {
    title: cfg.title || 'What this page can see about you',
    intro: cfg.intro || 'Any website can read the details below from a browser without asking. Each one is ordinary, but together ' +
      'they are often enough to tell one browser apart from millions of others. That is called browser fingerprinting, and it ' +
      'is one of the ways sites recognize a visitor without cookies.',
    note: cfg.note || 'This was read by your own browser when you opened this panel. None of it is stored or sent anywhere: ' +
      'this site has no analytics, no cookies, and no server code of its own.'
  };

  var nav = window.navigator || {};

  function browser() {
    var d = nav.userAgentData, ua = nav.userAgent || '', m;
    if (d && d.brands && d.brands.length) {
      var real = d.brands.filter(function (b) { return !/not.?a.?brand/i.test(b.brand); });
      var own = real.filter(function (b) { return b.brand !== 'Chromium'; })[0] || real[0];
      if (own) return own.brand + ' ' + own.version;
    }
    if ((m = /Edg(?:e|A|iOS)?\/(\d+)/.exec(ua))) return 'Microsoft Edge ' + m[1];
    if ((m = /OPR\/(\d+)/.exec(ua))) return 'Opera ' + m[1];
    if ((m = /Firefox\/(\d+)/.exec(ua))) return 'Firefox ' + m[1];
    if ((m = /FxiOS\/(\d+)/.exec(ua))) return 'Firefox ' + m[1];
    if ((m = /CriOS\/(\d+)/.exec(ua))) return 'Chrome ' + m[1];
    if ((m = /Chrome\/(\d+)/.exec(ua))) return 'Chrome ' + m[1];
    if ((m = /Version\/(\d+(?:\.\d+)?).*Safari/.exec(ua))) return 'Safari ' + m[1];
    return 'Not recognized';
  }
  function system() {
    var d = nav.userAgentData, ua = nav.userAgent || '';
    if (d && d.platform) return d.platform;
    if (/iPhone|iPod/.test(ua)) return 'iOS';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) return 'iPadOS';
    if (/Android/.test(ua)) return 'Android';
    if (/CrOS/.test(ua)) return 'ChromeOS';
    if (/Windows/.test(ua)) return 'Windows';
    if (/Mac OS X|Macintosh/.test(ua)) return 'macOS';
    if (/Linux/.test(ua)) return 'Linux';
    return 'Not recognized';
  }
  function device() {
    var touch = nav.maxTouchPoints || 0;
    var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    var kind = fine ? 'Mouse or trackpad' : 'Touch screen';
    if (fine && touch) kind += ', and a touch screen';
    return kind + (touch ? ' (' + touch + ' touch points)' : '');
  }
  function zone() {
    var name = '';
    try { name = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var off = -new Date().getTimezoneOffset(), h = Math.floor(Math.abs(off) / 60), m = Math.abs(off) % 60;
    var utc = 'UTC' + (off < 0 ? '−' : '+') + h + (m ? ':' + (m < 10 ? '0' : '') + m : '');
    return name ? name + ' (' + utc + ')' : utc;
  }
  function clock() {
    try { return new Date().toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return String(new Date()); }
  }
  function graphics() {
    try {
      var c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return '';
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return String(r || '').replace(/^ANGLE \((.*)\)$/, '$1');
    } catch (e) { return ''; }
  }
  function prefs() {
    function mq(q) { return !!(window.matchMedia && matchMedia(q).matches); }
    var out = [mq('(prefers-color-scheme: dark)') ? 'Dark mode' : 'Light mode'];
    out.push(mq('(prefers-reduced-motion: reduce)') ? 'reduced motion on' : 'reduced motion off');
    if (mq('(prefers-contrast: more)')) out.push('more contrast');
    return out.join(', ');
  }
  function tracking() {
    var out = [];
    if (nav.globalPrivacyControl) out.push('Global Privacy Control is on');
    if (nav.doNotTrack === '1' || window.doNotTrack === '1') out.push('Do Not Track is on');
    return out.length ? out.join(', ') : 'No preference sent';
  }
  function cameFrom() {
    var r = document.referrer || '';
    if (!r) return 'Not shared (typed, bookmarked, or withheld by your browser)';
    try { return new URL(r).hostname || r; } catch (e) { return r; }
  }

  // The rows. A row with an empty value is left out, since not every browser reports everything.
  function read() {
    var scr = window.screen || {}, dpr = window.devicePixelRatio || 1, con = nav.connection || {};
    var rows = [
      { k: 'Browser', v: browser() },
      { k: 'Operating system', v: system() },
      { k: 'Input', v: device() },
      { k: 'Screen', v: (scr.width || 0) + ' × ' + (scr.height || 0) + ', ' + (Math.round(dpr * 100) / 100) + '× pixel density' + (scr.colorDepth ? ', ' + scr.colorDepth + '-bit color' : '') },
      { k: 'Window', v: window.innerWidth + ' × ' + window.innerHeight },
      { k: 'Time zone', v: zone() },
      { k: 'Local time', v: clock() },
      { k: 'Languages', v: (nav.languages && nav.languages.length ? Array.prototype.slice.call(nav.languages) : [nav.language]).filter(Boolean).join(', ') },
      { k: 'Processor', v: nav.hardwareConcurrency ? nav.hardwareConcurrency + ' threads' : '' },
      { k: 'Memory', v: nav.deviceMemory ? (nav.deviceMemory >= 8 ? '8 GB or more' : 'About ' + nav.deviceMemory + ' GB') : '' },
      { k: 'Graphics', v: graphics() },
      { k: 'Display settings', v: prefs() },
      { k: 'Connection', v: con.effectiveType ? con.effectiveType.toUpperCase() + (con.downlink ? ', about ' + con.downlink + ' Mbps' : '') + (con.saveData ? ', data saver on' : '') : '' },
      { k: 'Battery', v: battery, id: 'battery' },
      { k: 'Came from', v: cameFrom() },
      { k: 'Tracking preference', v: tracking() },
      { k: 'Cookies', v: (nav.cookieEnabled ? 'Allowed by your browser' : 'Blocked by your browser') + '. This site sets none.' }
    ];
    return rows.filter(function (r) { return r.v; });
  }
  // What a page cannot read by itself, so the list does not overstate things.
  var CANNOT = [
    { k: 'IP address', v: 'Not visible to this page. The company that hosts a website sees the IP address of every request, and with it a rough location.' },
    { k: 'Exact location, camera, microphone', v: 'Only after you allow it in a prompt from your browser. This site never asks.' }
  ];

  // The battery level takes a moment to arrive, and only some browsers give it at all.
  var battery = '';
  function askBattery(done) {
    if (!nav.getBattery) return;
    try {
      nav.getBattery().then(function (b) {
        battery = Math.round(b.level * 100) + '%' + (b.charging ? ', charging' : ', on battery');
        done();
      }, function () {});
    } catch (e) {}
  }

  var title = document.getElementById('seenTitle'), intro = document.getElementById('seenIntro');
  var listEl = document.getElementById('seenList'), cannotEl = document.getElementById('seenCannot'), note = document.getElementById('seenNote');
  var close = document.getElementById('seenClose'), open = false, opener = null;

  function rowsInto(el, rows) {
    el.textContent = '';
    rows.forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = r.k; dd.textContent = r.v;
      el.appendChild(dt); el.appendChild(dd);
    });
  }
  function fill() { rowsInto(listEl, read()); }

  function show(from) {
    if (open) return;
    open = true; opener = from && from.focus ? from : document.activeElement;
    title.textContent = TEXT.title; intro.textContent = TEXT.intro; note.textContent = TEXT.note;
    fill();
    rowsInto(cannotEl, CANNOT);
    askBattery(function () { if (open) fill(); });
    box.hidden = false;
    box.scrollTop = 0;
    requestAnimationFrame(function () { box.classList.add('is-open'); });
    UI.cover(true);
    close.focus();
  }
  function hide() {
    if (!open) return;
    open = false;
    box.classList.remove('is-open');
    UI.cover(false);
    setTimeout(function () { if (!open) box.hidden = true; }, 360);
    // the opener may have been in the mobile menu, which has closed since
    var back = opener && opener.isConnected && opener.offsetParent !== null ? opener : document.getElementById('navToggle');
    if (back && back.offsetParent === null) back = document.getElementById('seenBtn');
    if (back && back.focus) back.focus();
  }
  close.addEventListener('click', hide);
  box.addEventListener('click', function (e) { if (e.target === box) hide(); });
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { e.stopPropagation(); hide(); }
    if (e.key === 'Tab') { e.preventDefault(); close.focus(); }     // the close button is the only control
  });

  api.on = true;
  api.open = show;
  api.read = read;
  api.line = function () {
    var scr = window.screen || {}, langs = (nav.languages && nav.languages.length ? Array.prototype.slice.call(nav.languages) : [nav.language]).filter(Boolean);
    return browser() + ' on ' + system() + '. Screen ' + (scr.width || 0) + ' × ' + (scr.height || 0) + '. Time zone ' + zone() +
      '. ' + (langs.length ? 'Languages ' + langs.join(', ') + '.' : '');
  };
  UI.enable('seen', show);
})();
