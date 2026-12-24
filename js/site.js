/* =====================================================================
   Builds each page (index.html, about.html, playground.html) from content.js,
   finds the photos, and runs the effects. js/page.js has already worked out
   which page this is and which sections and effects belong on it.
   You should not need to edit this file. Text and photos are set in
   content.js and the images/ folder.
   ===================================================================== */
(function () {
  'use strict';

  var S = window.SITE;
  var root = document.documentElement;
  var F = window.FIELD || { setIntensity: function () {}, setShift: function () {}, setScroll: function () {}, setBias: function () {}, redraw: function () {}, readPalette: function () {}, setPaused: function () {}, setSpan: function () {}, clearSaved: function () {}, sky: function () { return []; }, jump: function (cb) { if (cb) cb(); return false; }, arrive: function () {} };

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // [[text]] in content.js becomes a redaction bar that wipes away
  function rich(s) { return esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="redact">$1</span>'); }
  function plain(s) { return String(s == null ? '' : s).replace(/\[\[(.+?)\]\]/g, '$1'); }
  function list(v) { return Array.isArray(v) ? v.filter(function (x) { return x != null && x !== ''; }) : []; }

  if (!S || typeof S !== 'object') {
    var m = document.getElementById('main');
    if (m) {
      m.innerHTML = '<div class="content-error"><h1>content.js could not be read</h1>' +
        '<p>There is a typing mistake in <code>content.js</code>. The usual causes are a missing comma at the end of a line ' +
        'or a missing quotation mark. Undo your last change, or check the lines you edited most recently.</p></div>';
    }
    root.classList.add('loaded');
    return;
  }

  var reduce = !!window.REDUCE_MOTION;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var showEmpty = S.showEmptyPhotoSlots !== false;

  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
  var PH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="8.5" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 3-3 4 4"/></svg>';
  var EXT = ['.jpg', '.jpeg', '.png', '.webp', '.JPG', '.JPEG', '.PNG'];
  var HAS_EXT = /\.(jpe?g|png|webp|gif|avif|svg)$/i;

  /* ------------------------------------------------------------------
     Photo frames
     ------------------------------------------------------------------ */
  var figNo = 0;
  function frameHTML(name, o) {
    o = o || {};
    if (!name) return '';
    if (!o.noCaption) figNo++;
    var file = 'images/' + (HAS_EXT.test(name) ? name : name + '.jpg');
    var alt = o.alt || o.caption || '';
    return '<figure class="frame is-empty' + (o.fit === 'contain' ? ' fit-contain' : '') + '" data-img="' + esc(name) + '"' + (o.ar ? ' style="--ar:' + o.ar + '"' : '') + '>' +
      '<div class="frame-wrap">' +
        '<div class="frame-box">' +
          '<button class="frame-btn" type="button" data-trk="View image" aria-label="View larger' + (alt ? ': ' + esc(alt) : '') + '">' +
            '<img alt="' + esc(alt) + '" decoding="async"' + (o.focus ? ' style="object-position:' + esc(o.focus) + '"' : '') + '></button>' +
          '<div class="frame-ph" aria-hidden="true">' + PH_ICON + '<span>Add photo</span><b>' + esc(file) + '</b>' +
            (o.hint ? '<em>' + esc(o.hint) + '</em>' : '') + '</div>' +
        '</div>' +
        '<i class="c c-tl"></i><i class="c c-tr"></i><i class="c c-bl"></i><i class="c c-br"></i>' +
      '</div>' +
      (o.noCaption ? '' : '<figcaption><span>Fig. ' + pad2(figNo) + '</span><span>' + esc(o.caption || '') + '</span></figcaption>') +
    '</figure>';
  }

  function onMissing(fr) {
    var li = fr.closest('.gallery li');
    if (li) {
      li.remove();
      if (!$('.gallery li')) { var gw = $('#galleryWrap'); if (gw) gw.hidden = true; }
      return;
    }
    var item = fr.closest('.press-item');
    if (item) {
      if (item.getAttribute('data-empty') === '1') {
        var owner = item.closest('section');
        item.remove();
        if (owner && !$('.press-item', owner)) { owner.hidden = true; renumber(); }
      } else {
        var clip = fr.closest('.press-clip'); if (clip) clip.hidden = true;
      }
      return;
    }
    var photo = fr.closest('.profile-photo, .hero-photo');
    if (photo) { photo.hidden = true; photo.parentElement.classList.add('no-photo'); }
  }

  function hidePress() {
    var p = $('#press'); if (p) p.hidden = true;
    renumber();
  }

  /* ------------------------------------------------------------------
     Section order: set by "sections" in content.js
     ------------------------------------------------------------------ */
  var LABELS = {
    profile: 'About', research: 'Research', experience: 'Experience', projects: 'My work',
    press: 'Press', speaking: 'Speaking', beyond: 'Beyond work', recognition: 'Recognition', toolkit: 'Toolkit'
  };
  var JUMPS = { quote: { id: 'quote', name: 'the quote' }, books: { id: 'shelfWrap', name: 'the bookshelf' } };
  var order = [];

  /* The pages of the site (js/page.js reads them from content.js). */
  var PAGE = S.page || 'home';
  var MULTI = !!S.pageSections;                          // false only with an older, one-page content.js
  var FILES = S.pageFiles || { home: 'index.html' };
  var PSECS = S.pageSections || { home: list(S.sections) };
  var PAGE_LABELS = { home: 'Home', about: 'About', playground: 'Playground' };

  // the page a section is on ('' if it is on none)
  function pageOf(id) {
    if (id === 'shelfWrap') id = 'beyond';
    if (id === 'quote') id = (S.quote && S.quote.after) || 'projects';
    if (id === 'contact' || id === 'top') return PAGE;
    for (var k in PSECS) { if (list(PSECS[k]).indexOf(id) >= 0) return k; }
    return '';
  }
  // the address that reaches a section from this page: "#press" here, "index.html#press" from another page
  function hrefTo(id) {
    var pg = pageOf(id);
    if (!pg) return '';
    return (pg === PAGE ? '' : FILES[pg]) + '#' + id;
  }
  // a section that has nothing in it is hidden on its own page, so other pages leave it out of their menus too
  function hasContent(id) {
    if (id === 'press') return list(S.press).length > 0;
    if (id === 'speaking') return list(S.talks).length > 0;
    return true;
  }

  function arrange() {
    var main = $('#main'), contact = $('#contact'), quote = $('#quote');
    order = list(S.sections).filter(function (id, i, a) { return LABELS[id] && $('#' + id) && a.indexOf(id) === i; });
    if (!order.length && !MULTI) order = Object.keys(LABELS);
    Object.keys(LABELS).forEach(function (id) {
      var el = $('#' + id);
      if (el && order.indexOf(id) < 0) el.hidden = true;
    });
    order.forEach(function (id) { main.insertBefore($('#' + id), contact); });
    if (quote) {
      var after = $('#' + ((S.quote && S.quote.after) || 'projects'));
      if (after && !after.hidden && after.nextElementSibling) main.insertBefore(quote, after.nextElementSibling);
      else if (MULTI) quote.hidden = true;               // the section it follows is on another page
      else main.insertBefore(quote, contact);
    }
    // Only the home page opens with the name and introduction. The About page opens with
    // its first section, and the Playground page with a heading of its own.
    var hero = $('.hero'), head = $('#pageHead'), play = $('#play');
    if (hero && PAGE !== 'home') { hero.hidden = true; hero.removeAttribute('id'); }
    if (head) head.hidden = PAGE !== 'playground';
    if (play) play.hidden = PAGE !== 'playground';
    renumber();
  }

  // Numbers and menus only count the sections that are showing.
  function renumber() {
    var shown = order.filter(function (id) { var el = $('#' + id); return el && !el.hidden; });
    shown.forEach(function (id, i) {
      $$('.sec-no', $('#' + id)).forEach(function (n) { n.textContent = pad2(i + 1); });
    });
    $$('#contact .sec-no').forEach(function (n) { n.textContent = pad2(shown.length + 1); });
    // The menu is the same on every page: the sections of the home page, then the other pages.
    var links = [];
    if (MULTI) {
      list(PSECS.home).forEach(function (id) {
        if (!LABELS[id] || !$('#' + id)) return;
        if (PAGE === 'home' ? shown.indexOf(id) < 0 : !hasContent(id)) return;
        links.push({ href: (PAGE === 'home' ? '' : FILES.home) + '#' + id, label: LABELS[id] });
      });
      ['about', 'playground'].forEach(function (pg) {
        if (pg === 'about' && !list(PSECS.about).length) return;
        links.push({ href: pg === PAGE ? '#top' : FILES[pg], label: PAGE_LABELS[pg], here: pg === PAGE });
      });
    } else {
      links = shown.map(function (id) { return { href: '#' + id, label: LABELS[id] }; });
    }
    function attrs(l) { return 'href="' + l.href + '"' + (l.here ? ' data-here aria-current="page" class="is-active"' : ''); }
    var nav = $('#navLinks'), menu = $('#menuLinks');
    if (nav) nav.innerHTML = links.map(function (l) { return '<a ' + attrs(l) + '>' + l.label + '</a>'; }).join('');
    var mlinks = (PAGE === 'home' ? [] : [{ href: FILES.home, label: 'Home' }]).concat(links, [{ href: '#contact', label: 'Contact' }]);
    if (menu) menu.innerHTML = mlinks.map(function (l, i) {
      return '<a ' + attrs(l) + '><i class="mono">' + pad2(i + 1) + '</i>' + l.label + '</a>';
    }).join('');
    var rail = $('#rail');
    if (rail) {
      // the scale: a tick every 2% of the page, a slightly longer one every 10%
      var scale = '';
      for (var k = 0; k <= 50; k++) scale += '<i' + (k % 5 ? '' : ' class="maj"') + ' style="top:' + (k * 2) + '%"></i>';
      rail.innerHTML = '<div class="rail-ticks">' + scale + '</div>' + shown.concat(['contact']).map(function (id, i) {
        var name = LABELS[id] || 'Contact';
        return '<a href="#' + id + '" tabindex="-1" data-rail="' + id + '" data-trk="Go to ' + name + '"><span>' + pad2(i + 1) + '  ' + name + '</span></a>';
      }).join('') + '<i class="rail-pos"><b>00</b></i>';
    }
    railItems = null;
    if (typeof afterRenumber === 'function') afterRenumber();
  }
  var afterRenumber = null, railItems = null;

  function probe(fr) {
    if (fr._probed) return; fr._probed = true;
    var name = fr.getAttribute('data-img');
    // The file named in content.js is tried first. If it is not there (a photo was
    // replaced by one with a different ending, or no ending was written), the same
    // name is tried with each of the other endings.
    var stem = name.replace(HAS_EXT, '');
    var names = EXT.map(function (e) { return stem + e; }).filter(function (n) { return n !== name; });
    if (stem !== name) names.unshift(name);
    var img = $('img', fr), i = 0;
    (function next() {
      if (i >= names.length) {
        if (!showEmpty) { fr.classList.add('is-missing'); onMissing(fr); requestMeasure(); }
        return;
      }
      var src = 'images/' + names[i++];
      var t = new Image();
      t.onload = function () {
        img.src = src;
        fr.classList.remove('is-empty'); fr.classList.add('is-loaded');
        // a photo set into a card's corner keeps its own shape, so a diagram is shown whole
        if (fr.closest('.card-inset') && t.naturalWidth && t.naturalHeight) {
          fr.style.setProperty('--ar', t.naturalWidth + ' / ' + t.naturalHeight);
        }
        var item = fr.closest('.press-item');
        if (item) {
          item.classList.add('has-img');
          // a clipping is shown whole, in its own shape, never cropped
          if (t.naturalWidth && t.naturalHeight) {
            fr.style.setProperty('--ar', t.naturalWidth + ' / ' + t.naturalHeight);
            item.classList.toggle('is-wide', t.naturalWidth > t.naturalHeight * 1.1);
          }
        }
        requestMeasure();
      };
      t.onerror = next;
      t.src = src;
    })();
  }

  function initImages() {
    // Photos are looked up one section at a time, shortly before that section scrolls into view.
    var groups = $$('.sec, .hz');
    if (!('IntersectionObserver' in window)) { $$('.frame[data-img]').forEach(probe); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.frame[data-img]', e.target).forEach(probe);
        io.unobserve(e.target);
      });
    }, { rootMargin: '1400px 0px' });
    groups.forEach(function (g) { io.observe(g); });
  }

  /* ------------------------------------------------------------------
     Render
     ------------------------------------------------------------------ */
  function render() {
    arrange();
    var name = String(S.name || 'Your Name').trim();
    document.title = PAGE === 'home' ? name + (S.tagline ? ' | ' + S.tagline : '')
      : (PAGE === 'playground' ? ((S.playground || {}).title || 'Playground') : PAGE_LABELS[PAGE]) + ' | ' + name;
    // on the other pages the name in the corner leads back to the home page
    if (PAGE !== 'home') $$('.nav-id').forEach(function (a) { a.setAttribute('href', FILES.home); a.setAttribute('aria-label', name + ', home page'); });

    $$('[data-c="name"]').forEach(function (e) { e.textContent = name; });
    $$('[data-c="status"]').forEach(function (e) { e.textContent = S.status || ''; if (!S.status) e.hidden = true; });
    $$('[data-c="intro"]').forEach(function (e) { e.textContent = plain(S.intro); });
    $$('[data-c="contactText"]').forEach(function (e) { e.textContent = (S.contact && S.contact.text) || ''; });
    var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
    var tag = $('#heroTag'); if (tag) tag.textContent = 'Portfolio / ' + new Date().getFullYear();

    // hero name: first name upright, the rest in italic and in the accent colour
    var parts = name.split(/\s+/), first = parts.shift(), rest = parts.join(' ');
    $('#heroName').innerHTML =
      '<span class="hn-line"><span class="hn-in">' + esc(first) + '</span></span>' +
      (rest ? ' <span class="hn-line it"><span class="hn-in">' + esc(rest) + '</span></span>' : '');
    $('#heroName').classList.add('is-set');

    var roles = S.roleLine === false ? [] : list(S.roles);
    $('#heroRolesText').textContent = roles.length ? 'Roles: ' + roles.join(', ') + '.' : '';
    $('#heroRole').textContent = roles[0] || '';
    if (!roles.length) { $('.hero-roles').hidden = true; $('#heroRolesText').hidden = true; }

    // areas of expertise, as points under the introduction
    var pts = $('#heroPoints');
    if (pts) {
      var ex = list(S.expertise);
      pts.innerHTML = ex.map(function (x) {
        if (typeof x === 'string') x = { title: x };
        return '<li><b>' + esc(plain(x.title || '')) + '</b>' + (x.text ? '<span>' + esc(plain(x.text)) + '</span>' : '') + '</li>';
      }).join('');
      pts.hidden = !ex.length;
    }

    $('#heroStats').innerHTML = list(S.stats).map(function (s, i) {
      return '<li style="--i:' + i + '"><b data-stat>' + esc(s.value) + '</b><span>' + esc(s.label) + '</span></li>';
    }).join('');

    // marquee
    var kit = S.toolkit || {};
    if (S.movingText === false) { var mqBox = $('#marquee'); if (mqBox) mqBox.hidden = true; }
    var rows = [list(S.fields), list(kit.tools).concat(list(kit.areas))];
    $$('.mq-row').forEach(function (row, i) {
      var items = rows[i] || [];
      if (!items.length) { row.hidden = true; return; }
      $('.mq-in', row).innerHTML = items.map(function (t) { return '<span class="mq-item"><span>' + esc(t) + '</span><i></i></span>'; }).join('');
    });

    // 01 profile
    var P = S.profile || {};
    // the portrait goes beside the introduction at the top of the home page, and in this section on the About page
    var atTop = !!P.image && P.imageAtTop !== false, hp = $('#heroPhoto');
    if (hp) {
      if (atTop && PAGE === 'home') {
        hp.innerHTML = frameHTML(P.image, { ar: '3/4', noCaption: true, alt: 'Portrait of ' + name, hint: 'Tall photo, 3:4', focus: P.imageFocus });
        probe($('.frame', hp));                             // it is in view from the start, so it is looked up at once
      } else { hp.hidden = true; hp.parentElement.classList.add('no-photo'); }
    }
    var inProfile = !!P.image && (MULTI ? PAGE !== 'home' : !atTop);
    $('#profilePhoto').innerHTML = inProfile ? frameHTML(P.image, { ar: '3/4', caption: P.imageCaption, alt: 'Portrait of ' + name, hint: 'Tall photo, 3:4', focus: P.imageFocus }) : '';
    if (!inProfile) { $('#profilePhoto').hidden = true; $('.profile').classList.add('no-photo'); }
    // the About page has no heading above its first section, so that section's title is the page's main heading
    if (MULTI && PAGE !== 'home' && order[0]) {
      var firstTitle = $('#' + order[0] + ' .sec-title');
      if (firstTitle) { firstTitle.setAttribute('role', 'heading'); firstTitle.setAttribute('aria-level', '1'); }
    }
    $('#profileLead').textContent = plain(P.lead);
    $('#profileBody').innerHTML = list(P.paragraphs).map(function (p) { return '<p class="rv">' + rich(p) + '</p>'; }).join('');
    var jumps = P.interestLinks || {};
    $('#profileInterests').innerHTML = list(P.interests).map(function (t) {
      var to = JUMPS[jumps[t]] || (LABELS[jumps[t]] ? { id: jumps[t], name: LABELS[jumps[t]] } : null);
      var href = to ? hrefTo(to.id) : '';
      return href ? '<li class="is-act"><a href="' + href + '" data-trk="Go to ' + esc(to.name) + '">' + esc(t) + '</a></li>'
                  : '<li>' + esc(t) + '</li>';
    }).join('');

    // The outcome of a job or a project: a short label and one line. An empty one shows a
    // reminder on your own copy (showEmptyPhotoSlots: true) and nothing on the published site.
    function resultHTML(r) {
      if (r) return '<p class="result"><b>Result</b><span>' + rich(r) + '</span></p>';
      return showEmpty ? '<p class="result is-todo" title="Add the result in content.js"><b>Result</b><span>Add one in content.js</span></p>' : '';
    }

    // 02 experience
    $('#xpList').innerHTML = list(S.experience).map(function (x, i) {
      var now = /current|present|now/i.test(x.when || '');
      return '<li class="xp-row rv">' +
        '<span class="xp-no mono" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<div class="xp-main"><h3 class="xp-org">' + esc(x.org) + '</h3><p class="xp-role mono">' + esc(x.role) + '</p></div>' +
        '<div class="xp-body">' + (x.text ? '<p>' + rich(x.text) + '</p>' : '') +
          (list(x.points).length ? '<ul>' + list(x.points).map(function (p) { return '<li>' + rich(p) + '</li>'; }).join('') + '</ul>' : '') +
          resultHTML(x.result) + '</div>' +
        '<span class="xp-when mono' + (now ? ' is-now' : '') + '">' + esc(x.when || '') + '</span>' +
      '</li>';
    }).join('');

    // 03 projects
    var projects = list(S.projects);
    $('#hzTotal').textContent = pad2(projects.length);
    $('#hzTrack').innerHTML = projects.map(function (p, i) {
      return '<li class="card rv">' +
        '<div class="card-media' + (p.image2 ? ' has-inset' : '') + '">' +
          frameHTML(p.image, { ar: '4/3', noCaption: true, alt: p.imageAlt || p.title, focus: p.imageFocus, fit: p.imageFit }) +
          (p.image2 ? '<div class="card-inset">' + frameHTML(p.image2, { ar: '4/3', noCaption: true, alt: p.image2Alt || p.title, focus: p.image2Focus }) + '</div>' : '') +
        '</div>' +
        '<div class="card-body">' +
          '<p class="card-kind"><i>' + pad2(i + 1) + '</i><span>' + esc(p.kind || '') + '</span></p>' +
          '<h3 class="card-title">' + esc(p.title) + '</h3>' +
          '<p class="card-text">' + rich(p.text) + '</p>' +
          resultHTML(p.result) +
          (p.url ? '<a class="card-link" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.linkText || 'Open') + ARROW + '</a>' : '') +
        '</div></li>';
    }).join('');

    // research and development
    var R = S.research || {};
    $('#researchLead').textContent = plain(R.lead);
    $('#researchAreas').innerHTML = list(R.areas).map(function (r, i) {
      var live = /active|ongoing|current/i.test(r.status || '');
      return '<li class="area rv" style="--i:' + (i % 3) + '" data-trk="R&amp;D ' + pad2(i + 1) + '">' +
        '<p class="area-top mono"><span class="area-id">R&amp;D ' + pad2(i + 1) + '</span>' +
          (r.status ? '<span class="area-status' + (live ? ' is-live' : '') + '">' + esc(r.status) + '</span>' : '') + '</p>' +
        '<h3>' + esc(r.title) + '</h3>' +
        (r.where ? '<p class="area-where mono">' + esc(r.where) + '</p>' : '') +
        '<p class="area-text">' + rich(r.text) + '</p></li>';
    }).join('');
    if (!list(R.areas).length) $('#researchAreas').hidden = true;
    var pillars = list(R.pillars), sectors = list(R.sectors);
    $('#directionLead').textContent = plain(R.directionLead);
    $('#pillars').innerHTML = pillars.map(function (p, i) {
      return '<li class="pillar rv" style="--i:' + i + '"><span class="pillar-no mono" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<h3>' + esc(p.title) + '</h3><p>' + rich(p.text) + '</p></li>';
    }).join('');
    $('#sectors').innerHTML = sectors.length
      ? '<h3 class="kit-h mono rv">Industries where I want to strengthen security</h3><p class="sectors-row rv">' +
        sectors.map(function (x, i) {
          return typeof x === 'string' ? '<span>' + esc(x) + '</span>'
            : '<button type="button" aria-pressed="false" data-i="' + i + '">' + esc(x.name) + '</button>';
        }).join('') + '</p>' +
        (sectors.some(function (x) { return typeof x !== 'string'; })
          ? '<div class="sector-read" id="sectorRead"><p class="sector-hint mono">Select an industry to see why.</p>' +
            '<div class="sector-body" aria-live="polite" hidden><p class="sector-goal"></p>' +
            '<p class="sector-stat"><b></b><span></span></p><p class="sector-src mono"></p>' +
            '<a class="card-link" target="_blank" rel="noopener" data-trk="Open the source">Open the source' + ARROW + '</a></div></div>'
          : '')
      : '';
    if (!R.directionLead && !pillars.length && !sectors.length) $('#direction').hidden = true;

    // Playground page: its heading, and a card for each effect saying what it is and how to try it
    var PG = S.playground || {}, playList = $('#playList');
    if (PAGE === 'playground') {
      var pt = $('#pageTitle'), pl = $('#pageLead');
      if (pt) pt.textContent = PG.title || 'Playground';
      if (pl) { pl.textContent = plain(PG.intro || ''); pl.hidden = !PG.intro; }
      var items = list(PG.items).filter(function (it) { return it && it.title && !(it.needs && S.effectOn && S.effectOn[it.needs] === false); });
      if (playList) {
        playList.innerHTML = items.map(function (it, i) {
          return '<li class="play-item rv" style="--i:' + (i % 4) + '"><span class="play-no mono" aria-hidden="true">' + pad2(i + 1) + '</span>' +
            '<h3>' + esc(it.title) + '</h3><p>' + esc(plain(it.text || '')) + '</p>' +
            (it.try ? '<button class="copy mono" type="button" data-do="' + esc(it.try) + '" hidden>' + esc(it.tryLabel || 'Try it') + '</button>' : '') +
            (it.to ? '<a class="card-link" href="#' + esc(it.to) + '">' + esc(it.toLabel || 'Go to it') + '</a>' : '') + '</li>';
        }).join('');
        if (!items.length) $('#play').hidden = true;
      }
    }

    // quote
    if (S.quote && S.quote.text) {
      $('#quoteText').textContent = S.quote.text;
      $('#quoteSource').textContent = S.quote.source || '';
    } else { $('#quote').remove(); }

    // 05 recognition
    $('#recList').innerHTML = list(S.recognition).map(function (r) {
      var title = r.url
        ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener" aria-label="' + esc(r.title) + ': open its page in a new tab">' + esc(r.title) + ARROW + '</a>'
        : esc(r.title);
      return '<li class="rec-row rv' + (r.url ? ' is-link" data-trk-host data-trk="Open ' + esc(r.title) : '') + '">' +
        '<span class="rec-tag mono">' + esc(r.tag || '') + '</span>' +
        '<span class="rec-title">' + title + '</span><span class="rec-detail">' + esc(r.detail || '') + '</span></li>';
    }).join('');
    // a tool or area with a note becomes a button that shows it
    var notes = kit.notes || {};
    function chip(t) {
      return notes[t] ? '<li class="is-act"><button type="button" aria-pressed="false" data-note="' + esc(notes[t]) + '">' + esc(t) + '</button></li>'
                      : '<li>' + esc(t) + '</li>';
    }
    $('#kitTools').innerHTML = list(kit.tools).map(chip).join('');
    $('#kitAreas').innerHTML = list(kit.areas).map(chip).join('');

    // 06 press
    // Press and Speaking share one layout: a picture, the details, and a link.
    function features(listId, sectionId, items, d) {
      if (!items.length) { var sec = $('#' + sectionId); if (sec) sec.hidden = true; renumber(); return; }
      $('#' + listId).innerHTML = items.map(function (p) {
        var hasText = !!(p.outlet || p.headline || p.date || p.url);
        return '<article class="press-item" data-empty="' + (hasText ? 0 : 1) + '">' +
          '<div class="press-clip rv"><div class="press-paper">' + frameHTML(p.image, { ar: d.ar, noCaption: true, alt: p.headline || d.alt, hint: d.hint }) + '</div></div>' +
          '<div class="press-meta rv">' +
            (p.outlet ? '<p class="press-outlet mono">' + esc(p.outlet) + '</p>' : '') +
            '<h3 class="press-headline">' + esc(p.headline || d.title) + '</h3>' +
            (p.date ? '<p class="press-date mono">' + esc(p.date) + '</p>' : '') +
            '<p class="press-note">' + d.note + '</p>' +
            (p.url ? '<a class="card-link" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.linkText || d.link) + ARROW + '</a>' : '') +
          '</div></article>';
      }).join('');
    }
    features('pressList', 'press', list(S.press), {
      ar: '4/5', alt: 'Newspaper clipping', hint: 'Photo or scan of the article', title: 'Newspaper feature',
      note: 'Select the clipping to read it at full size.', link: 'Read the article'
    });
    features('talkList', 'speaking', list(S.talks), {
      ar: '4/3', alt: 'Conference talk', hint: 'Photo from the talk', title: 'Conference talk',
      note: 'Select the photo to view it at full size.', link: 'Watch or listen'
    });

    // 07 beyond
    $('#beyondList').innerHTML = list(S.beyond).map(function (b) {
      return '<li class="beyond-item rv"><h3>' + esc(b.title) + '</h3><p>' + rich(b.text) + '</p></li>';
    }).join('');
    var books = list(S.books);
    if (books.length) {
      $('#shelf').innerHTML = books.map(function (b, i) {
        if (typeof b === 'string') b = { title: b };
        return '<li class="book" style="--i:' + i + '"><span>' + esc(b.title) + '</span><button class="book-btn" type="button" aria-haspopup="dialog"' +
          ' aria-label="' + esc(b.title) + (b.author ? ', by ' + esc(b.author) : '') + '. Open this book."' +
          ' data-trk="' + esc(b.title) + '" data-i="' + i + '"></button></li>';
      }).join('');
    } else { $('#shelfWrap').hidden = true; $('.beyond').classList.add('no-shelf'); }
    var G = S.gallery || {}, slots = Math.max(0, Math.min(48, parseInt(G.slots, 10) || 0)), caps = G.captions || {};
    if (slots) {
      var gh = '';
      for (var n = 1; n <= slots; n++) {
        gh += '<li class="rv" style="--i:' + ((n - 1) % 3) + '"><div data-parallax="' + [0.045, -0.035, 0.07][(n - 1) % 3] + '">' +
          frameHTML('gallery-' + pad2(n), { ar: '4/5', caption: caps[n] || '', alt: caps[n] || 'Gallery photo ' + n }) + '</div></li>';
      }
      $('#gallery').innerHTML = gh;
    } else { $('#galleryWrap').hidden = true; }

    // contact
    var mail = $('#mailLink');
    if (S.email) { mail.textContent = S.email; mail.href = 'mailto:' + S.email; }
    else { mail.parentElement.hidden = true; }
    var linkHTML = list(S.links).map(function (l) {
      if (!l || !l.label) return '';
      if (l.url) return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener me">' + esc(l.label) + ARROW + '</a></li>';
      return showEmpty ? '<li class="is-todo" title="Add the url in content.js">' + esc(l.label) + ': add link</li>' : '';
    }).join('');
    $('#contactLinks').innerHTML = linkHTML;
    $('#heroLinks').innerHTML = linkHTML;

    // headings: one mask per word so they rise into place
    $$('[data-split]').forEach(function (el) {
      var text = el.textContent.trim();
      el.innerHTML = text.split(/\s+/).map(function (w, i) {
        return '<span class="w"><span class="wi" style="--i:' + i + '">' + esc(w) + '</span></span>';
      }).join(' ');
    });
    // statements whose words light up as the page scrolls
    $$('[data-illuminate]').forEach(function (el) {
      el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span class="il-w">' + esc(w) + '</span>'; }).join(' ');
    });
  }

  /* ------------------------------------------------------------------
     Text scramble (monospace labels only, so nothing shifts)
     ------------------------------------------------------------------ */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>[]{}=+*#';
  function scrambleTo(el, text, dur) {
    if (el._scr) cancelAnimationFrame(el._scr);
    if (reduce) { el.textContent = text; return; }
    dur = dur || 650;
    var t0 = performance.now(), len = text.length;
    (function tick(now) {
      var p = clamp((now - t0) / dur, 0, 1), solved = Math.floor(p * len), out = '';
      for (var i = 0; i < len; i++) {
        var ch = text.charAt(i);
        out += (i < solved || ch === ' ') ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
      }
      el.textContent = out;
      if (p < 1) el._scr = requestAnimationFrame(tick); else { el.textContent = text; el._scr = 0; }
    })(t0);
  }

  function countUp(el) {
    var txt = el.textContent, mm = /^(\D*)(\d{1,3})(\D*)$/.exec(txt);
    if (!mm || reduce) return;
    var target = parseInt(mm[2], 10), t0 = performance.now(), dur = 1300;
    (function tick(now) {
      var p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = mm[1] + Math.round(target * e) + mm[3];
      if (p < 1) requestAnimationFrame(tick); else el.textContent = txt;
    })(t0);
  }

  /* ------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------ */
  function initReveal() {
    var targets = $$('.rv, .sec-head, .frame, .contact-title, [data-scramble]');
    if (!('IntersectionObserver' in window)) { targets.forEach(function (t) { t.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target;
        t.classList.add('in');
        if (t.hasAttribute('data-scramble')) scrambleTo(t, t.getAttribute('data-text') || t.textContent, 800);
        io.unobserve(t);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.05 });
    targets.forEach(function (t) {
      if (t.hasAttribute('data-scramble')) t.setAttribute('data-text', t.textContent);
      io.observe(t);
    });
  }

  /* ------------------------------------------------------------------
     Scroll engine: one animation frame loop drives everything
     ------------------------------------------------------------------ */
  var vh = window.innerHeight, vw = window.innerWidth, docH = 1;
  var ill = [], par = [], fields = [];
  var hz = { el: null, view: null, track: null, mode: '', top: 0, dist: 0, x: 0, tx: 0, lastX: null, n: 0 };
  var mq = [];
  var measureQueued = false;

  function requestMeasure() {
    if (measureQueued) return;
    measureQueued = true;
    setTimeout(function () { measureQueued = false; measure(); }, 120);
  }

  function setHzUI(p) {
    var bar = $('#hzBar'), now = $('#hzNow');
    if (bar) bar.style.transform = 'scaleX(' + clamp(p, 0, 1).toFixed(4) + ')';
    if (now && hz.n) now.textContent = pad2(Math.round(clamp(p, 0, 1) * (hz.n - 1)) + 1);
  }

  function setHzMode() {
    if (!hz.el || hz.el.hidden) return;                  // the cards are on another page
    var mode = reduce ? 'grid' : (fine && vw >= 1000 && vh >= 600) ? 'pinned' : 'carousel';
    if (mode !== hz.mode) {
      hz.el.classList.toggle('is-pinned', mode === 'pinned');
      hz.el.classList.toggle('is-grid', mode === 'grid');
      hz.track.style.transform = '';
      hz.el.style.height = '';
      hz.view.scrollLeft = 0;
      hz.lastX = null; hz.x = 0;
      hz.mode = mode;
    }
    if (mode === 'pinned') {
      // Short window: shrink the photos step by step until the tallest card fits.
      // If it still does not fit, stop pinning and let the row be swiped instead.
      var sizes = ['40vh', '33vh', '27vh', '21vh'], fits = false;
      for (var i = 0; i < sizes.length && !fits; i++) {
        hz.el.style.setProperty('--hz-frame', sizes[i]);
        hz.el.classList.toggle('is-tight', i > 0);
        fits = hz.view.scrollHeight <= hz.view.clientHeight + 1;
      }
      if (!fits) {
        hz.el.classList.remove('is-pinned', 'is-tight');
        hz.el.style.height = ''; hz.track.style.transform = '';
        hz.mode = 'carousel'; hz.lastX = null; hz.x = 0;
        return;
      }
      hz.dist = Math.max(0, hz.track.scrollWidth - hz.view.clientWidth);
      hz.el.style.height = (vh + hz.dist) + 'px';
      hz.top = hz.el.getBoundingClientRect().top + window.scrollY;
    }
  }

  function measure() {
    vh = window.innerHeight; vw = window.innerWidth;
    setHzMode();
    var sy = window.scrollY;
    docH = Math.max(1, document.documentElement.scrollHeight - vh);
    F.setSpan(docH / Math.max(1, vh));                  // the constellations are spread over the length of the page
    function pos(o) { var r = o.el.getBoundingClientRect(); o.top = r.top + sy; o.h = r.height; }
    ill.forEach(pos); fields.forEach(pos);
    par.forEach(function (o) { o.el.style.transform = ''; pos(o); o.last = null; });
    mq.forEach(function (o) { o.half = o.inner.scrollWidth / 2; });
    railItems = null;
    fitName();
  }

  function fitName() {
    var h = $('#heroName'); if (!h) return;
    h.style.fontSize = '';
    var avail = h.clientWidth, widest = 0;
    $$('.hn-line', h).forEach(function (l) {
      var padL = parseFloat(getComputedStyle(l).paddingLeft) || 0;
      widest = Math.max(widest, $('.hn-in', l).offsetWidth + padL);
    });
    if (widest > avail && avail > 0) {
      var size = parseFloat(getComputedStyle(h).fontSize);
      h.style.fontSize = Math.max(40, Math.floor(size * (avail / widest) * 0.985)) + 'px';
    }
  }

  function buildMarquee() {
    mq = [];
    var mqBox = $('#marquee');
    if (reduce || !mqBox || mqBox.hidden) return;
    $$('.mq-row').forEach(function (row) {
      if (row.hidden) return;
      var inner = $('.mq-in', row);
      var base = inner.getAttribute('data-base') || inner.innerHTML;
      inner.setAttribute('data-base', base);
      inner.innerHTML = base;
      var w = inner.scrollWidth || 1, reps = Math.max(1, Math.ceil((window.innerWidth * 1.3) / w));
      var set = ''; for (var i = 0; i < reps; i++) set += base;
      inner.innerHTML = set + set;                       // two identical halves, so the loop is seamless
      mq.push({ inner: inner, dir: parseFloat(row.getAttribute('data-dir')) || 1, x: 0, half: inner.scrollWidth / 2 });
    });
  }

  function initScroll() {
    var nav = $('#nav');
    hz.el = $('#projects'); hz.view = $('#hzView'); hz.track = $('#hzTrack');
    hz.n = $$('.card', hz.track).length;

    $$('[data-illuminate]').forEach(function (el) {
      var words = $$('.il-w', el);
      ill.push({ el: el, words: words, vals: words.map(function () { return -1; }), p: -1, top: 0, h: 0 });
    });
    if (!reduce) $$('[data-parallax]').forEach(function (el) {
      par.push({ el: el, f: parseFloat(el.getAttribute('data-parallax')) || 0, top: 0, h: 0, y: 0, last: null });
    });
    $$('[data-field]').forEach(function (el) {
      if (el.hidden) return;
      fields.push({ el: el, v: parseFloat(el.getAttribute('data-field')) || 0, quote: el.id === 'quote', top: 0, h: 0 });
    });

    buildMarquee();
    measure();

    // keyboard: when focus moves to a card that is off to the side, scroll the page to bring it in
    hz.track.addEventListener('focusin', function (e) {
      if (hz.mode !== 'pinned') return;
      var card = e.target.closest && e.target.closest('.card');
      if (!card) return;
      hz.view.scrollLeft = 0;
      var padL = parseFloat(getComputedStyle(hz.track).paddingLeft) || 0;
      window.scrollTo(0, hz.top + clamp(card.offsetLeft - padL, 0, hz.dist));
    });

    // carousel mode (touch screens): the bar and counter follow the swipe
    hz.view.addEventListener('scroll', function () {
      if (hz.mode === 'pinned' && hz.view.scrollLeft !== 0) { hz.view.scrollLeft = 0; return; }
      if (hz.mode !== 'carousel') return;
      var max = hz.view.scrollWidth - hz.view.clientWidth;
      setHzUI(max > 0 ? hz.view.scrollLeft / max : 0);
    }, { passive: true });

    var last = performance.now(), lastY = window.scrollY, vel = 0, dirSign = 1, navAcc = 0;
    var railEl = $('#rail'), railPos = null, railNum = null, railTicks = [], railH = 0, railP = -1, railTxt = '', railMove = -1e9;

    function tick(now) {
      requestAnimationFrame(tick);
      var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      var y = window.scrollY, dy = y - lastY; lastY = y;
      vel += (dy / dt - vel) * (1 - Math.exp(-dt * 7));
      if (dy > 0.5) dirSign = 1; else if (dy < -0.5) dirSign = -1;

      // how far down the page, from 0 to 1
      var p = clamp(y / docH, 0, 1);

      // nav: solid once scrolled, hides going down, returns going up
      nav.classList.toggle('is-solid', y > 24);
      navAcc = (dy > 0) === (navAcc > 0) ? navAcc + dy : dy;
      if (menuOpen || y < vh * 0.5) nav.classList.remove('is-hidden');
      else if (navAcc > 60) nav.classList.add('is-hidden');
      else if (navAcc < -30) nav.classList.remove('is-hidden');

      // projects: vertical scroll moves the cards sideways
      if (hz.mode === 'pinned') {
        var hp = hz.dist > 0 ? clamp((y - hz.top) / hz.dist, 0, 1) : 0;
        hz.tx = -hp * hz.dist;
        hz.x += (hz.tx - hz.x) * (1 - Math.exp(-dt * 11));
        if (Math.abs(hz.tx - hz.x) < 0.05) hz.x = hz.tx;
        if (hz.x !== hz.lastX) {
          hz.track.style.transform = 'translate3d(' + hz.x.toFixed(2) + 'px,0,0)';
          hz.lastX = hz.x;
          setHzUI(hz.dist > 0 ? -hz.x / hz.dist : 0);
        }
      }

      // statements light up word by word
      for (var i = 0; i < ill.length; i++) {
        var o = ill[i];
        var a = o.top - vh * 0.84, b = o.top + o.h - vh * 0.44;
        var ip = reduce ? 1 : clamp((y - a) / Math.max(1, b - a), 0, 1);
        if (ip === o.p) continue;
        o.p = ip;
        var lit = ip * (o.words.length + 2);
        for (var k = 0; k < o.words.length; k++) {
          var v = clamp(lit - k, 0, 1);
          if (v !== o.vals[k]) { o.vals[k] = v; o.words[k].style.opacity = (0.3 + 0.7 * v).toFixed(3); }
        }
      }

      // gallery columns drift at slightly different speeds
      for (var j = 0; j < par.length; j++) {
        var q = par[j], off = (q.top + q.h / 2) - (y + vh / 2);
        if (Math.abs(off) > vh * 1.2) continue;
        var ty = Math.round(off * q.f * 10) / 10;
        if (ty !== q.last) { q.el.style.transform = 'translate3d(0,' + ty + 'px,0)'; q.last = ty; }
      }

      // marquee: speeds up and leans with the scroll
      var sp = Math.min(Math.abs(vel), 4200);
      for (var r = 0; r < mq.length; r++) {
        var mrow = mq[r];
        if (!mrow.half || paused) continue;
        mrow.x -= mrow.dir * dirSign * (46 + sp * 0.22) * dt;
        if (mrow.x <= -mrow.half) mrow.x += mrow.half;
        if (mrow.x > 0) mrow.x -= mrow.half;
        mrow.inner.style.transform = 'translate3d(' + mrow.x.toFixed(2) + 'px,0,0) skewX(' + clamp(-vel / 420, -7, 7).toFixed(2) + 'deg)';
      }

      // background: bright behind the hero, the solar system, the quote and the contact section, faint behind text
      var target = 0.2, quoteW = 0;
      for (var f = 0; f < fields.length; f++) {
        var fo = fields[f];
        var center = fo.top + fo.h / 2 - y;
        var w = clamp(1 - Math.abs(center - vh / 2) / (vh / 2 + fo.h / 2), 0, 1);
        w = w * w * (3 - 2 * w);
        target += w * (fo.v - 0.2);
        if (fo.quote) quoteW = w;
      }
      F.setIntensity(clamp(target, 0, 1));
      F.setShift(p);
      F.setScroll(y / Math.max(1, vh));
      F.setBias(0.85 - 0.55 * quoteW);

      // side ruler: section ticks sit at each section's scroll position, the marker at yours,
      // and the scale ticks next to the marker lengthen as it passes
      if (railEl) {
        if (!railItems) {
          railItems = $$('a', railEl).map(function (a) { return { a: a, sec: $('#' + a.getAttribute('data-rail')) }; });
          railPos = $('.rail-pos', railEl); railNum = railPos && $('b', railPos);
          railTicks = $$('.rail-ticks i', railEl).map(function (t, i, all) { return { el: t, f: i / (all.length - 1), s: -1 }; });
          railH = railEl.clientHeight; railP = -1;
          railItems.forEach(function (it) {
            var top = it.sec ? it.sec.getBoundingClientRect().top + y : 0;
            it.a.style.top = (clamp(top / docH, 0, 1) * 100).toFixed(2) + '%';
          });
        }
        if (dy !== 0) railMove = now;
        railEl.classList.toggle('is-on', y > vh * 0.25);
        railEl.classList.toggle('is-moving', now - railMove < 1100);
        if (railPos && p !== railP) {
          railPos.style.transform = 'translate3d(0,' + (p * railH).toFixed(1) + 'px,0)';
          var reading = pad2(Math.round(p * 100));
          if (reading !== railTxt) { railNum.textContent = reading; railTxt = reading; }
          for (var ti = 0; ti < railTicks.length; ti++) {
            var tk = railTicks[ti], dpx = (tk.f - p) * railH, near = Math.exp(-(dpx * dpx) / 1250);
            var sc = Math.round((1 + 1.9 * near) * 50) / 50;
            if (sc !== tk.s) { tk.el.style.transform = 'scaleX(' + sc + ')'; tk.el.style.opacity = (0.4 + 0.6 * near).toFixed(2); tk.s = sc; }
          }
          railP = p;
        }
      }

      if (trackerTick) trackerTick(dt, dy !== 0);
      if (hudTick) hudTick();
    }
    requestAnimationFrame(tick);

    var rt = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { buildMarquee(); if (fitSystem) fitSystem(); measure(); }, 140);
    });
    if ('ResizeObserver' in window) new ResizeObserver(requestMeasure).observe(document.body);
    window.addEventListener('load', requestMeasure);
  }

  /* ------------------------------------------------------------------
     Pointer effects (mouse and trackpad only)
     ------------------------------------------------------------------ */
  var ptrX = 0, ptrY = 0, trackerTick = null;

  /* Tracking reticle: four corner brackets follow the pointer with a position readout.
     Over a link, button, photo or research card they move out to frame it and the
     readout names the target. The normal cursor stays visible. */
  function initTracker() {
    var el = $('#trk');
    if (!el || !fine || reduce) return;
    var cTL = $('.tl', el), cTR = $('.tr', el), cBL = $('.bl', el), cBR = $('.br', el);
    var kT = $('.kt', el), kR = $('.kr', el), kB = $('.kb', el), kL = $('.kl', el);
    var txt = $('#trkText');
    // speed bar under the readout: ten segments, red to green, lit by pointer speed (js/boost.js)
    var B = window.BOOST && window.BOOST.on ? window.BOOST : null;
    var bar = null, segs = [], litN = 0, peakN = 0, peakT = 0, barKey = '';
    if (B) {
      bar = document.createElement('span'); bar.className = 'trk-bar';
      for (var bi = 0; bi < 10; bi++) {
        var sg = document.createElement('b'); sg.style.color = B.colourAt(bi / 9);
        bar.appendChild(sg); segs.push(sg);
      }
      el.appendChild(bar);
    }
    // asteroids left (js/impact.js): three small rocks, and the wait once they are used up
    var I = window.IMPACT && window.IMPACT.on ? window.IMPACT : null;
    var ammo = I ? ammoRow(I) : null;
    if (ammo) el.appendChild(ammo.el);
    var SEL = 'a, button';                              // only things that respond to a click
    var IDLE = 46, PAD = 7;
    var lock = null, label = '', shown = false, lastText = '', fire = 0, fireT = 0;
    // a link can name a larger thing for the brackets to frame, such as its whole row
    function host(t) { var h = t && t.closest ? t.closest('[data-trk-host]') : null; return h || t; }
    var box = { x: 0, y: 0, w: IDLE, h: IDLE };
    root.classList.add('has-trk');

    function labelFor(t) {
      var v = t.getAttribute('data-trk');
      if (!v && t.classList.contains('rec-row')) { var rt = $('.rec-title', t); v = rt && rt.textContent; }
      if (!v) v = t.getAttribute('aria-label') || t.textContent || '';
      v = v.replace(/\s+/g, ' ').trim();
      return v.length > 30 ? v.slice(0, 29) + '…' : v;
    }
    function setLock(t) {
      if (t === lock) return;
      lock = t; label = t ? labelFor(t) : '';
      el.classList.toggle('is-lock', !!t);
    }
    function pick(target) {
      if (kb) return;                                   // keyboard focus holds the lock until the pointer moves
      var t = target && target.closest ? target.closest(SEL) : null;
      if (t && t.disabled) t = null;
      setLock(host(t));
    }
    // a click on a target: the brackets close in on it and flash
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || !shown) return;
      fire = 1;
      el.classList.add('is-fire');
      clearTimeout(fireT); fireT = setTimeout(function () { el.classList.remove('is-fire'); }, 130);
    }, { passive: true });
    // Tab through the page and the brackets frame whatever has focus.
    var kb = null, ptrSeen = false;
    document.addEventListener('focusin', function (e) {
      var t = e.target, fv = false;
      if (!t || !t.matches || t === document.body) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;      // a field being typed in shows its own focus
      try { fv = t.matches(':focus-visible'); } catch (err) { fv = false; }
      if (!fv) return;
      kb = t;
      if (!shown) {
        var r = t.getBoundingClientRect();
        shown = true; el.classList.add('is-on');
        box.x = r.left; box.y = r.top; box.w = r.width; box.h = r.height;
      }
      setLock(host(t));
    });
    document.addEventListener('focusout', function () {
      if (!kb) return;
      kb = null; setLock(null);
      if (!ptrSeen) { shown = false; el.classList.remove('is-on'); }
    });
    function pad4(n) { n = Math.max(0, Math.round(n)); return ('000' + n).slice(-4); }
    function put(node, x, y) { node.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      ptrX = e.clientX; ptrY = e.clientY; ptrSeen = true; kb = null;
      if (!shown) {
        shown = true; el.classList.add('is-on');
        box.x = ptrX - IDLE / 2; box.y = ptrY - IDLE / 2; box.w = IDLE; box.h = IDLE;
      }
      pick(e.target);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () {
      if (kb) return;
      shown = false; lock = null; el.classList.remove('is-on', 'is-lock');
    });

    trackerTick = function (dt, scrolled) {
      if (!shown) return;
      // the page can scroll under a still pointer, so look again at what is beneath it
      if (scrolled && ptrSeen) pick(document.elementFromPoint(ptrX, ptrY));
      if (lock && !lock.isConnected) { lock = null; el.classList.remove('is-lock'); }

      var tx, ty, tw, th;
      fire *= Math.exp(-dt * 9); if (fire < 0.01) fire = 0;
      if (lock) {
        var r = lock.getBoundingClientRect(), pd = PAD - 11 * fire;
        var l = Math.max(3, r.left - pd), t = Math.max(3, r.top - pd);
        var rr = Math.min(vw - 3, r.right + pd), bb = Math.min(vh - 3, r.bottom + pd);
        tx = l; ty = t; tw = Math.max(12, rr - l); th = Math.max(12, bb - t);
      } else {
        var idle = IDLE - 20 * fire;
        tx = ptrX - idle / 2; ty = ptrY - idle / 2; tw = idle; th = idle;
      }
      if (!lock && !ptrSeen) return;
      var k = 1 - Math.exp(-dt * (lock ? 15 : 24));
      box.x += (tx - box.x) * k; box.y += (ty - box.y) * k;
      box.w += (tw - box.w) * k; box.h += (th - box.h) * k;

      var x = box.x, y = box.y, w = box.w, h = box.h;
      put(cTL, x, y); put(cTR, x + w, y); put(cBL, x, y + h); put(cBR, x + w, y + h);
      put(kT, x + w / 2, y); put(kB, x + w / 2, y + h); put(kL, x, y + h / 2); put(kR, x + w, y + h / 2);

      // pointer speed (js/boost.js), shown after the position
      var mph = lock || !B ? 0 : Math.round(B.mph);
      if (mph < 3) mph = 0;                             // the last few mph as the reading settles are not worth showing
      var text = lock ? 'Lock  ' + label : 'X ' + pad4(ptrX) + '  Y ' + pad4(ptrY) + (mph ? '  ' + (mph < 10 ? '00' : mph < 100 ? '0' : '') + mph + ' MPH' : '');
      if (text !== lastText) { txt.textContent = text; lastText = text; }
      var below = y + h + 8 <= vh - 46, tyy = below ? y + h + 8 : y - 16;
      var tx2 = Math.max(4, Math.min(x, vw - (mph ? 250 : 190)));
      put(txt, tx2, tyy);

      // second row: the asteroids. Hidden over a target, where a click throws nothing.
      var row = below ? tyy + 17 : tyy - 15;
      if (ammo) {
        ammo.update(!!lock, false);
        put(ammo.el, tx2, row);
        row += below ? 16 : -13;
      }

      if (bar) {
        // the bar fills with speed; the highest segment reached stays lit a moment, then drops back
        litN = lock ? 0 : Math.round(B.fill * 10);
        if (!litN && mph >= 5) litN = 1;
        if (litN >= peakN) { peakN = litN; peakT = 0.7; }
        else { peakT -= dt; if (peakT <= 0) { peakN--; peakT = 0.06; } }
        var key = litN + '/' + peakN;
        if (key !== barKey) {
          barKey = key;
          for (var si = 0; si < 10; si++) segs[si].className = si < litN ? 'on' : si === peakN - 1 ? 'pk' : '';
          bar.classList.toggle('is-on', peakN > 0);
        }
        put(bar, tx2, row);
      }
    };
  }

  function initPointer() {
    if (!fine || reduce) return;

    // buttons lean toward the pointer
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
        el.style.transition = 'transform .18s ease-out, background .3s ease, color .3s ease, border-color .3s ease';
        el.style.transform = 'translate(' + (mx * 0.26).toFixed(1) + 'px,' + (my * 0.34).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transition = 'transform .75s cubic-bezier(.16,1,.3,1), background .3s ease, color .3s ease, border-color .3s ease';
        el.style.transform = '';
      });
    });

    // photo frames: a light follows the pointer, and project photos tilt
    $$('.frame-wrap').forEach(function (wrap) {
      var tilt = !!wrap.closest('.hz');
      wrap.addEventListener('pointermove', function (e) {
        var r = wrap.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        wrap.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        wrap.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        if (tilt) {
          wrap.style.setProperty('--ry', ((px - 0.5) * 9).toFixed(2) + 'deg');
          wrap.style.setProperty('--rx', ((0.5 - py) * 7).toFixed(2) + 'deg');
        }
      });
      wrap.addEventListener('pointerleave', function () {
        wrap.style.setProperty('--rx', '0deg'); wrap.style.setProperty('--ry', '0deg');
      });
    });

    // labels re-scramble on hover
    $('#navLinks').addEventListener('pointerover', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (!a || (e.relatedTarget && a.contains(e.relatedTarget))) return;
      if (!a.getAttribute('data-text')) a.setAttribute('data-text', a.textContent);
      scrambleTo(a, a.getAttribute('data-text'), 380);
    });
    $$('.rec-row.is-link').forEach(function (row) {
      var tag = $('.rec-tag', row), text = tag.textContent;
      row.addEventListener('pointerenter', function () { scrambleTo(tag, text, 420); });
    });
  }

  /* ------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------ */
  var menuOpen = false;

  function initNav() {
    var toggle = $('#navToggle'), menu = $('#menu'), main = $('#main'), foot = $('.foot');
    function setMenu(open) {
      menuOpen = open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(function () { menu.classList.add('is-open'); });
        root.style.overflow = 'hidden';
      } else {
        menu.classList.remove('is-open');
        root.style.overflow = '';
        setTimeout(function () { if (!menuOpen) menu.hidden = true; }, 360);
      }
      if (main) main.inert = open;
      if (foot) foot.inert = open;
    }
    toggle.addEventListener('click', function () { setMenu(!menuOpen); });
    menu.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a, [data-do]')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) { setMenu(false); toggle.focus(); } });
    window.addEventListener('resize', function () { if (menuOpen && window.innerWidth > 1000) setMenu(false); });
    // "Back to top" on a page that does not open with the name
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="#top"]');
      if (!a || $('#top')) return;
      e.preventDefault();
      window.scrollTo(0, 0);
    });

    // highlight the link for the section on screen
    if (!('IntersectionObserver' in window)) return;
    var activeId = '';
    function mark() {
      $$('.nav-links a').forEach(function (a) {
        if (a.hasAttribute('data-here')) return;           // the link for this page stays marked
        var on = a.getAttribute('href') === activeId;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      $$('#rail a').forEach(function (a) { a.classList.toggle('is-here', a.getAttribute('href') === activeId); });
    }
    afterRenumber = mark;                      // the links are rebuilt if a section is hidden later
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        activeId = '#' + e.target.id;
        mark();
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { io.observe(s); });
  }

  /* ------------------------------------------------------------------
     Image viewer
     ------------------------------------------------------------------ */
  function initLightbox() {
    var lb = $('#lb'), img = $('#lbImg'), cap = $('#lbCap'), close = $('#lbClose'), opener = null, open = false;
    var main = $('#main'), nav = $('#nav'), foot = $('.foot');
    function show(btn) {
      var fr = btn.closest('.frame'), src = $('img', btn).getAttribute('src');
      if (!src) return;
      opener = btn; open = true;
      img.src = src; img.alt = $('img', btn).alt || '';
      cap.textContent = img.alt;
      lb.hidden = false;
      requestAnimationFrame(function () { lb.classList.add('is-open'); });
      root.style.overflow = 'hidden';
      main.inert = true; nav.inert = true; if (foot) foot.inert = true;
      close.focus();
      if (fr) fr.classList.add('in');
    }
    function hide() {
      if (!open) return;
      open = false;
      lb.classList.remove('is-open');
      root.style.overflow = '';
      main.inert = false; nav.inert = false; if (foot) foot.inert = false;
      setTimeout(function () { if (!open) { lb.hidden = true; img.removeAttribute('src'); } }, 360);
      if (opener) opener.focus();
    }
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.frame-btn');
      if (btn) show(btn);
    });
    lb.addEventListener('click', function (e) { if (e.target !== img) hide(); });
    document.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Escape') hide();
      if (e.key === 'Tab') { e.preventDefault(); close.focus(); }   // the close button is the only control
    });
  }

  /* ------------------------------------------------------------------
     Small things
     ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------
     Click actions. Everything the tracker locks onto responds to a click:
     an interest jumps to its part of the page, a tool or area shows a note,
     a book shows its author, and a recognition row opens its page.
     ------------------------------------------------------------------ */
  function initActions() {
    // an interest whose target is not on the page goes back to plain text
    $$('#profileInterests a').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href.charAt(0) !== '#') return;                 // it is on another page
      var tgt = $(href);
      if (tgt && !tgt.hidden) return;
      var li = a.parentNode; li.classList.remove('is-act'); li.textContent = a.textContent;
    });

    // tools and areas: the note for the selected one appears under the list
    $$('.kit-col').forEach(function (col) {
      var out = $('.kit-read', col); if (!out) return;
      var btns = $$('button[data-note]', col);
      if (!btns.length) { out.hidden = true; return; }
      var name = $('b', out), note = $('span', out), hint = note.textContent;
      col.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[data-note]'); if (!b) return;
        var on = b.getAttribute('aria-pressed') !== 'true';
        btns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.parentNode.classList.remove('is-sel'); });
        out.classList.remove('is-new');
        out.classList.toggle('is-set', on);
        if (!on) { name.textContent = ''; note.textContent = hint; return; }
        b.setAttribute('aria-pressed', 'true'); b.parentNode.classList.add('is-sel');
        note.textContent = b.getAttribute('data-note');
        scrambleTo(name, b.textContent, 420);
        void out.offsetWidth; out.classList.add('is-new');
      });
    });

    // industries: the selected one shows what I want to build for it, and one figure with its source
    var secRead = $('#sectorRead');
    if (secRead) {
      var secs = list((S.research || {}).sectors), sBody = $('.sector-body', secRead), sHint = $('.sector-hint', secRead);
      var sBtns = $$('.sectors-row button');
      $('.sectors-row').addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b) return;
        var on = b.getAttribute('aria-pressed') !== 'true', d = secs[+b.getAttribute('data-i')] || {};
        sBtns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        secRead.classList.remove('is-new');
        sBody.hidden = !on; sHint.hidden = on; secRead.classList.toggle('is-set', on);
        if (!on) return;
        b.setAttribute('aria-pressed', 'true');
        $('.sector-goal', sBody).textContent = d.goal || '';
        $('.sector-stat b', sBody).textContent = d.figure || '';
        $('.sector-stat span', sBody).textContent = d.stat || '';
        $('.sector-stat', sBody).hidden = !(d.figure || d.stat);
        var src = $('.sector-src', sBody), link = $('a', sBody);
        src.textContent = d.source ? 'Source: ' + d.source : ''; src.hidden = !d.source;
        link.hidden = !d.url;
        if (d.url) { link.href = d.url; link.setAttribute('aria-label', 'Open the source for this figure in a new tab'); }
        void secRead.offsetWidth; secRead.classList.add('is-new');
      });
    }

    // books: a spine opens the book in a panel
    initBooks();
  }

  /* ------------------------------------------------------------------
     The bookshelf. Selecting a spine opens that book in a panel: a picture of its cover,
     its author, a line from it and a link to look it up. Everything comes from "books" in
     content.js. A cover is either a file in the images folder or the number of a cover on
     openlibrary.org; until the picture has loaded, and when there is none, a plain cover in
     the spine's own colours is shown.

     So that it is clear the books can be selected: when the shelf first comes into view
     the books rise one after another, and a pointer rests on one of them until a book has
     been opened.
     ------------------------------------------------------------------ */
  function initBooks() {
    var shelf = $('#shelf'), box = $('#bookBox'), wrap = $('#shelfWrap'), read = $('#shelfRead');
    var books = list(S.books).map(function (b) { return typeof b === 'string' ? { title: b } : b; });
    if (!shelf || !box || !wrap || !books.length) return;
    var btns = $$('.book-btn', shelf);
    var bt = read && $('b', read), ba = read && $('span', read);
    var hint = fine ? 'Click a book to open it.' : 'Tap a book to open it.';
    var el = {
      cover: $('#bkCover'), count: $('#bkCount'), title: $('#bkTitle'), author: $('#bkAuthor'), quote: $('#bkQuote'),
      link: $('#bkLink'), prev: $('#bkPrev'), next: $('#bkNext'), close: $('#bkClose')
    };
    var open = false, at = -1, opener = null, asked = {};
    if (ba) ba.textContent = hint;

    function coverUrl(b) {
      var cv = b.cover;
      if (cv == null || cv === '') return '';
      if (typeof cv === 'number' || /^\d+$/.test(cv)) return 'https://covers.openlibrary.org/b/id/' + cv + '-L.jpg';
      return String(cv);
    }
    // fetch a cover ahead of time, so it is there when the book opens
    function preload(i) {
      var u = coverUrl(books[(i + books.length) % books.length]);
      if (!u || asked[u]) return;
      var im = new Image(); im.referrerPolicy = 'no-referrer'; asked[u] = im; im.src = u;
    }
    // under the shelf: the book the pointer or the focus is on
    function name(i) {
      if (!bt) return;
      bt.textContent = i < 0 ? '' : books[i].title;
      ba.textContent = i < 0 ? hint : (books[i].author || '');
    }
    function indexOf(e) {
      var b = e.target.closest && e.target.closest('.book-btn');
      return b ? +b.getAttribute('data-i') : -1;
    }
    function point(e) { var i = indexOf(e); if (i >= 0) { name(i); preload(i); } }
    shelf.addEventListener('pointerover', point);
    shelf.addEventListener('focusin', point);
    shelf.addEventListener('pointerleave', function () { name(-1); });
    shelf.addEventListener('focusout', function () { name(-1); });

    function show(i) {
      at = (i + books.length) % books.length;
      var b = books[at], li = btns[at].parentNode, cs = getComputedStyle(li), url = coverUrl(b), mine = at;
      btns.forEach(function (x, j) { x.parentNode.classList.toggle('is-sel', j === at); });
      el.count.textContent = 'On the shelf   ' + pad2(at + 1) + ' / ' + pad2(books.length);
      el.title.textContent = b.title;
      el.author.textContent = b.author || ''; el.author.hidden = !b.author;
      el.quote.hidden = !b.quote;
      $('p', el.quote).textContent = b.quote || '';
      var src = $('footer', el.quote); src.textContent = b.source || ''; src.hidden = !b.source;
      el.link.href = b.url || 'https://openlibrary.org/search?q=' + encodeURIComponent(b.title + (b.author ? ' ' + b.author : ''));
      el.link.setAttribute('aria-label', 'Find ' + b.title + (b.url ? '' : ' on Open Library') + ', in a new tab');
      // a plain cover in the spine's colours, and the picture over it once it has loaded
      el.cover.style.setProperty('--c', cs.backgroundColor);
      el.cover.style.setProperty('--k', cs.color);
      el.cover.style.aspectRatio = '';
      el.cover.classList.remove('has-img');
      el.cover.innerHTML = '<div class="bk-plain" aria-hidden="true"><b class="serif">' + esc(b.title) + '</b><span class="mono">' + esc(b.author || '') + '</span></div>';
      if (url) {
        var im = new Image();
        im.alt = 'Cover of ' + b.title + (b.author ? ' by ' + b.author : '');
        im.referrerPolicy = 'no-referrer'; im.decoding = 'async';
        im.onload = function () {
          if (at !== mine || !open || im.naturalWidth < 20) return;        // a missing cover comes back as a blank dot
          el.cover.style.aspectRatio = im.naturalWidth + ' / ' + im.naturalHeight;
          el.cover.appendChild(im);
          el.cover.classList.add('has-img');
        };
        im.src = url;
      }
      el.prev.hidden = el.next.hidden = books.length < 2;
      box.classList.remove('is-turn'); void box.offsetWidth; box.classList.add('is-turn');
      preload(at + 1); preload(at - 1);
    }
    function openBox(i, from) {
      if (open) return;
      open = true; opener = from || null;
      box.hidden = false;
      show(i);
      box.scrollTop = 0;
      requestAnimationFrame(function () { box.classList.add('is-open'); });
      UI.cover(true);
      el.close.focus();
      if (cue) cue.classList.add('is-done');
    }
    function closeBox() {
      if (!open) return;
      open = false;
      box.classList.remove('is-open');
      UI.cover(false);
      setTimeout(function () { if (!open) { box.hidden = true; el.cover.textContent = ''; } }, 360);
      btns.forEach(function (x) { x.parentNode.classList.remove('is-sel'); });
      var back = btns[at] || opener;
      if (back && back.focus) back.focus();
    }
    shelf.addEventListener('click', function (e) { var i = indexOf(e); if (i >= 0) openBox(i, btns[i]); });
    el.close.addEventListener('click', closeBox);
    el.prev.addEventListener('click', function () { show(at - 1); });
    el.next.addEventListener('click', function () { show(at + 1); });
    box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('bk-box')) closeBox(); });
    document.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Escape') { e.stopPropagation(); closeBox(); }
      else if (e.key === 'ArrowRight') show(at + 1);
      else if (e.key === 'ArrowLeft') show(at - 1);
      else if (e.key === 'Tab') {                         // keep the focus inside the panel
        var f = [el.close, el.link, el.prev, el.next].filter(function (x) { return x && !x.hidden; });
        var k = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });

    // the pointer that rests on a book, and the books rising once when the shelf comes into view
    var cue = $('#shelfCue');
    if (cue) {
      cue.innerHTML = fine
        ? '<svg viewBox="0 0 24 24"><path d="M4 2v17l4.6-4 3 7 2.6-1.1-3-6.9H17z"/></svg>'
        : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><circle class="ring" cx="12" cy="12" r="9"/></svg>';
      cue.className = 'shelf-cue' + (fine ? '' : ' is-touch');
      cue.hidden = false;
      var place = function () {
        var li = btns[Math.min(2, btns.length - 1)].parentNode;
        cue.style.left = Math.round(li.offsetLeft + li.offsetWidth * 0.5) + 'px';
        cue.style.top = Math.round(li.offsetTop + li.offsetHeight * 0.56) + 'px';
      };
      place();
      window.addEventListener('resize', place, { passive: true });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    }
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        shelf.classList.add('is-wave');
        if (cue) cue.classList.add('is-tap');
        setTimeout(function () { shelf.classList.remove('is-wave'); }, 2600);
      }, { threshold: 0.6 });
      io.observe(shelf);
    }
  }

  /* ------------------------------------------------------------------
     Solar system: a map of the site. The star is the profile and each planet is one
     section, whichever page it is on. Selecting one shows a short summary taken from
     content.js and a link to that section. The drawing is done by js/system.js.
     ------------------------------------------------------------------ */
  var SYS = null, fitSystem = null;
  var TITLES = { research: 'Research and development' };

  // what the panel shows for one section: a title, a sentence, and a few rows
  function systemItem(id) {
    var it = { id: id, label: LABELS[id], title: TITLES[id] || LABELS[id], text: '', list: [] };
    var P = S.profile || {}, R = S.research || {}, K = S.toolkit || {};
    function row(t, s) { return { t: plain(t), s: plain(s || '') }; }
    function clip(c) { return row(c.headline || c.outlet, [c.headline ? c.outlet : '', c.date].filter(Boolean).join(', ')); }
    if (id === 'profile') {
      it.title = String(S.name || '').trim() || 'Profile';
      it.text = plain(P.lead);
      it.list = list(S.roles).map(function (r) { return row(r); });
    } else if (id === 'research') {
      it.text = plain(R.lead);
      it.list = list(R.pillars).map(function (p) { return row(p.title); });
    } else if (id === 'press') {
      it.list = list(S.press).map(clip);
    } else if (id === 'speaking') {
      it.list = list(S.talks).map(clip);
    } else if (id === 'projects') {
      it.list = list(S.projects).map(function (p) { return row(p.title); });
    } else if (id === 'experience') {
      it.list = list(S.experience).map(function (x) { return row(x.org); });
    } else if (id === 'beyond') {
      it.list = list(S.beyond).map(function (b) { return row(b.title); });
      var nb = list(S.books).length;
      if (nb) it.list.push(row('On the shelf', nb + (nb === 1 ? ' book' : ' books')));
    } else if (id === 'recognition') {
      it.list = list(S.recognition).map(function (r) { return row(r.title, r.detail); });
    } else if (id === 'toolkit') {
      if (list(K.tools).length) it.list.push(row('Tools', list(K.tools).join(', ')));
      if (list(K.areas).length) it.list.push(row('Areas', list(K.areas).join(', ')));
    }
    it.list = it.list.filter(function (r) { return r.t; });
    return it;
  }

  function initSystem() {
    var sec = $('#system');
    if (!sec) return;
    var ids = [];
    if (MULTI) {
      ['home', 'about'].forEach(function (pg) {
        list(PSECS[pg]).forEach(function (id) { if (LABELS[id] && hasContent(id) && ids.indexOf(id) < 0) ids.push(id); });
      });
    } else {
      ids = order.filter(function (id) { var el = $('#' + id); return el && !el.hidden; });
    }
    if (S.showSolarSystem === false || !window.SYSTEM || ids.length < 2) { sec.hidden = true; return; }
    // the star is the profile when there is one, otherwise the first section
    var pi = ids.indexOf('profile'); if (pi > 0) ids.unshift(ids.splice(pi, 1)[0]);
    var items = ids.map(systemItem), MAX = 4;

    var read = $('#sysRead'), body = $('#sysBody'), kick = $('#sysKicker'), go = $('#sysGo'), count = $('#sysCount');
    var title = $('.sys-title', body), text = $('.sys-text', body), ul = $('.sys-list', body), live = $('#sysLive');

    function fill(i) {
      var it = items[i];
      title.textContent = it.title;
      text.textContent = it.text; text.hidden = !it.text;
      var rows = it.list.slice(0, MAX).map(function (r) {
        return '<li><span>' + esc(r.t) + '</span>' + (r.s ? '<i>' + esc(r.s) + '</i>' : '') + '</li>';
      });
      if (it.list.length > MAX) rows.push('<li class="is-more">and ' + (it.list.length - MAX) + ' more</li>');
      ul.innerHTML = rows.join(''); ul.hidden = !rows.length;
    }
    function show(i, quiet) {
      var it = items[i], sect = $('#' + it.id), label = (i ? 'Planet ' + pad2(i) : 'Star') + ' / ' + it.label;
      var there = MULTI ? hrefTo(it.id) : (sect && !sect.hidden ? '#' + it.id : '');
      fill(i);
      go.hidden = !there;
      go.href = there || '#';
      $('span', go).textContent = 'Go to ' + it.label;
      go.setAttribute('data-trk', 'Go to ' + it.label);
      count.textContent = pad2(i) + ' / ' + pad2(items.length - 1);   // the star is 00, the planets count from 01
      if (quiet) { kick.textContent = label; return; }
      scrambleTo(kick, label, 420);
      live.textContent = it.title + ' selected.';
      read.classList.remove('is-new'); void read.offsetWidth; read.classList.add('is-new');
    }

    SYS = window.SYSTEM.create({
      stage: $('#sysStage'), canvas: $('#sysCanvas'), layer: $('#sysLayer'), port: $('#sysPort'),
      items: items, reduce: reduce, fine: fine, onSelect: function (i) { show(i, false); }
    });
    if (!SYS) { sec.hidden = true; return; }
    show(0, true);
    $('#sysPrev').addEventListener('click', function () { SYS.select((SYS.selected() + items.length - 1) % items.length); });
    $('#sysNext').addEventListener('click', function () { SYS.select((SYS.selected() + 1) % items.length); });

    // the panel keeps the height of its longest entry, so the page below never jumps
    fitSystem = function () {
      body.style.minHeight = '';
      var tallest = 0;
      for (var k = 0; k < items.length; k++) { fill(k); tallest = Math.max(tallest, body.offsetHeight); }
      fill(SYS.selected());
      if (tallest) body.style.minHeight = tallest + 'px';
    };
    fitSystem();
  }

  function initCopy() {
    var btn = $('#copyBtn'), label = $('#copyLabel');
    if (!btn || !S.email) { if (btn) btn.hidden = true; return; }
    function done(ok) {
      label.textContent = ok ? 'Copied' : 'Press Ctrl or Cmd + C';
      btn.classList.toggle('is-done', ok);
      setTimeout(function () { label.textContent = 'Copy address'; btn.classList.remove('is-done'); }, 1800);
    }
    btn.addEventListener('click', function () {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(S.email).then(function () { done(true); }, function () { fallback(); });
      } else { fallback(); }
    });
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = S.email; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); done(ok);
    }
  }

  /* ------------------------------------------------------------------
     Things the other scripts use. js/seen.js (the "what this page can see" panel) and
     js/console.js (the command console) are separate files; they reach the page
     through window.SITE_UI, and anything in the page marked data-do="name" runs the
     action of that name when it is selected.
     ------------------------------------------------------------------ */
  var THEMES = ['chart', 'infrared', 'olive', 'amber'];
  var UI = window.SITE_UI = {
    actions: {}, reduce: reduce, fine: fine, themes: THEMES,
    // the sections on the page, in order, as { id, label }
    sections: function () {
      var out = [{ id: 'top', label: 'Top' }];
      order.forEach(function (id) { var el = $('#' + id); if (el && !el.hidden) out.push({ id: id, label: LABELS[id] }); });
      out.push({ id: 'contact', label: 'Contact' });
      if (!MULTI) return out;
      // then the sections on the other pages, and the other pages themselves
      Object.keys(PSECS).forEach(function (pg) {
        if (pg === PAGE) return;
        list(PSECS[pg]).forEach(function (id) { if (LABELS[id] && hasContent(id)) out.push({ id: id, label: LABELS[id] + ', on the ' + PAGE_LABELS[pg] + ' page' }); });
      });
      Object.keys(FILES).forEach(function (pg) { if (pg !== PAGE) out.push({ id: pg, label: 'The ' + PAGE_LABELS[pg] + ' page' }); });
      return out;
    },
    go: function (id) {
      if (id === 'top') { window.scrollTo(0, 0); return true; }
      if (MULTI && FILES[id]) {                           // a page
        if (id === PAGE) window.scrollTo(0, 0); else location.href = FILES[id];
        return true;
      }
      var el = $('#' + id);
      if (el && !el.hidden && (id === 'contact' || order.indexOf(id) >= 0)) { el.scrollIntoView(); return true; }
      var href = MULTI ? hrefTo(id) : '';
      if (href && href.charAt(0) !== '#') { location.href = href; return true; }   // a section on another page
      return false;
    },
    theme: function () { return root.getAttribute('data-theme') || 'chart'; },
    setTheme: function () { return false; },
    paused: function () { return paused; },
    setPaused: function () { return false; },
    // while a panel covers the page, the page behind it cannot be scrolled or tabbed into
    cover: function (on) {
      root.style.overflow = on ? 'hidden' : '';
      [$('#main'), $('#nav'), $('.foot')].forEach(function (el) { if (el) el.inert = !!on; });
    },
    resume: function () { return printResume(); }
  };

  function initExtras() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-do]');
      if (!el) return;
      var fn = UI.actions[el.getAttribute('data-do')];
      if (fn) { e.preventDefault(); fn(el); }
    });
    // an action button only shows once the script behind it has loaded (see enable below)
    UI.enable = function (name, fn) {
      UI.actions[name] = fn;
      $$('[data-do="' + name + '"]').forEach(function (el) { el.hidden = false; });
    };
    if (S.resumeButton !== false) UI.enable('resume', function () { printResume(); });
    // "Play it again" on the Playground page
    if (F.ok && !reduce && S.hyperdrive !== false) UI.enable('warp', function () { if (!paused) F.jump(); });
    // ?print=resume in the address opens the print window with the résumé straight away
    if (/[?&]print=resume\b/.test(location.search)) {
      buildResume(); root.classList.add('print-resume');
      window.addEventListener('load', function () { setTimeout(printResume, 600); });
    }
  }

  /* One-page résumé. It is put together from content.js at the moment it is asked for,
     shown only on paper (css/style.css, "Résumé"), and removed again afterwards. In the
     print window, choosing "Save as PDF" as the printer saves it as a file. */
  function buildResume() {
    var old = $('#resume'); if (old) old.remove();
    var name = String(S.name || '').trim(), kit = S.toolkit || {};
    function sec(title, body) { return body ? '<section><h2>' + esc(title) + '</h2>' + body + '</section>' : ''; }
    var contact = [S.email].concat(list(S.links).map(function (l) { return l && l.url ? String(l.url).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : ''; }));
    if (S.siteUrl) contact.splice(1, 0, String(S.siteUrl).replace(/^https?:\/\//, '').replace(/\/$/, ''));
    var xp = list(S.experience).map(function (x) {
      var lines = [];
      if (x.text) lines.push(plain(x.text));
      list(x.points).slice(0, x.text ? 1 : 2).forEach(function (p) { lines.push(plain(p)); });
      if (x.result) lines.push(plain(x.result));
      return '<li><p class="r-row"><b>' + esc(x.org) + '</b>' + (x.when ? '<i>' + esc(x.when) + '</i>' : '') + '</p>' +
        (x.role ? '<p class="r-role">' + esc(x.role) + '</p>' : '') +
        (lines.length ? '<p>' + esc(lines.join(' ')) + '</p>' : '') + '</li>';
    }).join('');
    // projects are one line each, with the result when there is one
    var pr = list(S.projects).map(function (p) {
      return '<li><p><b>' + esc(p.title) + '</b>' + (p.kind ? '<span class="r-role">, ' + esc(p.kind) + '</span>' : '') +
        (p.result ? '<br>' + esc(plain(p.result)) : '') + '</p></li>';
    }).join('');
    var rec = list(S.recognition).map(function (r) {
      return '<li><p><b>' + esc(r.title) + '</b>' + (r.detail ? '<br>' + esc(r.detail) : '') + '</p></li>';
    }).join('');
    var seenIn = list(S.press).concat(list(S.talks)).filter(function (p) { return p && p.headline; }).map(function (p) {
      return '<li><p><b>' + esc(p.headline) + '</b><br>' + esc([p.outlet, p.date].filter(Boolean).join(', ')) + '</p></li>';
    }).join('');
    var el = document.createElement('article');
    el.id = 'resume'; el.className = 'resume';
    el.innerHTML =
      '<header><h1>' + esc(name) + '</h1>' +
        (S.tagline ? '<p class="r-tag">' + esc(S.tagline) + '</p>' : '') +
        '<p class="r-contact">' + contact.filter(Boolean).map(esc).join('<span> | </span>') + '</p></header>' +
      (S.intro ? '<p class="r-intro">' + esc(plain(S.intro)) + '</p>' : '') +
      (list(S.expertise).length ? '<ul class="r-points">' + list(S.expertise).map(function (x) {
        if (typeof x === 'string') x = { title: x };
        return '<li><b>' + esc(plain(x.title || '')) + (x.text ? ':' : '') + '</b> ' + esc(plain(x.text || '')) + '</li>';
      }).join('') + '</ul>' : '') +
      '<div class="r-cols"><div>' +
        sec('Experience', xp ? '<ul>' + xp + '</ul>' : '') +
        sec('Projects', pr ? '<ul>' + pr + '</ul>' : '') +
      '</div><div>' +
        sec('Recognition', rec ? '<ul>' + rec + '</ul>' : '') +
        sec('Press and speaking', seenIn ? '<ul>' + seenIn + '</ul>' : '') +
        sec('Tools', list(kit.tools).length ? '<p>' + esc(list(kit.tools).join(', ')) + '</p>' : '') +
        sec('Areas', list(kit.areas).length ? '<p>' + esc(list(kit.areas).join(', ')) + '</p>' : '') +
      '</div></div>';
    document.body.appendChild(el);
    // Keep it to one page: if it is taller than the printable part of a sheet, step the
    // type size down until it fits. It is measured at the width of the narrower common
    // paper (A4) against the height of the shorter one (US Letter), so it fits both.
    var limit = 252 * 96 / 25.4, size = 9.2;
    while (el.offsetHeight > limit && size > 7.2) { size -= 0.2; el.style.fontSize = size.toFixed(1) + 'pt'; }
    return el;
  }
  var resumeWired = false;
  function printResume() {
    buildResume();
    root.classList.add('print-resume');
    if (!resumeWired) {
      resumeWired = true;
      window.addEventListener('afterprint', function () {
        root.classList.remove('print-resume');
        var el = $('#resume'); if (el) el.remove();
      });
    }
    window.print();
    return true;
  }

  /* How many asteroids are left: three small rocks, the wait once they are used up, and
     the count of hits while a target is about. The reticle carries one of these with a
     mouse; on a touch screen one sits in the bottom corner. */
  function ammoRow(I) {
    var el = document.createElement('span'), pips = [], txt = document.createElement('em'), key = '';
    el.className = 'trk-ammo';
    for (var i = 0; i < I.max; i++) { var p = document.createElement('b'); el.appendChild(p); pips.push(p); }
    el.appendChild(txt);
    return {
      el: el,
      // hide: nothing is shown. quiet: only shown while there is something to report.
      update: function (hide, quiet) {
        var am = I.read(), now = performance.now(), k;
        var score = am.targets && (am.target || now - am.scoreAt < 2600);
        var dud = now - am.dudAt < 320;
        if (hide || am.paused || (quiet && am.ammo === am.max && !score)) k = 'off';
        else k = (am.empty ? 'w' + Math.ceil(am.left * 10) : 'a' + am.ammo) + (dud ? 'd' : '') + (score ? '|' + am.allHits + '/' + am.allShots : '');
        if (k === key) return;
        key = k;
        var wait = k.charAt(0) === 'w';
        el.className = 'trk-ammo' + (k === 'off' ? '' : ' is-on') + (dud && wait ? ' is-dud' : '');
        for (var j = 0; j < pips.length; j++) {
          pips[j].className = !wait && j < am.ammo ? 'on' : '';
          pips[j].style.setProperty('--f', wait ? Math.round(Math.max(0, Math.min(1, am.reload * pips.length - j)) * 100) + '%' : '0%');
        }
        txt.textContent = wait ? 'Reload ' + am.left.toFixed(1) + 's'
          : score ? 'Hits ' + am.allHits + '/' + am.allShots + (am.allShots ? '  ' + Math.round(am.allHits / am.allShots * 100) + '%' : '') : '';
      }
    };
  }
  var hudTick = null;
  function initAmmoHud() {
    var I = window.IMPACT && window.IMPACT.on ? window.IMPACT : null;
    if (!I || fine || reduce) return;                   // with a mouse the reticle shows it
    var box = document.createElement('div'), row = ammoRow(I);
    box.className = 'ammo-hud'; box.setAttribute('aria-hidden', 'true');
    box.appendChild(row.el);
    document.body.appendChild(box);
    hudTick = function () { row.update(false, true); };
  }

  /* Search engines. Describes the person and the page in the form search engines read
     (schema.org, as JSON-LD), built from content.js so it never has to be kept in step by
     hand. When the site's address is known (siteUrl in content.js, or the address the page
     is being served from), it also states the official address of the page. */
  function initSeo() {
    var name = String(S.name || '').trim();
    if (!name) return;
    var base = String(S.siteUrl || '').trim();
    var local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
    if (!base && /^https?:$/.test(location.protocol) && !local) {
      base = location.origin + location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1);
    }
    if (base && base.charAt(base.length - 1) !== '/') base += '/';
    function uniq(a) { return a.filter(function (v, i) { return v && a.indexOf(v) === i; }); }

    var person = { '@type': 'Person', name: name };
    if (base) { person['@id'] = base + '#person'; person.url = base; person.image = base + 'og-image.png'; }
    var about = plain(S.intro || (S.profile && S.profile.lead) || '');
    if (about) person.description = about;
    var same = uniq(list(S.links).map(function (l) { return l && l.url; }));
    if (same.length) person.sameAs = same;
    var knows = uniq(list(S.fields));
    if (knows.length) person.knowsAbout = knows;
    var orgs = uniq(list(S.experience).filter(function (e) { return e && e.org && /current|present/i.test(e.when || ''); })
      .map(function (e) { return e.org; }));
    if (orgs.length) person.affiliation = orgs.map(function (o) { return { '@type': 'Organization', name: o }; });
    var awards = list(S.recognition).map(function (r) { return r && r.title ? r.title + (r.detail ? ', ' + r.detail : '') : ''; })
      .filter(Boolean);
    if (awards.length) person.award = awards;
    var works = [];
    list(S.press).forEach(function (p) {
      if (!p || !p.headline || !p.url) return;
      var a = { '@type': 'NewsArticle', headline: p.headline, url: p.url };
      if (p.outlet) a.publisher = { '@type': 'Organization', name: p.outlet };
      works.push(a);
    });
    list(S.talks).forEach(function (t) {
      if (!t || !t.headline) return;
      var w = { '@type': 'CreativeWork', name: t.headline };
      if (t.url) w.url = t.url;
      if (t.outlet) w.description = 'Talk at ' + t.outlet;
      works.push(w);
    });
    if (works.length) person.subjectOf = works;

    // the address of this page: the folder for the home page, the file for the others
    var here = base ? base + (PAGE === 'home' ? '' : FILES[PAGE]) : '';
    var page = { '@type': PAGE === 'home' ? 'ProfilePage' : PAGE === 'about' ? 'AboutPage' : 'WebPage', name: document.title, inLanguage: 'en' };
    if (PAGE === 'playground') page.about = base ? { '@id': base + '#person' } : { '@type': 'Person', name: name };
    else page.mainEntity = person;
    var graph = PAGE === 'playground' && base ? [page, person] : [page];
    if (base) {
      page['@id'] = here + '#page'; page.url = here;
      graph.push({ '@type': 'WebSite', '@id': base + '#site', url: base, name: name, description: S.tagline || '' });
      page.isPartOf = { '@id': base + '#site' };
    }
    var tag = document.createElement('script');
    tag.type = 'application/ld+json'; tag.id = 'ldProfile';
    tag.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).split('<').join('\\u003c');
    document.head.appendChild(tag);

    if (!base) return;
    if (!$('link[rel="canonical"]')) {
      var can = document.createElement('link'); can.rel = 'canonical'; can.href = here; document.head.appendChild(can);
    }
    if (!$('meta[property="og:url"]')) {
      var ou = document.createElement('meta'); ou.setAttribute('property', 'og:url'); ou.content = here; document.head.appendChild(ou);
    }
    // the preview picture needs a full address
    $$('meta[property="og:image"], meta[name="twitter:image"]').forEach(function (m) {
      var v = m.getAttribute('content') || '';
      if (v && v.indexOf('http') !== 0) m.setAttribute('content', base + (v.charAt(0) === '/' ? v.slice(1) : v));
    });
  }

  /* Pause button. Motion that starts by itself and keeps going (the background, the
     moving text, the role line) must be stoppable by the visitor. */
  var paused = false;
  function initMotion() {
    var btn = $('#motionBtn');
    if (!btn) return;
    if (reduce) { btn.hidden = true; return; }           // already still
    function set(v, remember) {
      paused = !!v;
      root.classList.toggle('is-paused', paused);
      F.setPaused(paused);
      if (SYS) SYS.setPaused(paused);
      if (window.BOOST) window.BOOST.setPaused(paused);
      if (window.IMPACT) window.IMPACT.setPaused(paused);
      var text = paused ? 'Play motion' : 'Pause motion';
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      btn.setAttribute('aria-label', text); btn.title = text; btn.setAttribute('data-trk', text);
      if (paused) mq.forEach(function (o) { o.inner.style.transform = 'translate3d(' + o.x.toFixed(2) + 'px,0,0)'; });
      if (remember) { try { sessionStorage.setItem('motion', paused ? 'paused' : 'on'); } catch (e) {} }
    }
    btn.addEventListener('click', function () { set(!paused, true); });
    UI.setPaused = function (v) { set(!!v, true); return true; };
    var kept = ''; try { kept = sessionStorage.getItem('motion') || ''; } catch (e) {}
    if (kept === 'paused') set(true, false);
  }

  /* Palette button: steps through the palettes defined in css/style.css. */
  function initPalette() {
    var btn = $('#paletteBtn'), names = THEMES;
    if (!btn) return;
    function label() {
      var cur = root.getAttribute('data-theme') || 'chart';
      var text = 'Change color palette. Current: ' + cur;
      btn.setAttribute('aria-label', text); btn.title = text; btn.setAttribute('data-trk', 'Palette: ' + cur);
    }
    function apply(next) {
      if (names.indexOf(next) < 0) return false;
      root.setAttribute('data-theme', next);
      F.readPalette();
      if (SYS) SYS.readPalette();
      if (window.BOOST) window.BOOST.readPalette();
      if (window.IMPACT) window.IMPACT.readPalette();
      var tc = $('meta[name="theme-color"]');
      if (tc) tc.setAttribute('content', getComputedStyle(root).getPropertyValue('--ink').trim());
      try { sessionStorage.setItem('theme', next); } catch (e) {}
      label();
      return true;
    }
    UI.setTheme = apply;
    if (S.showPaletteSwitch === false) { btn.hidden = true; return; }
    function step() { apply(names[(names.indexOf(root.getAttribute('data-theme')) + 1) % names.length]); }
    btn.addEventListener('click', step);
    UI.enable('palette', step);                          // the same step from a button on the Playground page
    label();
  }

  /* Date-time group, the military way of writing a timestamp: day, time in UTC ("Zulu"),
     month, year. It changes once a minute. */
  function initClock() {
    var el = $('#dtg');
    if (!el) return;
    var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    function tick() {
      var d = new Date();
      var s = pad2(d.getUTCDate()) + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + 'Z ' +
              MON[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(-2);
      if (el.textContent !== s) el.textContent = s;
    }
    tick();
    setInterval(tick, 10000);
  }

  function initRoles() {
    var roles = list(S.roles), el = $('#heroRole'), i = 0;
    if (reduce || roles.length < 2 || S.roleLine === false || PAGE !== 'home') return;
    setInterval(function () {
      if (document.hidden || paused) return;
      i = (i + 1) % roles.length;
      scrambleTo(el, roles[i], 620);
    }, 2900);
  }

  /* The fly-through before the name. It plays each time the page is opened or refreshed,
     lasts about two seconds, and any key, click, tap or scroll ends it early. It is left
     out on a first visit to a section link, when coming back with the Back button, when
     motion is reduced or paused, and when the background cannot be drawn. */
  var arrived = false, fontsIn = false, started = false, reloadedTop = false, userMoved = false;
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, function () { userMoved = true; }, { passive: true });
  });
  function go() {
    if (started || !arrived || !fontsIn) return;
    started = true;
    requestAnimationFrame(start);
    setTimeout(start, 160);                             // in case no frame comes, for example in a background tab
  }
  function initIntro() {
    var btn = $('#introSkip'), EV = ['keydown', 'pointerdown', 'wheel', 'touchmove', 'scroll'], OPT = { passive: true };
    function land() {
      if (arrived) return;
      arrived = true;
      F.arrive();                                       // if the timer got here first, the sky catches up
      root.classList.remove('intro');
      if (btn) btn.hidden = true;
      EV.forEach(function (ev) { window.removeEventListener(ev, cut, OPT); });
      go();
    }
    function toTop() {
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
    }
    function cut(e) {
      // just after a refresh the browser may still try to put the page back where it was
      if (e && e.type === 'scroll' && performance.now() < holdTop) { if (window.scrollY > 0) toTop(); return; }
      F.arrive(); setTimeout(land, 150);
    }
    var ready = S.hyperdrive !== false && !reduce && !paused && F.ok && !document.hidden;
    // A refresh plays the fly-through again from the top of the page, wherever the page
    // was. A first visit to a section link, or coming back with the Back button, opens
    // straight at that place with no fly-through.
    var entry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    var reloaded = entry ? entry.type === 'reload' : !!(performance.navigation && performance.navigation.type === 1);
    var holdTop = 0;
    if (ready && reloaded) {
      reloadedTop = true;
      try { history.scrollRestoration = 'manual'; } catch (e1) {}
      if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e2) {} }
      toTop();
      holdTop = performance.now() + 700;
      setTimeout(function () { try { history.scrollRestoration = 'auto'; } catch (e3) {} }, 1500);
    }
    var can = ready && (reloaded || (window.scrollY < 40 && !location.hash));
    if (!can) { land(); return; }
    root.classList.add('intro');
    if (btn) { btn.hidden = false; btn.addEventListener('click', cut); }
    F.jump(land);
    EV.forEach(function (ev) { window.addEventListener(ev, cut, OPT); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) land(); });
    setTimeout(land, 4200);                             // in case frames stop arriving
  }

  var shown = false;
  function start() {
    if (shown) return;
    shown = true;
    root.classList.add('loaded');
    if (fitSystem) fitSystem();
    measure();
    F.redraw();
    // A link from another page to a section here: the page has only now been built, so the
    // browser's own jump landed in the wrong place. Go to the section again.
    if (location.hash.length > 1 && !reloadedTop) {
      var want = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (want && !want.hidden) { want.scrollIntoView(); setTimeout(function () { if (window.scrollY < 4 || !userMoved) want.scrollIntoView(); }, 450); }
    }
    setTimeout(function () { $$('[data-stat]').forEach(countUp); }, 900);
    setTimeout(function () { $$('.hn-line').forEach(function (l) { l.classList.add('done'); }); }, 2000);
  }

  /* ------------------------------------------------------------------
     Go
     ------------------------------------------------------------------ */
  render();
  initImages();
  initReveal();
  initNav();
  initScroll();
  initPointer();
  initTracker();
  initLightbox();
  initSeo();
  initActions();
  initSystem();
  initCopy();
  initExtras();
  initAmmoHud();
  initMotion();
  initPalette();
  initClock();
  initRoles();

  // The page is revealed once the fly-through has arrived and the fonts are in, so the
  // name is measured and shown in the right typeface. Fonts get 1.3 seconds at most.
  initIntro();
  function fontsDone() { fontsIn = true; go(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fontsDone);
  setTimeout(fontsDone, 1300);
})();
