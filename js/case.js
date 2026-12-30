/* case.js: the interactive charts on projects.html.
   All figures come from js/data/*.js, which are read from the workbooks in files/.
   Every chart shows something that is also in the reports. */
(function () {
  'use strict';
  var S = window.SUPERSTORE, X = window.INDITEX, site = window.site, $ = site.$, $$ = site.$$;
  var minus = function (s, v) { return (v < 0 ? '−' : '') + s; };
  var k = function (v, plus) { return (plus && v > 0 ? '+' : '') + minus('$' + (Math.abs(v) / 1000).toFixed(1) + 'k', v); };
  var pct = function (v, d) { return minus(Math.abs(v * 100).toFixed(d === undefined ? 1 : d) + '%', v); };
  var eur = function (v) { return minus('€' + Math.abs(v).toLocaleString('en-US') + 'm', v); };
  function el(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function say(box, html) { box.innerHTML = html; }
  /* a row of buttons where one is on */
  function choose(box, fn) {
    var btns = $$('button', box);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        fn(b.dataset.key, b);
      });
    });
    return (btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || btns[0]).dataset.key;
  }
  /* every chart can also be read as a table */
  function numbers(fig, head, rows) {
    var d = $('details.numbers', fig);
    if (!d) { d = el('details', 'numbers', fig); el('summary', '', d, 'Show the numbers'); el('div', 'table-scroll', d); }
    var box = $('div', d); box.textContent = '';
    var t = el('table', '', box), tr = el('tr', '', el('thead', '', t));
    head.forEach(function (h) { el('th', '', tr, h).scope = 'col'; });
    var body = el('tbody', '', t);
    rows.forEach(function (r) {
      var row = el('tr', '', body);
      r.forEach(function (c, i) { var n = el(i ? 'td' : 'th', '', row, c); if (!i) n.scope = 'row'; });
    });
  }
  function whenSeen(fig, fn) { fig.addEventListener('seen', fn, { once: true }); }

  /* chips that swap between two views of one figure */
  function views(fig, fn) {
    choose($('.chips', fig), function (v) {
      $$('[data-view]', fig).forEach(function (n) { n.hidden = n.dataset.view !== v; });
      if (fn) fn(v);
    });
  }
  /* horizontal bars from a shared zero line: [name, value, label, colour] */
  function bars(host, rows, lo, hi, onPick) {
    if (window.innerWidth < 720) { hi += (hi - lo) * .22; if (lo) lo -= (hi - lo) * .08; } /* room for the labels on a phone */
    var x = function (v) { return (v - lo) / (hi - lo) * 100; }, zero = x(0);
    var made = rows.map(function (r, i) {
      var b = el(onPick ? 'button' : 'div', 'bar', host); if (onPick) b.type = 'button';
      el('span', '', b, r[0]);
      var t = el('span', 'track', b); el('span', 'zero', t).style.left = zero + '%';
      var f = el('i', '', t), v = el('b', '', t, r[2]), neg = r[1] < 0;
      f.style.background = r[3] || ''; f.style.left = zero + '%'; f.style.width = 0;
      v.style.left = zero + '%';
      if (onPick) { var go = function () { mark(i); }; b.addEventListener('click', go); b.addEventListener('pointerenter', go); b.addEventListener('focus', go); }
      return { b: b, on: function () {
        var w = Math.abs(x(r[1]) - zero);
        f.style.left = (neg ? zero - w : zero) + '%'; f.style.width = w + '%';
        v.style.left = neg ? 'calc(' + (zero - w) + '% - 8px)' : 'calc(' + (zero + w) + '% + 8px)'; v.style.translate = neg ? '-100% 0' : '';
      } };
    });
    function mark(i) { made.forEach(function (m, k) { m.b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); onPick(i); }
    if (onPick) mark(0);
    return function () { made.forEach(function (m) { m.on(); }); };
  }
  /* columns: one bar per group with a budget mark, or two bars side by side */
  function columns(host, groups, top, low, onPick) {
    host.textContent = ''; host.style.gridTemplateColumns = 'repeat(' + groups.length + ', minmax(0, 1fr))';
    var span = top - low, y = function (v) { return (top - v) / span * 100; }, twin = host.classList.contains('twin');
    var made = groups.map(function (g, i) {
      var b = el('button', '', host), area = el('span', 'area', b); b.type = 'button';
      b.setAttribute('aria-label', g.label);
      var parts = [['act', g.a], ['bud', g.b]].map(function (p) {
        var n = el('i', p[0], area), v = twin || groups.length < 5 ? el('b', p[0] + '-v', area, p[0] === 'act' ? g.at : twin ? g.bt : '') : null;
        n.style.top = y(0) + '%';
        return function () {
          if (p[0] === 'bud' && !twin) n.style.top = y(p[1]) + '%';
          else { n.style.top = y(Math.max(0, p[1])) + '%'; n.style.height = Math.abs(p[1]) / span * 100 + '%'; }
          if (v) v.style.top = y(Math.max(0, p[1], twin ? 0 : g.b)) + '%';
        };
      });
      el('span', 'mlabel', b, g.name);
      var go = function () { mark(i); };
      b.addEventListener('click', go); b.addEventListener('pointerenter', go); b.addEventListener('focus', go);
      return { b: b, on: function () { parts.forEach(function (f) { f(); }); } };
    });
    function mark(i) { made.forEach(function (m, k) { m.b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); onPick(i); }
    return { grow: function () { requestAnimationFrame(function () { requestAnimationFrame(function () { made.forEach(function (m) { m.on(); }); }); }); }, mark: mark };
  }

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September'];
  var CATS = ['Furniture', 'Office Supplies', 'Technology'];

  /* ======================= Superstore: is the year on track? ================= */
  (function () {
    var fig = $('#fig-track'), host = $('.columns', fig), out = $('.readout', fig), now = 'cat', ready = false;
    var sum = function (cats, months, col) { return cats.reduce(function (a, c) { return a + months.reduce(function (q, m) { return q + S.plan[c][m][col]; }, 0); }, 0); };
    var all = MON.map(function (_, i) { return i; });
    var sets = {
      cat: CATS.map(function (c) { return { name: c, long: c, a: sum([c], all, 2), b: sum([c], all, 3) }; }),
      month: MON.map(function (m, i) { return { name: m, long: MONTH[i], a: sum(CATS, [i], 2), b: sum(CATS, [i], 3) }; })
    };
    var extra = { April: ' One printer sold at 70% discount lost $3.4k.', March: ' One copier order gave 21% of Technology’s profit since January.' };
    function draw() {
      var g = sets[now], top = Math.max.apply(null, g.map(function (r) { return Math.max(r.a, r.b); })) * 1.16;
      g.forEach(function (r) { r.at = k(r.a); r.label = r.long + ': actual ' + k(r.a) + ', budget ' + k(r.b); });
      var chart = columns(host, g, top, 0, function (i) {
        var r = g[i], d = r.a - r.b;
        say(out, '<b>' + r.long + ': ' + k(r.a) + '</b> against a budget of ' + k(r.b) + ', so ' + k(Math.abs(d)) + (d < 0 ? ' below' : ' above') + '.' + (extra[r.long] || ''));
      });
      chart.mark(now === 'cat' ? 1 : 3);
      if (ready) chart.grow(); else whenSeen(fig, function () { ready = true; chart.grow(); });
      numbers(fig, [now === 'cat' ? 'Category' : 'Month', 'Actual', 'Budget', 'Difference'], g.map(function (r) { return [r.name, k(r.a), k(r.b), k(r.a - r.b, true)]; }));
    }
    choose($('.chips', fig), function (v) { now = v; ready = ready || !fig.classList.contains('polish') || fig.classList.contains('seen'); draw(); });
    draw();
  })();

  /* ======================= Superstore: why did profit move? ==================== */
  (function () {
    var fig = $('#fig-bridge'), box = $('.bridge', fig), out = $('.readout', fig), note = $('[data-axis]', fig), span, picked = 3, drawn = false;
    var names = ['Budget profit', 'Furniture sales', 'Furniture margin', 'Office Supplies sales', 'Office Supplies margin', 'Technology sales', 'Technology margin', 'Actual profit'];
    var rows = names.map(function (n, i) {
      var b = el('button', i === 0 ? 'total plan' : i === 7 ? 'total' : '', box);
      b.type = 'button'; el('span', '', b, n);
      var t = el('span', 'track', b), r = { b: b, i: el('i', '', t), v: el('b', '', t) };
      var go = function () { picked = i; read(); };
      b.addEventListener('click', go); b.addEventListener('pointerenter', go); b.addEventListener('focus', go);
      return r;
    });
    var tot = function (c, col) {
      return S.plan[c].reduce(function (a, m, i) { return a + ((span === 'ytd' ? i < 9 : i === 8) ? m[col] : 0); }, 0);
    };
    var steps;
    function read() {
      rows.forEach(function (r, i) { r.b.setAttribute('aria-pressed', i === picked ? 'true' : 'false'); });
      var when = span === 'ytd' ? 'From January to September' : 'In September';
      if (picked === 0) return say(out, '<b>' + k(steps[0]) + '</b> is the planned profit for this period. The budget is a simulated plan.');
      if (picked === 7) return say(out, '<b>' + k(steps[7]) + '</b> is the profit reported. All effects together add up to it exactly.');
      var c = CATS[Math.floor((picked - 1) / 2)], v = steps[picked];
      if (picked % 2) {
        var d = tot(c, 0) - tot(c, 1);
        say(out, '<b>' + k(v, true) + '</b> ' + when + ', ' + c + ' sold ' + k(Math.abs(d)) + (d < 0 ? ' less' : ' more') + ' than planned. At the budget margin, that is worth ' + k(v, true) + ' of profit.');
      } else {
        say(out, '<b>' + k(v, true) + '</b> ' + when + ', ' + c + ' earned ' + pct(tot(c, 2) / tot(c, 0)) + ' on its sales. The budget expected ' + pct(tot(c, 3) / tot(c, 1)) + '.');
      }
    }
    function draw() {
      steps = [CATS.reduce(function (a, c) { return a + tot(c, 3); }, 0)];
      CATS.forEach(function (c) { steps.push(tot(c, 4), tot(c, 5)); });
      steps.push(CATS.reduce(function (a, c) { return a + tot(c, 2); }, 0));
      var lo = span === 'ytd' ? 52000 : 9000, hi = span === 'ytd' ? 69000 : 13000, x = function (v) { return (v - lo) / (hi - lo) * 100; }, run = steps[0];
      rows.forEach(function (r, i) {
        var a, b;
        if (i === 0 || i === 7) { a = lo; b = steps[i]; }
        else { a = run; run += steps[i]; b = run; r.b.className = steps[i] < 0 ? 'down' : 'up'; }
        var l = x(Math.min(a, b)), w = Math.abs(x(b) - x(a)), end = l + w;
        r.i.style.left = l + '%'; r.i.style.width = (drawn ? w : 0) + '%';
        r.v.textContent = k(steps[i], i > 0 && i < 7);
        /* the label sits right of the bar, or left of it near the edge */
        r.v.style.left = end > 74 ? 'calc(' + l + '% - 8px)' : 'calc(' + end + '% + 8px)';
        r.v.style.translate = end > 74 && i !== 0 && i !== 7 ? '-100% 0' : '0 0';
        if ((i === 0 || i === 7) && end > 74) { r.v.style.left = 'calc(' + end + '% - 8px)'; r.v.style.translate = '-100% 0'; r.v.style.color = 'var(--panel)'; }
        else r.v.style.color = '';
      });
      note.textContent = 'The scale starts at ' + k(lo) + ', not at zero, so that small effects stay visible.';
      numbers(fig, ['Step', 'Profit effect'], names.map(function (n, i) { return [n, k(steps[i], i > 0 && i < 7)]; }));
      read();
    }
    span = choose($('.chips', fig), function (v) { span = v; draw(); });
    draw();
    whenSeen(fig, function () { drawn = true; draw(); });
  })();

  /* ======================= Superstore: where is profit lost? ================= */
  (function () {
    var fig = $('#fig-leak'), box = $('.pairs', fig), lo = -1.46, hi = .68, x = function (v) { return (v - lo) / (hi - lo) * 100; };
    var grow = bars($('.bars', fig), S.bands.map(function (b) { return [b[0], b[1], k(b[1]), b[1] < 0 ? 'var(--loss)' : '']; }), -34000, 82000);
    whenSeen(fig, grow);
    var rows = S.same.map(function (r) {
      var row = el('div', 'pair', box); el('span', '', row, r[0]);
      var t = el('span', 'track', row); el('span', 'zero', t).style.left = x(0) + '%';
      return { r: r, i: el('i', '', t), a: el('span', 'p', t), b: el('span', 'p after', t), va: el('b', '', t, pct(r[1], 0)), vb: el('b', '', t, pct(r[2], 0)) };
    });
    function draw(on) {
      rows.forEach(function (o) {
        var a = x(o.r[1]), b = on ? x(o.r[2]) : a;
        o.a.style.left = a + '%'; o.b.style.left = b + '%'; o.i.style.left = b + '%'; o.i.style.width = a - b + '%';
        o.va.style.left = 'calc(' + a + '% + 13px)'; o.vb.style.left = 'calc(' + b + '% - 13px)'; o.vb.style.translate = '-100% 0'; o.vb.style.opacity = on ? 1 : 0;
      });
    }
    draw(false);
    function table(v) {
      if (v === 'level') numbers(fig, ['Discount', 'Profit'], S.bands.map(function (b) { return [b[0], k(b[1])]; }));
      else numbers(fig, ['Product group', 'Margin up to 20%', 'Margin above 20%', 'Profit above 20%'], S.same.map(function (r) { return [r[0], pct(r[1], 0), pct(r[2], 0), k(r[4])]; }));
    }
    table('level');
    views(fig, function (v) { table(v); if (v === 'same') requestAnimationFrame(function () { requestAnimationFrame(function () { draw(true); }); }); });
  })();

  /* ======================= Superstore: where will the year end? ============== */
  (function () {
    var fig = $('#fig-outlook'), out = $('.readout', fig);
    var text = ['The simulated plan for 2017.', 'This assumes 10% less revenue and a margin 2 points lower in the last three months.', 'This is my latest estimate: nine months of actuals plus the forecast for the last three.', 'This assumes 5% more revenue and a margin 1 point higher in the last three months.'];
    whenSeen(fig, bars($('.bars', fig), S.outlook.map(function (o, i) { return [o[0], o[1], k(o[1]), i ? '' : 'var(--plan)']; }), 0, 138000, function (i) {
      say(out, '<b>' + S.outlook[i][0] + ': ' + k(S.outlook[i][1]) + '.</b> ' + text[i]);
    }));
    $$('.bar', fig)[2].click();
  })();

  /* ======================= Superstore: what did I propose? =================== */
  (function () {
    var fig = $('#fig-decide'), out = $('.readout', fig);
    var text = {
      all: '<b>About 31 approvals a month.</b> If half the units still sell at 20% discount, the effect is +$14.8k. The main risk: customers may leave or buy less, and quotes take longer in the busiest months.',
      furniture: '<b>About 11 approvals a month.</b> If half the units still sell at 20% discount, the effect is +$5.4k. But it leaves $14.4k of the $23.4k loss untouched.',
      none: '<b>No approvals.</b> The $11.8k loss continues. The loss since January is already 40% larger than last year.'
    };
    say(out, text[choose($('.options', fig), function (v) { say(out, text[v]); })]);
    var fills = $$('.option i', fig), w = fills.map(function (b) { return b.style.width; });
    fills.forEach(function (b) { b.style.width = 0; });
    whenSeen(fig, function () { fills.forEach(function (b, i) { b.style.width = w[i]; }); });
  })();

  /* ======================= Lines over three years (Inditex) ================== */
  function lines(host, years) {
    var plot = el('div', 'plot', host), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), items = [], raf;
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); plot.appendChild(svg);
    years.forEach(function (y, i) {
      var g = document.createElementNS(NS, 'line'); g.setAttribute('class', 'grid');
      [['x1', i * 50], ['x2', i * 50], ['y1', 0], ['y2', 100]].forEach(function (a) { g.setAttribute(a[0], a[1]); }); svg.appendChild(g);
      el('span', 'yr', plot, y).style.left = i * 50 + '%';
    });
    var ref = document.createElementNS(NS, 'line'); ref.setAttribute('class', 'grid'); ref.setAttribute('x1', 0); ref.setAttribute('x2', 100); svg.insertBefore(ref, svg.firstChild);
    function put(o) {
      o.line.setAttribute('points', o.y.map(function (v, i) { return i * 50 + ',' + v; }).join(' '));
      o.pts.forEach(function (p, i) { p.style.top = o.y[i] + '%'; o.vals[i].style.top = o.y[i] + '%'; });
    }
    /* set: [{ name, color, values, labels, end }], range [low, high] */
    return function (set, range, zero) {
      var y = function (v) { return 100 - (v - range[0]) / (range[1] - range[0]) * 100; };
      ref.style.display = zero === undefined ? 'none' : ''; if (zero !== undefined) { ref.setAttribute('y1', y(zero)); ref.setAttribute('y2', y(zero)); }
      set.forEach(function (s, n) {
        var o = items[n];
        if (!o) {
          o = items[n] = { line: document.createElementNS(NS, 'polyline'), pts: [], vals: [], y: s.values.map(function () { return y(zero === undefined ? range[0] : zero); }) };
          svg.appendChild(o.line);
          years.forEach(function (_, i) { var p = el('span', 'pt', plot); p.style.left = i * 50 + '%'; o.pts.push(p); var v = el('b', 'val', plot); v.style.left = i * 50 + '%'; o.vals.push(v); });
          o.end = el('span', 'end', plot);
        }
        o.line.style.setProperty('--c', s.color); o.pts.forEach(function (p) { p.style.setProperty('--c', s.color); });
        o.vals.forEach(function (v, i) { v.textContent = s.labels[i]; v.hidden = !(s.hot || s.showAll) || (i === 2 && !s.hot); });
        say(o.end, s.name + ' <small>' + s.end + '</small>');
        [o.line, o.end].concat(o.pts).forEach(function (e) { e.classList.toggle('dim', !!s.dim); });
        o.line.classList.toggle('hot', !!s.hot);
        o.from = o.y.slice(); o.to = s.values.map(y);
      });
      /* keep end labels apart when lines finish close together */
      var gap = 21 / Math.max(1, plot.clientHeight) * 100, order = items.slice().sort(function (a, b) { return a.to[2] - b.to[2]; });
      order.forEach(function (o, i) { o.at = i ? Math.max(o.to[2], order[i - 1].at + gap) : o.to[2]; o.end.style.top = o.at + '%'; });
      cancelAnimationFrame(raf);
      var begin = performance.now();
      (function step(now) {
        var t = site.calm ? 1 : Math.min(1, (now - begin) / 700), q = 1 - Math.pow(1 - t, 3);
        items.forEach(function (o) { o.y = o.to.map(function (v, i) { return o.from[i] + (v - o.from[i]) * q; }); put(o); });
        if (t < 1) raf = requestAnimationFrame(step);
      })(begin);
    };
  }

  /* ======================= Inditex: more profit, more cash? ================== */
  (function () {
    var fig = $('#fig-gap'), out = $('.readout', fig), names = { EBIT: 'Operating profit (EBIT)', 'Property, plant and equipment': 'Fixed assets' };
    var rows = Object.keys(X.items).map(function (n) { var v = X.items[n]; return [names[n] || n, v[2] / v[0] - 1, v]; }).sort(function (a, b) { return b[1] - a[1]; });
    whenSeen(fig, bars($('.bars', fig), rows.map(function (r) { return [r[0], r[1], (r[1] > 0 ? '+' : '') + pct(r[1], 0), r[1] < 0 ? 'var(--loss)' : r[0] === 'Dividends paid' ? 'var(--plan)' : '']; }), -.2, .5, function (i) {
      var v = rows[i][2]; say(out, '<b>' + rows[i][0] + ':</b> ' + eur(v[0]) + ' in FY2023, ' + eur(v[1]) + ' in FY2024 and ' + eur(v[2]) + ' in FY2025.');
    }));
    $$('.bar', fig)[rows.length - 1].click();
    numbers(fig, ['€ million'].concat(X.years, 'Change'), rows.map(function (r) { return [r[0]].concat(r[2].map(function (v) { return v.toLocaleString('en-US'); }), pct(r[1], 0)); }));
  })();

  /* ======================= Inditex: does the cash cover the dividend? ======== */
  (function () {
    var fig = $('#fig-cash'), out = $('.readout', fig), F = X.items['Free cash flow'], D = X.items['Dividends paid'], num = function (v) { return v.toLocaleString('en-US'); };
    var picked = 2, chart = columns($('.columns', fig), X.years.map(function (y, i) { return { name: y, a: F[i], b: D[i], at: num(F[i]), bt: num(D[i]), label: y + ': free cash flow ' + eur(F[i]) + ', dividends ' + eur(D[i]) }; }), 5900, 0, function (i) {
      picked = i; var d = F[i] - D[i];
      say(out, '<b>' + X.years[i] + ': covered ' + (F[i] / D[i]).toFixed(2) + ' times.</b> ' + (d < 0 ? 'The dividend was ' + eur(-d) + ' higher than free cash flow.' : eur(d) + ' was left after the dividend.'));
    });
    chart.mark(2); whenSeen(fig, chart.grow);
    var ocf = X.cash['Cash flows from operating activities'][2], capex = X.cash['Capital expenditure'][2], lease = ocf - capex - F[2], gap = D[2] - F[2], host = $('.stacks', fig);
    [['Where it came from', [['Operating cash flow', ocf, 'var(--ink)'], ['Existing cash', gap, 'var(--loss)']]], ['Where it went', [['Investment', capex, 'var(--soft)'], ['Leases and other', lease, 'var(--mid)'], ['Dividends', D[2], 'var(--plan)']]]].forEach(function (s) {
      el('p', 'stack-name', host, s[0]);
      var bar = el('div', 'stack', host), key = el('div', 'stack-key', host);
      s[1].forEach(function (p) {
        var n = el('i', '', bar); n.style.flexGrow = p[1]; n.style.background = p[2];
        var q = el('span', '', key); q.style.setProperty('--c', p[2]); el('b', '', q, num(p[1])); q.append(' ' + p[0]);
      });
    });
    views(fig, function (v) {
      if (v === 'years') return chart.mark(picked);
      say(out, '<b>€549m came from existing cash.</b> Investment, leases and other items and dividends together were higher than the operating cash flow.');
    });
    numbers(fig, ['€ million'].concat(X.years), [['Free cash flow'].concat(F.map(num)), ['Dividends paid'].concat(D.map(num)), ['Times covered'].concat(F.map(function (v, i) { return (v / D[i]).toFixed(2); }))]);
  })();

  /* ======================= Inditex: €100 of sales ============================ */
  (function () {
    var fig = $('#fig-hundred'), bar = $('.hundred', fig), key = $('.hundred-key', fig), y;
    var parts = [['Cost of sales', 'var(--ink)', 'Cost of sales', 'var(--panel)'], ['Operating expenses', 'var(--soft)', 'Operating expenses', 'var(--panel)'], ['Depreciation and other (derived)', 'var(--mid)', 'Depreciation and other', 'var(--dark-ink)'], ['EBIT', 'var(--plan)', 'Operating profit (EBIT)', 'var(--panel)']].map(function (p) {
      var o = { v: X.hundred[p[0]], b: el('div', '', bar) }, r = el('div', '', key), i = el('i', '', r);
      o.b.style.setProperty('--c', p[1]); o.b.style.setProperty('--t', p[3]); i.style.setProperty('--c', p[1]); el('span', '', r, p[2]); o.n = el('b', '', r); o.d = el('small', '', r); return o;
    });
    function draw() {
      parts.forEach(function (p) {
        p.b.style.flexGrow = p.v[y]; p.b.textContent = '€' + Math.round(p.v[y]); p.n.textContent = '€' + p.v[y].toFixed(2);
        var d = p.v[y] - p.v[0]; p.d.textContent = y ? (d > 0 ? '+' : '−') + Math.abs(d).toFixed(2) : '';
      });
    }
    y = +choose($('.chips', fig), function (v) { y = +v; draw(); });
    draw();
  })();

  /* ======================= Inditex: against its peers ======================== */
  (function () {
    var fig = $('#fig-peers'), out = $('.readout', fig), ready = false, now;
    var who = [['Inditex', 'var(--ink)'], ['H&M Group', 'var(--plan)'], ['Fast Retailing', 'var(--blue)']], times = function (v) { return v.toFixed(2) + 'x'; };
    var M = {
      'Operating margin': [pct, [0, .22], 'Inditex leads every year, but Fast Retailing cut the gap from 5.2 to 3.5 points.', 0],
      'Revenue growth': [pct, [-.05, .22], 'Growth is Inditex’s weaker area. It outgrew H&M every year but trailed Fast Retailing. Each company reports in its own currency.', 0],
      'Inventory turnover': [times, [2, 5.8], 'In FY2025, Inditex turned over its inventory about 1.6 times as fast as Fast Retailing and 1.8 times as fast as H&M. Accounting for inventory costs differs between companies.'],
      'Current ratio': [times, [.8, 3.3], 'Inditex’s ratio fell as it moved cash into stores and logistics. Fast Retailing keeps the largest buffer.']
    };
    var plot = lines($('.lines', fig), X.years);
    function draw() {
      var m = M[now];
      plot(who.map(function (w, i) {
        var v = X.peers[now][i];
        return { name: w[0].replace(' Group', '').replace('Retailing', window.innerWidth < 720 ? 'Ret.' : 'Retailing'), color: w[1], values: v.map(function (q) { return ready ? q : m[1][0]; }), labels: v.map(function (q) { return m[0](q); }), end: m[0](v[2]), hot: i === 0, showAll: true };
      }), m[1], m[3]);
      say(out, m[2]);
      numbers(fig, [now].concat(X.years), who.map(function (w, i) { return [w[0]].concat(X.peers[now][i].map(function (q) { return m[0](q); })); }));
    }
    now = choose($('.chips', fig), function (v) { now = v; draw(); });
    draw();
    whenSeen(fig, function () { ready = true; draw(); });
  })();
})();
