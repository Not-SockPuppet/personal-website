/* Command console.

   A small terminal that opens over the bottom corner of the page. Press / (or `),
   or use the button in the menu bar or the link at the foot of the page. Type
   "help" for the list of commands: jump to a section, change the palette, pause
   the motion, see the scores, open the "what this page can see" panel, print the
   résumé, and so on. Tab completes a command or a section name, the up and down
   arrows bring back earlier commands, and Esc closes it.

   Nothing typed here leaves the page. Turn it off with  commandConsole: false  in
   content.js. To add a command, add an entry to COMMANDS below. */
(function () {
  'use strict';

  var S = window.SITE || {}, UI = window.SITE_UI;
  if (!UI || S.commandConsole === false) return;

  var box = null, out = null, input = null, open = false, opener = null;
  var history = [], hAt = 0;

  function say(text, cls) {
    var p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text;
    out.appendChild(p);
    return p;
  }
  function link(label, href) {
    var p = document.createElement('p'), a = document.createElement('a');
    a.textContent = label; a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    p.appendChild(a); out.appendChild(p);
  }
  function table(rows) {                                 // two columns, the first padded to line up
    var w = 0;
    rows.forEach(function (r) { if (r[0].length > w) w = r[0].length; });
    rows.forEach(function (r) { say(r[0] + new Array(w - r[0].length + 3).join(' ') + r[1]); });
  }
  function names() { return UI.sections().map(function (s) { return s.id; }); }
  function pct(a, b) { return b ? ' (' + Math.round(a / b * 100) + '%)' : ''; }

  var COMMANDS = {
    help: { text: 'list the commands', run: function () {
      table(Object.keys(COMMANDS).filter(function (k) { return !COMMANDS[k].quiet && (!COMMANDS[k].when || COMMANDS[k].when()); })
        .map(function (k) { return [k + (COMMANDS[k].arg ? ' ' + COMMANDS[k].arg : ''), COMMANDS[k].text]; }));
      say('Tab completes, the arrow keys recall, Esc closes.', 'dim');
    } },
    ls: { text: 'list the sections', run: function () {
      table(UI.sections().map(function (s) { return [s.id, s.label]; }));
    } },
    goto: { arg: '<section>', text: 'go to a section', options: names, run: function (a) {
      if (!a[0]) { say('Go where? Try: goto ' + names().slice(1, 4).join(', goto ') + '. "ls" lists them all.'); return; }
      var want = a.join(' ').toLowerCase(), all = UI.sections();
      var hit = all.filter(function (s) { return s.id === want || s.label.toLowerCase() === want; })[0] ||
                all.filter(function (s) { return s.id.indexOf(want) === 0 || s.label.toLowerCase().indexOf(want) === 0; })[0];
      if (hit && UI.go(hit.id)) say('Going to ' + hit.label + '.'); else say('There is no section called "' + a.join(' ') + '". "ls" lists them.');
    } },
    whoami: { text: 'what this page can tell about your browser', run: function () {
      if (window.SEEN && window.SEEN.on) { say(window.SEEN.line()); say('"scan" opens the full list. None of it is stored or sent.', 'dim'); }
      else say('A visitor.');
    } },
    scan: { text: 'open the full list of what this page can see', when: function () { return !!(window.SEEN && window.SEEN.on); }, run: function () {
      shut(true); window.SEEN.open(document.getElementById('conBtn'));
    } },
    theme: { arg: '<name>', text: 'change the palette: ' + UI.themes.join(', '), options: function () { return UI.themes; }, run: function (a) {
      if (!a[0]) { say('The palette is ' + UI.theme() + '. The others: ' + UI.themes.filter(function (t) { return t !== UI.theme(); }).join(', ') + '.'); return; }
      if (UI.setTheme(a[0].toLowerCase())) say('Palette set to ' + a[0].toLowerCase() + '.'); else say('There is no palette called "' + a[0] + '". Try: ' + UI.themes.join(', ') + '.');
    } },
    pause: { text: 'stop everything that moves by itself', when: function () { return !UI.reduce; }, run: function () {
      say(UI.setPaused(true) ? 'Motion paused. "play" starts it again.' : 'Motion is already off.');
    } },
    play: { text: 'start the motion again', when: function () { return !UI.reduce; }, run: function () {
      say(UI.setPaused(false) ? 'Motion on.' : 'Motion is switched off by your system settings.');
    } },
    stats: { text: 'top speed, targets hit, constellations found', run: function () {
      var B = window.BOOST, I = window.IMPACT, sky = window.FIELD ? window.FIELD.sky() : [];
      if (B && B.on) say(B.record >= 1 ? 'Top speed: ' + (B.best >= 1 ? Math.round(B.best) + ' mph this visit, ' : 'none yet this visit, ') + Math.round(B.record) + ' mph on record.'
                                      : 'Top speed: none yet. Move the pointer fast, then stop.');
      else say('Top speed: needs a mouse or trackpad.');
      if (I && I.on && I.targets) say(I.allShots ? 'Targets: ' + I.hits + ' hit from ' + I.shots + (I.shots === 1 ? ' throw' : ' throws') + ' this visit' + pct(I.hits, I.shots) +
        ', ' + I.allHits + ' from ' + I.allShots + ' over every visit' + pct(I.allHits, I.allShots) + '.'
        : 'Targets: none thrown at yet. One drifts across the screen every so often.');
      if (I && I.on && I.targets) say('Rank: ' + (I.rank ? I.ranks[I.rank - 1].name + ' (' + I.rank + ' of ' + I.ranks.length + ').' : 'none yet.') +
        (I.next ? ' ' + I.ranks[I.rank].name + ' at ' + I.next + ' hits.' : ' That is the highest.'));
      var hidden = sky.filter(function (o) { return o.hidden; })[0];
      if (sky.length) say('Constellations: ' + sky.filter(function (o) { return !o.hidden; }).length + ' on show' + (hidden ? ', and one hidden (' + (hidden.found ? 'found' : 'not found yet') + ').' : '.'));
      say('These are saved in this browser only. "reset" clears them.', 'dim');
    } },
    sky: { text: 'the constellations in the background', when: function () { return !!(window.FIELD && window.FIELD.sky().length); }, run: function () {
      var sky = window.FIELD.sky(), hidden = sky.filter(function (o) { return o.hidden; })[0];
      say(sky.filter(function (o) { return !o.hidden; }).map(function (o) { return o.name; }).join(', ') + '.');
      say('They are spread down the page, so different ones are in view as you scroll. ' + (UI.fine ? 'Point at' : 'Tap') + ' one to see its name.', 'dim');
      if (hidden) say(hidden.found ? 'You found the hidden one: ' + hidden.name + '.' : 'One more has stars but no lines yet. It is near the end of the page; ' + (UI.fine ? 'point at it.' : 'tap it.'));
    } },
    fire: { text: 'throw an asteroid', when: function () { return !!(window.IMPACT && window.IMPACT.on); }, run: function () {
      var I = window.IMPACT.read();
      if (I.paused) say('Motion is paused. "play" first.');
      else if (I.empty) say('Reloading: ' + I.left.toFixed(1) + ' seconds.');
      else { window.IMPACT.fire(); say('Thrown. ' + window.IMPACT.read().ammo + ' left.'); }
    } },
    warp: { text: 'play the fly-through again', when: function () { return !!(window.FIELD && window.FIELD.ok) && !UI.reduce; }, run: function () {
      say(window.FIELD.jump() ? 'Playing the fly-through.' : 'Not while motion is paused.');
    } },
    resume: { text: 'one-page résumé, to print or save as a PDF', when: function () { return !!UI.actions.resume; }, run: function () {
      say('Opening the print window. Choose "Save as PDF" there to keep a copy.');
      setTimeout(UI.resume, 250);
    } },
    contact: { text: 'how to reach me', run: function () {
      if (S.email) link(S.email, 'mailto:' + S.email);
      (S.links || []).forEach(function (l) { if (l && l.url) link(l.label + ': ' + l.url.replace(/^https?:\/\/(www\.)?/, ''), l.url); });
      say('"goto contact" scrolls to the contact section.', 'dim');
    } },
    about: { text: 'a short introduction', run: function () { say(String(S.intro || '').replace(/\[\[(.+?)\]\]/g, '$1') || String(S.name || '')); } },
    reset: { text: 'clear the scores saved in this browser', run: function () {
      if (window.BOOST) window.BOOST.clearSaved();
      if (window.IMPACT) window.IMPACT.clearSaved();
      if (window.FIELD) window.FIELD.clearSaved();
      say('Cleared: the speed record, the target totals, and the hidden constellation.');
    } },
    clear: { text: 'clear this window', run: function () { out.textContent = ''; } },
    exit: { text: 'close the console', run: function () { shut(); } },
    // not listed by "help"
    cd: { quiet: true, run: function (a) { COMMANDS.goto.run(a); } },
    open: { quiet: true, run: function (a) { COMMANDS.goto.run(a); } },
    quit: { quiet: true, run: function () { shut(); } },
    sudo: { quiet: true, run: function () { say('Permission denied.'); } },
    // plays the display for a rank (1 to 4) without changing the score
    rank: { quiet: true, run: function (a) {
      var I = window.IMPACT, n = parseInt(a[0], 10);
      if (!I || !I.on || !I.targets) { say('Target practice is off.'); return; }
      if (!(n >= 1 && n <= I.ranks.length)) { say(I.ranks.map(function (r, i) { return (i + 1) + ' ' + r.name + ', ' + r.at + ' hits'; }).join('. ') + '. "rank 2" plays the display for the second.'); return; }
      say(I.celebrate(n) ? 'Playing the display for ' + I.ranks[n - 1].name + '. Your score is unchanged.' : 'Motion is paused.');
    } }
  };

  function run(line) {
    line = line.trim();
    if (!line) return;
    say('> ' + line, 'cmd');
    history.push(line); if (history.length > 50) history.shift();
    hAt = history.length;
    var parts = line.split(/\s+/), name = parts.shift().toLowerCase(), c = COMMANDS[name];
    if (!c || (c.when && !c.when())) say('Unknown command: ' + name + '. Type "help" for the list.');
    else { try { c.run(parts); } catch (e) { say('That command failed.'); } }
    if (out) out.scrollTop = out.scrollHeight;
  }

  // Tab: finish the command, or the section or palette name after it
  function complete() {
    var v = input.value, parts = v.split(/\s+/), pool, word;
    if (parts.length <= 1) { word = parts[0].toLowerCase(); pool = Object.keys(COMMANDS).filter(function (k) { return !COMMANDS[k].quiet && (!COMMANDS[k].when || COMMANDS[k].when()); }); }
    else {
      var c = COMMANDS[parts[0].toLowerCase()];
      if (!c || !c.options) return;
      word = parts[parts.length - 1].toLowerCase(); pool = c.options();
    }
    var hits = pool.filter(function (k) { return k.indexOf(word) === 0; });
    if (!hits.length) return;
    if (hits.length === 1) { parts[parts.length - 1] = hits[0]; input.value = parts.join(' ') + ' '; return; }
    say(hits.join('   '), 'dim');
    out.scrollTop = out.scrollHeight;
  }

  function build() {
    box = document.createElement('div');
    box.className = 'con mono'; box.id = 'con';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Command console');
    box.innerHTML =
      '<div class="con-bar"><span>Console</span><button class="con-x" type="button" data-trk="Close console">Close</button></div>' +
      '<div class="con-out" role="log" aria-live="polite" tabindex="0" aria-label="Console output"></div>' +
      '<form class="con-in" autocomplete="off"><label for="conIn" aria-hidden="true">&gt;</label>' +
      '<input id="conIn" type="text" aria-label="Command" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></form>';
    document.body.appendChild(box);
    out = box.querySelector('.con-out'); input = box.querySelector('input');
    box.querySelector('.con-x').addEventListener('click', function () { shut(); });
    box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; run(v); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Tab' && !e.shiftKey && input.value) { e.preventDefault(); complete(); }
      else if (e.key === 'ArrowUp') { if (hAt > 0) { hAt--; input.value = history[hAt]; e.preventDefault(); } }
      else if (e.key === 'ArrowDown') { if (hAt < history.length) { hAt++; input.value = history[hAt] || ''; e.preventDefault(); } }
    });
    out.addEventListener('click', function (e) { if (!(e.target.closest && e.target.closest('a')) && !String(window.getSelection && window.getSelection()).length) input.focus(); });
    say(String(S.name || 'Console').trim() + '. Type "help" for the list of commands.', 'dim');
  }

  function show(from) {
    if (open) { input.focus(); return; }
    if (!box) build();
    open = true; opener = from && from.focus ? from : document.activeElement;
    box.hidden = false;
    requestAnimationFrame(function () { box.classList.add('is-open'); });
    input.focus({ preventScroll: true });
  }
  function shut(quiet) {
    if (!open) return;
    open = false;
    box.classList.remove('is-open');
    setTimeout(function () { if (!open) box.hidden = true; }, 260);
    if (quiet) return;
    var back = opener && opener.isConnected && opener.offsetParent !== null && opener !== document.body ? opener : null;
    if (back && back.focus) back.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  document.addEventListener('keydown', function (e) {
    if (open && e.key === 'Escape') { e.stopPropagation(); shut(); return; }
    if (open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== '/' && e.key !== '`') return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.documentElement.classList.contains('intro') || document.documentElement.style.overflow === 'hidden') return;   // not over the fly-through or another panel
    e.preventDefault();
    show();
  });

  window.CONSOLE = { open: show, close: shut, run: function (line) { if (!box) build(); run(line); } };
  UI.enable('console', show);
})();
