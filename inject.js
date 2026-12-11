/*
 * geocitiesize - makes the current page look like it is 1997.
 *
 * This one file is the whole effect. It is used three ways:
 *   - injected by cli.js into a throwaway Playwright browser
 *   - wrapped into a bookmarklet by index.html
 *   - pasted into a devtools console
 *
 * Running it a second time on the same page undoes it.
 * It only uses createElement/textContent (no innerHTML) so that it keeps
 * working on sites that enforce Trusted Types.
 */
(function () {
  'use strict';

  var w = window;
  var d = document;

  if (w.__geocitiesize) {
    w.__geocitiesize.off();
    return;
  }
  if (!d.body) return;

  var opts = w.__GEOCITIESIZE_OPTS || {};
  var added = [];
  var marked = [];
  var cleanups = [];
  var originalTitle = d.title;

  // ---------------------------------------------------------------- helpers

  function el(tag, attrs, kids) {
    var node = d.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (key) {
      if (key === 'text') node.textContent = attrs[key];
      else if (key === 'class') node.className = 'gc ' + attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    if (!attrs['class']) node.className = 'gc';
    (kids || []).forEach(function (kid) {
      node.appendChild(typeof kid === 'string' ? d.createTextNode(kid) : kid);
    });
    return node;
  }

  function add(parent, node, first) {
    if (first && parent.firstChild) parent.insertBefore(node, parent.firstChild);
    else parent.appendChild(node);
    added.push(node);
    return node;
  }

  function on(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanups.push(function () {
      target.removeEventListener(type, handler, options);
    });
  }

  function hash(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return h;
  }

  // ------------------------------------------------------------------ style

  function tile(bg, big, small) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120">' +
      '<rect width="120" height="120" fill="' + bg + '"/>' +
      '<g fill="' + big + '">' +
      '<path d="M20 12l2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z"/>' +
      '<path d="M88 70l1.5 4.5h4.5l-3.7 3 1.5 4.5-3.8-3-3.8 3 1.5-4.5-3.7-3h4.5z"/>' +
      '</g>' +
      '<g fill="' + small + '">' +
      '<circle cx="60" cy="30" r="1.2"/><circle cx="100" cy="18" r="1"/>' +
      '<circle cx="35" cy="75" r="1.4"/><circle cx="72" cy="104" r="1"/>' +
      '<circle cx="10" cy="100" r="1.2"/><circle cx="108" cy="50" r="0.9"/>' +
      '</g></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  // Two palettes: pale yellow by default, starry night when the browser or
  // operating system is in dark mode.
  var light =
    '--gc-bg:#ffffcc;--gc-tile:' + tile('#ffffcc', '#ffdd66', '#ff99cc') + ';' +
    '--gc-text:#000080;--gc-link:#0000ee;--gc-visited:#800080;' +
    '--gc-head:#cc0000;--gc-spin:-100deg;--gc-head-shadow:#ffcc00;--gc-panel:#ccffff;--gc-ring:#ffffff';
  var dark =
    '--gc-bg:#000033;--gc-tile:' + tile('#000033', '#ffff66', '#ffffff') + ';' +
    '--gc-text:#ffff66;--gc-link:#00ffff;--gc-visited:#ff66ff;' +
    '--gc-head:#ff3333;--gc-spin:100deg;--gc-head-shadow:#0000ff;--gc-panel:#000033;--gc-ring:#000066';
  var comic = '"Comic Sans MS","Comic Sans","Chalkboard SE","Comic Neue",cursive';

  // An outline in the page background colour, so that headlines laid over
  // photos stay readable. On the plain background it is invisible.
  var halo = ['2px 0', '-2px 0', '0 2px', '0 -2px', '1.5px 1.5px', '-1.5px 1.5px',
    '1.5px -1.5px', '-1.5px -1.5px'].map(function (offset) {
    return offset + ' 0 var(--gc-bg)';
  }).concat('0 0 6px var(--gc-bg)').join(',');

  var css = [
    'html{' + light + '}',
    '@media (prefers-color-scheme:dark){html{' + dark + '}}',
    'html.gc-light{' + light + '}',
    'html.gc-dark{' + dark + '}',
    'html,body{background:var(--gc-bg) var(--gc-tile) repeat !important}',
    'body *{font-family:' + comic + ' !important;color:var(--gc-text) !important;' +
      'background-color:transparent !important;border-radius:0 !important;' +
      'box-shadow:none !important;text-shadow:none !important;' +
      // undo gradient/transparent text fills, which would hide the text
      '-webkit-text-fill-color:currentcolor !important}',
    'body a,body a *{color:var(--gc-link) !important;text-decoration:underline !important;' +
      'text-shadow:' + halo + ' !important}',
    'body a:visited,body a:visited *{color:var(--gc-visited) !important}',
    'body a:hover,body a:hover *{color:#ff0000 !important}',
    'body h1,body h1 *,body h2,body h2 *,body h3,body h3 *{color:var(--gc-head) !important;' +
      'text-shadow:' + halo + ',4px 4px 0 var(--gc-head-shadow) !important}',
    'body h1,body h2,body h3{text-align:center !important;' +
      'animation:gc-rainbow 2s linear infinite alternate !important}',
    'body table,body td,body th{border:3px ridge #c0c0c0 !important}',
    'body hr{height:6px !important;border:0 !important;background:linear-gradient(90deg,' +
      '#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00) !important}',
    'body button,body input[type=submit],body input[type=button]{' +
      'background-color:#c0c0c0 !important;color:#000 !important;' +
      'border:3px outset #fff !important}',
    'body button *{color:#000 !important}',
    'body input,body textarea,body select{background-color:#fff !important;' +
      'color:#000 !important;border:2px inset #c0c0c0 !important}',
    'body img.gc-img{border:5px ridge #ff00ff !important}',

    // our own furniture (class selectors, so they beat the "body *" rules)
    '.gc-top{position:relative !important;z-index:2147483000 !important;' +
      'margin:0 !important;padding:0 !important;text-align:center !important;' +
      'background-color:#000 !important}',
    '.gc-marquee{display:block !important;padding:6px 0 !important;' +
      'font-size:20px !important;font-weight:bold !important;color:#00ff00 !important;' +
      'background-color:#000 !important;border-bottom:3px ridge #ff00ff !important}',
    '.gc-construction{padding:8px !important;font-size:18px !important;' +
      'font-weight:bold !important;color:#000 !important;letter-spacing:2px !important;' +
      'background:repeating-linear-gradient(45deg,#ffcc00 0 20px,#000 20px 40px) !important}',
    '.gc-construction span{display:inline-block !important;padding:2px 12px !important;' +
      'color:#000 !important;background-color:#ffcc00 !important;' +
      'border:2px solid #000 !important}',
    '.gc-blink{animation:gc-blink 1s steps(1,end) infinite !important}',
    '.gc-new{margin-left:8px !important;padding:0 5px !important;font-size:12px !important;' +
      'color:#ffff00 !important;background-color:#ff0000 !important;' +
      'text-shadow:none !important;vertical-align:middle !important}',
    '.gc-footer{position:relative !important;clear:both !important;' +
      'margin:40px 0 0 !important;padding:20px 10px 70px !important;' +
      'text-align:center !important;font-size:14px !important;' +
      'border-top:6px ridge #ff00ff !important;background-color:var(--gc-panel) !important}',
    '.gc-footer p{margin:10px 0 !important;color:var(--gc-text) !important}',
    '.gc-digit{display:inline-block !important;margin:0 1px !important;' +
      'padding:2px 5px !important;font:bold 20px "Courier New",monospace !important;' +
      'color:#00ff00 !important;background-color:#000 !important;' +
      'border:2px inset #808080 !important}',
    '.gc-ring{display:inline-block !important;padding:6px 14px !important;' +
      'border:3px outset #c0c0c0 !important;background-color:var(--gc-ring) !important}',
    '.gc-controls{position:fixed !important;right:10px !important;bottom:10px !important;' +
      'z-index:2147483647 !important}',
    '.gc-btn{margin-left:6px !important;padding:4px 10px !important;' +
      'font-size:13px !important;cursor:pointer !important;color:#000 !important;' +
      'background-color:#c0c0c0 !important;border:3px outset #fff !important}',
    '.gc-spark{position:fixed !important;z-index:2147483646 !important;' +
      'pointer-events:none !important;font-size:16px !important;' +
      'color:#ffff00 !important;animation:gc-fall .7s linear forwards !important}',

    // the heading colour cycles only through hues that stay readable on the
    // current background: red to purple on light, red to green on dark
    '@keyframes gc-rainbow{from{filter:hue-rotate(0deg)}to{filter:hue-rotate(var(--gc-spin))}}',
    // --- motion: everything below moves
    'html,body{animation:gc-drift 12s linear infinite !important}',
    'body h1{animation:gc-rainbow 2s linear infinite alternate,' +
      'gc-pulse .8s ease-in-out infinite alternate !important}',
    'body hr{background-size:200% 100% !important;' +
      'animation:gc-slide 2s linear infinite !important}',
    'body img.gc-img:hover{animation:gc-wobble .5s ease-in-out infinite !important}',
    '.gc-construction{animation:gc-stripes 1s linear infinite !important}',
    '.gc-motion{position:fixed !important;pointer-events:none !important;' +
      'z-index:2147483600 !important;text-shadow:none !important;line-height:1 !important}',
    '.gc-faller{top:-40px !important;animation-name:gc-snow !important;' +
      'animation-timing-function:linear !important;' +
      'animation-iteration-count:infinite !important}',
    '.gc-flyer{left:-90px !important;font-size:36px !important;' +
      'animation-name:gc-fly !important;animation-timing-function:linear !important;' +
      'animation-iteration-count:infinite !important}',
    '.gc-bob{display:inline-block !important;' +
      'animation:gc-bob .9s ease-in-out infinite alternate !important}',
    '.gc-bounce-x{left:0 !important;top:0 !important;' +
      'animation:gc-bx 7s linear infinite alternate !important}',
    '.gc-bounce-y{display:block !important;' +
      'animation:gc-by 4.3s linear infinite alternate !important}',
    '.gc-badge{display:block !important;width:120px !important;padding:8px 6px !important;' +
      'text-align:center !important;font-size:14px !important;font-weight:bold !important;' +
      'line-height:1.2 !important;color:#ffff00 !important;' +
      'background-color:#ff0000 !important;border:4px dashed #ffff00 !important;' +
      'animation:gc-hue 2s linear infinite !important}',
    '.gc-row{font-size:30px !important;letter-spacing:6px !important}',
    '.gc-dance{display:inline-block !important;' +
      'animation:gc-dance .35s ease-in-out infinite alternate !important}',
    '.gc-flame{display:inline-block !important;transform-origin:50% 100% !important;' +
      'animation:gc-flicker .25s ease-in-out infinite alternate !important}',
    '.gc-spin{display:inline-block !important;margin-right:6px !important;' +
      'font-size:22px !important;font-weight:bold !important;color:#ff00ff !important;' +
      'animation:gc-spin 1.5s linear infinite !important}',
    '.gc-thanks{display:block !important;margin:10px auto !important;max-width:600px !important;' +
      'font-size:18px !important;font-weight:bold !important;color:#ff00ff !important}',

    '@keyframes gc-drift{to{background-position:120px 120px}}',
    '@keyframes gc-pulse{to{transform:scale(1.06)}}',
    '@keyframes gc-slide{to{background-position:200% 0}}',
    '@keyframes gc-wobble{0%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}' +
      '100%{transform:rotate(-4deg)}}',
    '@keyframes gc-stripes{to{background-position:56.57px 0}}',
    '@keyframes gc-snow{to{transform:translateY(calc(100vh + 80px)) rotate(360deg)}}',
    '@keyframes gc-fly{to{transform:translateX(calc(100vw + 180px))}}',
    '@keyframes gc-bob{to{transform:translateY(-18px) rotate(8deg)}}',
    '@keyframes gc-bx{to{transform:translateX(calc(100vw - 150px))}}',
    '@keyframes gc-by{to{transform:translateY(calc(100vh - 80px))}}',
    '@keyframes gc-hue{to{filter:hue-rotate(360deg)}}',
    '@keyframes gc-dance{to{transform:translateY(-12px) rotate(10deg)}}',
    '@keyframes gc-flicker{to{transform:scaleY(1.3) skewX(4deg)}}',
    '@keyframes gc-spin{to{transform:rotateY(360deg)}}',
    '@keyframes gc-blink{0%{visibility:visible}50%{visibility:hidden}}',
    '@keyframes gc-fall{to{transform:translateY(30px) rotate(180deg);opacity:0}}',
    // people who ask their system for less motion get the look without the movement
    '@media (prefers-reduced-motion:reduce){html,body,body *{animation:none !important}' +
      '.gc-motion{display:none !important}}'
  ].join('\n');

  var style = el('style', { text: css });
  add(d.head || d.documentElement, style);

  // ------------------------------------------------------------- top banner

  var siteName = (originalTitle || location.hostname || 'my homepage').trim();
  var visitors = 1337 + (hash(location.hostname || siteName) % 98000);

  var marquee = el('marquee', { class: 'gc-marquee', scrollamount: '8' }, [
    '~*~ Welcome to ' + siteName + ' ~*~ You are visitor number ' + visitors +
      '!!! ~*~ Please sign my guestbook ~*~ This page is best viewed in Netscape ' +
      'Navigator 4.0 ~*~'
  ]);
  var construction = el('div', { class: 'gc-construction' }, [
    el('span', { class: 'gc-blink', text: '🚧 UNDER CONSTRUCTION 🚧' })
  ]);
  add(d.body, el('div', { class: 'gc-top' }, [marquee, construction]), true);

  // -------------------------------------------------- touch up page content

  Array.prototype.slice.call(d.querySelectorAll('img')).forEach(function (img) {
    if (img.width >= 100 && img.height >= 100) {
      img.classList.add('gc-img');
      marked.push(img);
    }
  });

  Array.prototype.slice.call(d.querySelectorAll('h2,h3'), 0, 3).forEach(function (h) {
    add(h, el('span', { class: 'gc-new gc-blink', text: 'NEW!' }));
  });

  d.title = '~*~ ' + siteName + ' ~*~';

  // ----------------------------------------------------------------- footer

  function fakeLink(text) {
    var a = el('a', { href: '#', text: text });
    on(a, 'click', function (e) { e.preventDefault(); });
    return a;
  }

  // a row of glyphs that each animate slightly out of step with the next
  function row(glyphs, cls, count) {
    var chars = Array.from(glyphs);
    var out = [];
    for (var i = 0; i < count; i++) {
      var item = el('span', { class: cls, text: chars[i % chars.length] });
      item.style.animationDelay = (-(i * 0.13) % 1).toFixed(2) + 's';
      out.push(item);
    }
    return out;
  }

  var digits = ('000000' + visitors).slice(-6).split('').map(function (n) {
    return el('span', { class: 'gc-digit', text: n });
  });

  add(d.body, el('div', { class: 'gc-footer' }, [
    el('p', { class: 'gc-row' }, row('🔥', 'gc-flame', 12)),
    el('p', {}, ['You are visitor number']),
    el('p', {}, digits),
    el('p', {}, [
      el('span', { class: 'gc-ring' }, [
        fakeLink('<< Prev'), ' | The Cool Homepages WebRing | ',
        fakeLink('Random'), ' | ', fakeLink('Next >>')
      ])
    ]),
    el('p', {}, [
      fakeLink('📖 Sign my guestbook'), '  •  ',
      el('span', { class: 'gc-spin', text: '@' }),
      fakeLink('📧 E-mail the webmaster')
    ]),
    el('p', { class: 'gc-row' }, row('🕺💃', 'gc-dance', 8)),
    el('marquee', { class: 'gc-thanks', behavior: 'alternate', scrollamount: '6' }, [
      '~ Thanks for visiting!!! Come back soon! ~'
    ]),
    el('p', {}, ['Best viewed with Netscape Navigator 4.0 at 800x600. Made with Notepad.']),
    el('p', {}, ['Last updated: 03/14/1998  •  © 1997 All rights reserved'])
  ]));

  // ------------------------------------------------------------------ music
  // A small square-wave loop standing in for the obligatory autoplaying MIDI.

  var audio = null;
  var musicTimer = null;
  var step = 0;
  // semitones relative to A4; null is a rest
  var tune = [
    3, 7, 10, 15, 10, 7, 3, null,
    0, 3, 7, 12, 7, 3, 0, null,
    -4, 0, 3, 8, 3, 0, -4, null,
    -2, 2, 5, 10, 5, 2, -2, null
  ];

  function tick() {
    var note = tune[step++ % tune.length];
    if (note === null || !audio) return;
    var t = audio.currentTime;
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = 'square';
    osc.frequency.value = 440 * Math.pow(2, note / 12);
    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  function musicOn() {
    var AC = w.AudioContext || w.webkitAudioContext;
    if (!AC || musicTimer) return;
    audio = audio || new AC();
    if (audio.resume) audio.resume();
    musicTimer = setInterval(tick, 150);
    musicBtn.textContent = '♫ MIDI: ON';
  }

  function musicOff() {
    clearInterval(musicTimer);
    musicTimer = null;
    musicBtn.textContent = '♫ MIDI: OFF';
  }

  // --------------------------------------------------------------- controls

  var musicBtn = el('button', { class: 'gc-btn', type: 'button', text: '♫ MIDI: OFF' });
  var undoBtn = el('button', { class: 'gc-btn', type: 'button', text: '✖ Undo' });
  on(musicBtn, 'click', function () { if (musicTimer) musicOff(); else musicOn(); });
  // Starts on the browser's light/dark setting; the button overrides it.
  var root = d.documentElement;
  var themeBtn = el('button', { class: 'gc-btn', type: 'button', text: '\u263C Light / Dark' });
  on(themeBtn, 'click', function () {
    var isDark = root.classList.contains('gc-dark') ||
      (!root.classList.contains('gc-light') && w.matchMedia &&
        w.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.remove('gc-light', 'gc-dark');
    root.classList.add(isDark ? 'gc-light' : 'gc-dark');
  });
  on(undoBtn, 'click', function () { off(); });
  add(d.body, el('div', { class: 'gc-controls' }, [themeBtn, musicBtn, undoBtn]));

  if (opts.music) musicOn();

  // ---------------------------------------------------------- moving things
  // All of these ignore the mouse (pointer-events: none), so the page under
  // them still works.

  var fallColors = ['#ff00ff', '#ffcc00', '#00ccff', '#ff3333', '#33cc33'];
  var fallGlyphs = ['\u2605', '\u2726', '\u273F', '\u2665', '\u2606'];
  for (var f = 0; f < 16; f++) {
    var faller = el('span', { class: 'gc-motion gc-faller', text: fallGlyphs[f % 5] });
    var seconds = 6 + Math.random() * 9;
    faller.style.left = (Math.random() * 98).toFixed(1) + '%';
    faller.style.fontSize = Math.round(16 + Math.random() * 18) + 'px';
    faller.style.animationDuration = seconds.toFixed(1) + 's';
    faller.style.animationDelay = (-Math.random() * seconds).toFixed(1) + 's';
    faller.style.setProperty('color', fallColors[f % 5], 'important');
    add(d.body, faller);
  }

  [['🛸', 14, 14], ['🚀', 50, 8], ['🦋', 74, 19]].forEach(function (spec, i) {
    var flyer = el('span', { class: 'gc-motion gc-flyer' }, [
      el('span', { class: 'gc-bob', text: spec[0] })
    ]);
    flyer.style.top = spec[1] + '%';
    flyer.style.animationDuration = spec[2] + 's';
    flyer.style.animationDelay = -(i * 3) + 's';
    add(d.body, flyer);
  });

  // bounces around the window like a screensaver logo
  add(d.body, el('div', { class: 'gc-motion gc-bounce-x' }, [
    el('div', { class: 'gc-bounce-y' }, [
      el('div', { class: 'gc-badge', text: '\u2605 COOL SITE OF THE DAY \u2605' })
    ])
  ]));

  // ----------------------------------------------------------- cursor trail

  var sparks = ['✨', '★', '☆', '✿'];
  var lastSpark = 0;
  on(d, 'mousemove', function (e) {
    var now = Date.now();
    if (now - lastSpark < 40) return;
    lastSpark = now;
    var spark = el('span', {
      class: 'gc-spark',
      text: sparks[Math.floor(Math.random() * sparks.length)]
    });
    spark.style.left = e.clientX + 6 + 'px';
    spark.style.top = e.clientY + 6 + 'px';
    d.body.appendChild(spark);
    setTimeout(function () { spark.remove(); }, 700);
  }, { passive: true });

  // ------------------------------------------------------------------- undo

  function off() {
    musicOff();
    if (audio && audio.close) audio.close();
    cleanups.forEach(function (fn) { fn(); });
    added.forEach(function (node) { node.remove(); });
    marked.forEach(function (node) { node.classList.remove('gc-img'); });
    Array.prototype.slice.call(d.querySelectorAll('.gc-spark')).forEach(function (node) {
      node.remove();
    });
    root.classList.remove('gc-light', 'gc-dark');
    d.title = originalTitle;
    delete w.__geocitiesize;
  }

  w.__geocitiesize = { off: off };
})();
