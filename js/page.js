/* =====================================================================
   Works out which page this is (index.html, about.html or playground.html)
   and applies that page's settings from content.js: which sections it
   shows ("pages") and which effects run on it ("effects").

   It runs straight after content.js and before every other script, so the
   other scripts only ever see the settings for the page they are on.
   You should not need to edit this file.
   ===================================================================== */
(function () {
  'use strict';

  var S = window.SITE;
  if (!S || typeof S !== 'object') return;

  var FILES = { home: 'index.html', about: 'about.html', playground: 'playground.html' };
  var page = document.documentElement.getAttribute('data-page') || 'home';
  if (!FILES[page]) page = 'home';

  function names(v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x; }) : []; }

  // "pages" in content.js: the sections of each page, in order
  var P = S.pages && typeof S.pages === 'object' ? S.pages : null;
  var secs = {};
  Object.keys(FILES).forEach(function (k) { secs[k] = P ? names(P[k]) : []; });
  if (!P) secs.home = names(S.sections);                 // an older content.js with one list of sections

  S.page = page;
  S.pageFiles = FILES;
  S.pageSections = secs;
  S.sections = secs[page];

  // "effects" in content.js: each effect lists the pages it runs on. The other scripts
  // read one true-or-false setting each, so that is what they are given here.
  var FLAG = {
    hyperdrive: 'hyperdrive', solarSystem: 'showSolarSystem', cursorBoosters: 'cursorBoosters',
    clickAsteroids: 'clickAsteroids', targetPractice: 'targetPractice', constellations: 'constellations',
    movingText: 'movingText', roleLine: 'roleLine', commandConsole: 'commandConsole'
  };
  var fx = S.effects && typeof S.effects === 'object' ? S.effects : null;
  S.effectOn = {};
  Object.keys(FLAG).forEach(function (k) {
    if (fx && k in fx) {
      var v = fx[k];
      S[FLAG[k]] = v === true || names(v).indexOf(page) >= 0;
    }
    S.effectOn[k] = S[FLAG[k]] !== false;
  });
})();
