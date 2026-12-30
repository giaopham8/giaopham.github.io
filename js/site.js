/* site.js: what all pages share. Without JavaScript every text stays readable, and
   movement is reduced for visitors who ask their device for less of it. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var part = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var bar = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 60; };

  /* ---- one label that follows the pointer ----------------------------------- */
  var tip = document.createElement('div');
  tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip);

  /* ---- figures: polish into view once, then tell the chart to draw ----------- */
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add('seen');
      e.target.dispatchEvent(new CustomEvent('seen'));
      setTimeout(function () { e.target.classList.remove('polish'); }, 1400);
    });
  }, { threshold: .12 });
  $$('.polish').forEach(function (el) { seen.observe(el); });
  window.addEventListener('beforeprint', function () {
    $$('.polish').forEach(function (el) { el.classList.remove('polish'); el.dispatchEvent(new CustomEvent('seen')); });
  });

  /* ---- scenes: scroll position drives the picture ---------------------------- */
  function scene(el, onMove) {
    var stage = $('.stage', el), beats = $$('.beat', el), now = -1, goal = 0, running = false;
    function measure() {
      var r = el.getBoundingClientRect(), top = parseFloat(getComputedStyle(stage).top) || 0;
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      goal = clamp((top - r.top) / Math.max(1, r.height - stage.offsetHeight));
      if (!running) { running = true; requestAnimationFrame(step); }
    }
    function step() {
      var gap = goal - now;
      now = calm || now < 0 || Math.abs(gap) < .0006 ? goal : now + gap * .16;
      beats.forEach(function (b) { b.classList.toggle('on', now >= +b.dataset.from && now <= +b.dataset.to); });
      onMove(now);
      if (now !== goal) requestAnimationFrame(step); else running = false;
    }
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    if (!calm && window.matchMedia('(hover: hover)').matches) {
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        stage.style.setProperty('--mx', e.clientX - r.left + 'px');
        stage.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    }
  }
  window.site = { $: $, $$: $$, calm: calm, clamp: clamp, part: part, bar: bar, scene: scene, tip: tip };

  /* ---- choose one panel (projects, roles, challenges) ------------------------ */
  $$('[data-tabs]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box), panels = $$('[role="tabpanel"]', box);
    function show(i) {
      tabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', k === i ? 'true' : 'false');
        t.tabIndex = k === i ? 0 : -1;
        panels[k].classList.toggle('on', k === i);
      });
      window.dispatchEvent(new Event('resize'));
    }
    function pick(i) {
      show(i);
      if (tabs[i].dataset.hash) history.replaceState(null, '', '#' + tabs[i].dataset.hash);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        var move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!move) return;
        e.preventDefault();
        var next = (i + move + tabs.length) % tabs.length;
        pick(next); tabs[next].focus();
      });
    });
    box.classList.add('ready');
    show(0);

    /* projects.html#inditex opens that project; projects.html#ix-peers opens one chapter of it.
       On the About page, the timeline opens the matching entry (#role-2, #chal-3). */
    function fromAddress(first) {
      var id = location.hash.slice(1), target = id && document.getElementById(id);
      tabs.forEach(function (t, i) {
        if (t.dataset.hash === id || (target && panels[i].contains(target))) {
          show(i);
          var to = !target ? tabs[0].parentNode : target === panels[i] ? box.closest('section') : target;
          to.scrollIntoView({ behavior: first ? 'instant' : 'auto' });
        }
      });
    }
    if (location.hash) requestAnimationFrame(function () { fromAddress(true); });
    window.addEventListener('hashchange', function () { fromAddress(false); });
  });

  /* ---- mark the section in view (dots on About, chapter bar on Projects) ------ */
  $$('[data-spy]').forEach(function (nav) {
    var links = $$('a[href^="#"]', nav), last = null;
    function mark() {
      if (!nav.offsetParent && getComputedStyle(nav).position !== 'fixed') return;
      var now = links[0], end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      links.forEach(function (a) {
        var t = document.getElementById(a.hash.slice(1));
        if (t && t.getBoundingClientRect().top < window.innerHeight * .42) now = a;
      });
      if (end && nav.classList.contains('dots')) now = links[links.length - 1];
      if (now === last) return;
      last = now;
      links.forEach(function (a) { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var row = now.parentNode;
      if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: now.offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' });
    }
    window.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  });

  /* ---- home: noise, then order, then the finding ----------------------------- */
  var home = $('#opening');
  if (home && window.makeField) {
    var text = $('.hero-text', home);
    var field = window.makeField($('canvas', home), {
      box: function (name, W, H) {
        var side = W < 720 ? 18 : Math.max(24, W * .05);
        var used = text.offsetTop + text.offsetHeight;
        if (name === 'date-low') return { l: side, r: W - side, t: Math.min(Math.max(used - H * .02, H * .5), H * .78), b: H - (W < 720 ? 112 : 46) };
        return { l: side, r: W - side, t: H * (W < 720 ? .4 : .36), b: H - 42 };
      }
    });
    scene(home, function (p) {
      if (p < .36) field.draw({ a: 'date-low', b: 'date-high', t: part(p, .06, .26), axisA: 0, axisB: part(p, .2, .28) });
      else field.draw({ a: 'date-high', b: 'level-high', t: part(p, .4, .62), loss: part(p, .7, .74), dim: part(p, .7, .8) });
    });
    if (document.fonts) document.fonts.ready.then(field.redo);
  }

  /* small pictures on the project panels, drawn from the same data */
  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, parent, textContent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (textContent !== undefined) n.textContent = textContent;
    if (parent) parent.appendChild(n);
    return n;
  }
  var m1 = $('#mini-superstore'), m2 = $('#mini-inditex');
  if (m1 && window.SUPERSTORE) {
    var v = window.SUPERSTORE.byLevel, w = 440 / v.length, y = function (x) { return 100 - Math.sign(x) * Math.sqrt(Math.abs(x) / 66420) * 96; };
    svg('line', { x1: 0, x2: 440, y1: 100, y2: 100, stroke: 'currentColor', 'stroke-width': 1, opacity: .5 }, m1);
    v.forEach(function (l, i) {
      var a = y(l[3]);
      svg('rect', { x: i * w + 3, width: w - 6, y: Math.min(a, 100), height: Math.max(2, Math.abs(a - 100)), style: 'fill:' + (l[3] < 0 ? 'var(--loss)' : 'var(--ink)') }, m1);
      if ([0, 3, 4, 11].indexOf(i) > -1) svg('text', { x: i * w + w / 2, y: 178, 'text-anchor': 'middle', 'font-size': 14, fill: 'currentColor' }, m1, Math.round(l[0] * 100) + '%');
    });
  }
  if (m2 && window.INDITEX) {
    var it = window.INDITEX.items, yy = function (x) { return 150 - (x - 3500) / 1900 * 132; }, xs = [10, 160, 310];
    [['Free cash flow', 'var(--loss)', 'Free cash flow'], ['Dividends paid', 'var(--plan)', 'Dividends']].forEach(function (s) {
      var vals = it[s[0]];
      svg('polyline', { points: vals.map(function (q, i) { return xs[i] + ',' + yy(q); }).join(' '), style: 'fill:none;stroke:' + s[1] + ';stroke-width:3' }, m2);
      vals.forEach(function (q, i) { svg('circle', { cx: xs[i], cy: yy(q), r: 5, style: 'fill:' + s[1] }, m2); });
      svg('text', { x: 324, y: yy(vals[2]) + 5, 'font-size': 14, fill: 'currentColor' }, m2, s[2]);
    });
    window.INDITEX.years.forEach(function (t, i) { svg('text', { x: xs[i], y: 178, 'text-anchor': i ? 'middle' : 'start', 'font-size': 14, fill: 'currentColor' }, m2, t); });
  }

  /* ---- about: a line that starts tangled and finds its way ------------------- */
  var walk = $('.has-path');
  if (walk) {
    var layer = svg('svg', { class: 'path', 'aria-hidden': 'true' });
    walk.prepend(layer);
    var line = svg('path', {}, layer), length = 0, knot = 0, stops = [];
    var route = function () {
      var W = walk.offsetWidth, base = walk.getBoundingClientRect(), wide = window.innerWidth > 960;
      layer.setAttribute('width', W); layer.setAttribute('height', walk.offsetHeight);
      var wrap = $('.wrap', walk).getBoundingClientRect(), left = Math.max(10, wrap.left - base.left - Math.min(44, wrap.left * .55)), right = W - left;
      var intro = $('.intro', walk), top = intro.offsetTop, low = top + intro.offsetHeight;
      var cx = wide ? W * .56 : W * .72, cy = low - (wide ? 104 : 62), s = wide ? .92 : .6;
      /* the tangle: she had to figure things out on her own */
      var d = 'M' + (cx + 150 * s) + ',' + (cy - 46 * s) +
        'c' + [-90 * s, -70 * s, -190 * s, 30 * s, -96 * s, 66 * s] + 'c' + [80 * s, 30 * s, 120 * s, -96 * s, 10 * s, -92 * s] +
        'c' + [-110 * s, 4 * s, -120 * s, 110 * s, -20 * s, 100 * s] + 'c' + [90 * s, -10 * s, 40 * s, -120 * s, -50 * s, -70 * s] +
        'c' + [-70 * s, 40 * s, -20 * s, 96 * s, 60 * s, 74 * s];
      var from = [cx + 54 * s, cy + 32 * s], side = left;
      line.setAttribute('d', d);
      knot = line.getTotalLength();
      /* then straight on, crossing the page only in the gaps between sections */
      var gaps = $$('[data-stop]', walk).map(function (sec) { return sec.getBoundingClientRect().top - base.top - (sec.dataset.stop === 'first' ? 34 : wide ? 74 : 50); });
      gaps.forEach(function (gapY, i) {
        var down = i + 1 < gaps.length ? gaps[i + 1] - 60 : walk.offsetHeight;
        d += 'C' + [from[0], gapY, side + (side === left ? 160 : -160), gapY, side + (side === left ? 60 : -60), gapY] +
             'Q' + [side, gapY, side, gapY + 60] + 'L' + [side, Math.max(gapY + 70, down)];
        from = [side, down];
        side = side === left ? right : left;
      });
      line.setAttribute('d', d);
      length = line.getTotalLength();
      line.style.strokeDasharray = length;
      stops = [];
      for (var i = 0; i <= 240; i++) { var pt = line.getPointAtLength(length * i / 240); stops.push(pt.y); }
      follow();
    };
    var follow = function () {
      if (calm) { line.style.strokeDashoffset = 0; return; }
      var y = window.innerHeight * .74 - walk.getBoundingClientRect().top, far = 0;
      for (var i = 0; i < stops.length; i++) if (stops[i] <= y) far = i;
      /* the tangle is always complete, so the first screen already shows it */
      line.style.strokeDashoffset = length - Math.max(length * far / 240, knot);
    };
    line.style.transition = 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)';
    window.addEventListener('scroll', follow, { passive: true });
    new ResizeObserver(route).observe(walk);
    if (document.fonts) document.fonts.ready.then(route);

    var today = $('.now');
    if (today) { var t = new Date(); today.style.setProperty('--a', (t.getFullYear() + (t.getMonth() + t.getDate() / 31) / 12).toFixed(3)); today.hidden = false; }
    $$('.lane a').forEach(function (a) {
      if (!a.dataset.tip) return;
      a.addEventListener('pointerenter', function () {
        var r = a.getBoundingClientRect();
        tip.textContent = a.dataset.tip; tip.classList.add('on');
        tip.style.transform = 'translate(' + Math.min(r.left, window.innerWidth - 250) + 'px,' + (r.top - 52) + 'px)';
      });
      a.addEventListener('pointerleave', function () { tip.classList.remove('on'); });
    });
  }

  /* photo leans towards the mouse */
  var photo = $('.photo');
  if (photo && !calm && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    photo.addEventListener('pointermove', function (e) {
      var r = photo.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, q = (e.clientY - r.top) / r.height - .5;
      photo.style.transform = 'perspective(900px) rotateX(' + -q * 7 + 'deg) rotateY(' + x * 9 + 'deg)';
    });
    photo.addEventListener('pointerleave', function () { photo.style.transform = ''; });
  }

  /* ---- research: 51 countries by 13 years = 663 observations ------------------ */
  var panel = $('.panel-years');
  if (panel) {
    var cv = $('canvas', panel), cap = $('figcaption', panel), rest = cap.textContent, col = -1, row = -1, shown = calm ? 1 : 0;
    var paintPanel = function () {
      var W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d'), css = getComputedStyle(panel);
      if (!W) return;
      cv.width = W * dpr; cv.height = H * dpr; c.scale(dpr, dpr);
      var ink = css.getPropertyValue('--ink'), gold = css.getPropertyValue('--plan'), dx = W / 51, dy = H / 13, seed = 7;
      for (var i = 0; i < 663; i++) {
        var x = i % 51, y = Math.floor(i / 51), r = [];
        for (var k = 0; k < 8; k++) { seed = (seed * 16807) % 2147483647; r.push(seed / 2147483647); }
        if ((x / 51 + r[7] * .18) / 1.18 > shown) continue;
        c.fillStyle = x === col || y === row ? gold : ink;
        c.globalAlpha = x === col || y === row ? 1 : .42 + r[6] * .5;
        var l = x * dx + dx * .12, t = y * dy + dy * .12, w = dx * .76, h = dy * .76, q = .3;
        c.beginPath();
        c.moveTo(l + r[0] * w * q, t + r[1] * h * q); c.lineTo(l + w - r[2] * w * q, t + r[3] * h * q);
        c.lineTo(l + w - r[4] * w * q, t + h - r[5] * h * q); c.lineTo(l + r[2] * w * q, t + h - r[0] * h * q); c.fill();
      }
    };
    var grow = function () { shown = Math.min(1, shown + .022); paintPanel(); if (shown < 1) requestAnimationFrame(grow); };
    panel.addEventListener('seen', grow);
    cv.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(), c2 = Math.floor((e.clientX - r.left) / r.width * 51), r2 = Math.floor((e.clientY - r.top) / r.height * 13);
      if (c2 === col && r2 === row) return;
      col = c2; row = r2;
      cap.textContent = 'This row is ' + (2008 + Math.max(0, Math.min(12, row))) + ' for all 51 countries. This column is one country in all 13 years.';
      paintPanel();
    });
    cv.addEventListener('pointerleave', function () { col = row = -1; cap.textContent = rest; paintPanel(); });
    new ResizeObserver(paintPanel).observe(cv);
    new MutationObserver(paintPanel).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
})();
