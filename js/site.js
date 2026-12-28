/* Project choice, chart buttons, role lists and scroll effects. The pages also work
   without this file, and movement is off for visitors who prefer less of it. */
(function () {
  /* ---- Charts: each button group picks one part of the view's key --------- */
  document.querySelectorAll('[data-explorer]').forEach(function (box) {
    var views = JSON.parse(box.querySelector('script').textContent);
    var groups = Array.prototype.slice.call(box.querySelectorAll('.filters'));
    var body = box.querySelector('tbody');

    function draw() {
      var key = groups.map(function (g) {
        return g.querySelector('[aria-pressed="true"]').dataset.key;
      }).join('|');
      var view = views[key];
      var values = view.rows.map(function (r) { return r[1]; });
      var low = Math.min(0, view.min === undefined ? Math.min.apply(null, values) : view.min);
      var high = Math.max(0, view.max === undefined ? Math.max.apply(null, values) : view.max);

      box.querySelector('caption').innerHTML = view.caption;
      box.querySelector('.note').innerHTML = view.note;
      while (body.rows.length > view.rows.length) body.deleteRow(-1);
      while (body.rows.length < view.rows.length) body.appendChild(body.rows[0].cloneNode(true));
      view.rows.forEach(function (r, i) {
        var row = body.rows[i];
        var bar = row.querySelector('.bar');
        row.className = r[3] ? 'lead' : '';
        row.querySelector('th').innerHTML = r[0];
        row.querySelector('.val').textContent = r[2];
        bar.style.setProperty('--s', (Math.min(r[1], 0) - low) / (high - low));
        bar.style.setProperty('--w', Math.abs(r[1]) / (high - low));
      });
    }

    groups.forEach(function (group) {
      group.addEventListener('click', function (e) {
        var btn = e.target.closest('.filter');
        if (!btn) return;
        group.querySelectorAll('.filter').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        draw();
      });
    });
  });

  /* ---- Choose one panel (projects, roles, challenges) ---------------------- */
  document.querySelectorAll('[data-tabs]').forEach(function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(box.querySelectorAll('[role="tabpanel"]'));

    function pick(i) {
      show(i);
      if (tabs[i].dataset.hash) history.replaceState(null, '', '#' + tabs[i].dataset.hash);
    }
    function show(i) {
      tabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', k === i ? 'true' : 'false');
        t.tabIndex = k === i ? 0 : -1;
        panels[k].classList.toggle('on', k === i);
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        var move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!move) return;
        e.preventDefault();
        var next = (i + move + tabs.length) % tabs.length;
        pick(next);
        tabs[next].focus();
      });
    });
    box.classList.add('ready');
    show(0);

    /* projects also answer to an address such as projects.html#inditex */
    function fromAddress() {
      tabs.forEach(function (t, i) {
        if (t.dataset.hash && location.hash === '#' + t.dataset.hash) show(i);
      });
    }
    if (tabs[0].dataset.hash) {
      fromAddress();
      window.addEventListener('hashchange', function () { fromAddress(); window.scrollTo(0, 0); });
    }
  });

  /* ---- Dots at the side: mark the section in view ------------------------- */
  var dots = Array.prototype.slice.call(document.querySelectorAll('.dots a'));
  if (dots.length) {
    var mark = function () {
      var end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      var now = 0;
      dots.forEach(function (d, i) {
        if (document.querySelector(d.hash).getBoundingClientRect().top < window.innerHeight * 0.45) now = i;
      });
      if (end) now = dots.length - 1;
      dots.forEach(function (d, i) {
        if (i === now) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  }

  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---- About: one turn of the wheel moves one screen ----------------------- */
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  if (pages.length) {
    var roomy = window.matchMedia('(min-width: 721px) and (min-height: 481px)');
    var started = -9999;
    var last = 0;
    var size = 0;
    var same = 0;
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.shiftKey || !e.deltaY || !roomy.matches) return;
      var now = e.timeStamp;
      var quiet = now - last;
      var d = Math.abs(e.deltaY);
      same = d === size ? same + 1 : 0;
      /* turned again: after a rest, a stronger push, or the steady clicks of a mouse wheel */
      var again = quiet >= 120 || (d > 15 && d > size * 1.3) || (d >= 100 && same >= 3);
      last = now;
      size = d;
      if (now - started < 700 || !again) {
        e.preventDefault();
        return;
      }
      var bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      var stops = pages.map(function (p) { return p.offsetTop - bar; });
      stops[0] = 0;
      var at = 0;
      stops.forEach(function (s, i) { if (s <= window.scrollY + 3) at = i; });
      var page = pages[at];
      var next = at + 1;
      if (e.deltaY > 0) {
        /* a part taller than the screen scrolls normally to its end first */
        if (page.offsetTop + page.offsetHeight > window.scrollY + window.innerHeight + 24) return;
      } else {
        if (window.scrollY > stops[at] + 3) return;
        next = at - 1;
      }
      if (next < 0 || next >= stops.length) return;
      e.preventDefault();
      started = now;
      window.scrollTo({ top: stops[next], behavior: 'smooth' });
    }, { passive: false });
  }

  /* ---- Content slides in when first seen ------------------------------------ */
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('seen');
      seen.unobserve(e.target);
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.section > .wrap').forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('wait');
    seen.observe(el);
  });

  /* ---- Photo leans towards the mouse -------------------------------------- */
  var photo = document.querySelector('.photo');
  if (photo && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    photo.addEventListener('pointermove', function (e) {
      var r = photo.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      photo.style.transform = 'perspective(900px) rotateX(' + (-y * 8) + 'deg) rotateY(' + (x * 10) + 'deg)';
    });
    photo.addEventListener('pointerleave', function () { photo.style.transform = ''; });
  }
})();
