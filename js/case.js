/* case.js: the interactive charts of the two case studies on projects.html.
   All figures come from js/data/*.js, which are read from the workbooks in files/. */
(function () {
  'use strict';
  var S = window.SUPERSTORE, X = window.INDITEX, site = window.site, $ = site.$, $$ = site.$$, part = site.part;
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

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September'];
  var CATS = ['Furniture', 'Office Supplies', 'Technology'];

  /* ======================= Superstore: is the year on track? ================= */
  (function () {
    var fig = $('#fig-track'), plot = $('.months', fig), out = $('.readout', fig), metric, cat, month = 2, drawn = false;
    var sum = function (m, col) { return (cat === 'All' ? CATS : [cat]).reduce(function (a, c) { return a + S.plan[c][m][col]; }, 0); };
    var value = function (m, budget) {
      var rev = sum(m, budget ? 1 : 0), pro = sum(m, budget ? 3 : 2);
      return metric === 'profit' ? pro : metric === 'revenue' ? rev : pro / rev;
    };
    var show = function (v, plus) { return metric === 'margin' ? (plus && v > 0 ? '+' : '') + pct(v) : k(v, plus); };
    var cols = MON.map(function (m, i) {
      var b = el('button', '', plot), area = el('span', 'area', b);
      area.style.cssText = 'position:absolute;inset:0 0 32px';
      b.type = 'button';
      var c = { b: b, act: el('i', 'act', area), bud: el('i', 'bud', area) };
      el('span', 'mlabel', b, m);
      var pickIt = function () { month = i; read(); };
      b.addEventListener('click', pickIt); b.addEventListener('pointerenter', pickIt); b.addEventListener('focus', pickIt);
      return c;
    });
    var zeroBox = el('span', '', plot); zeroBox.style.cssText = 'position:absolute;inset:0 0 32px;pointer-events:none';
    var zero = el('i', 'zero', zeroBox);

    function why(m) {
      var t = '';
      if (m === 2 && cat !== 'Furniture' && cat !== 'Office Supplies') t = 'One copier order alone earned $6.7k.';
      if (m === 3 && cat !== 'Furniture' && cat !== 'Office Supplies') t = 'One printer order at 70% discount lost $3.4k.';
      if ((m === 0 || m === 7) && cat !== 'Furniture' && cat !== 'Technology') t = 'Office Supplies sold more than three times its budget.';
      return t;
    }
    function read() {
      var a = value(month), b = value(month, true), d = a - b;
      cols.forEach(function (c, i) { c.b.setAttribute('aria-pressed', i === month ? 'true' : 'false'); });
      var gap = metric === 'margin' ? Math.abs(d * 100).toFixed(1) + ' points' : k(Math.abs(d));
      say(out, '<b>' + MONTH[month] + ': ' + show(a) + '</b> against a budget of ' + show(b) + ', so ' + gap + (d >= 0 ? ' above' : ' below') + ' plan. ' + why(month));
    }
    function draw() {
      var act = MON.map(function (_, i) { return value(i); }), bud = MON.map(function (_, i) { return value(i, true); });
      var all = act.concat(bud, [0]), hi = Math.max.apply(null, all) * 1.06, lo = Math.min.apply(null, all) * 1.12, span = hi - lo;
      zero.style.top = hi / span * 100 + '%';
      cols.forEach(function (c, i) {
        var v = drawn ? act[i] : 0;
        c.act.className = 'act' + (v < 0 ? ' neg' : '');
        c.act.style.top = (hi - Math.max(v, 0)) / span * 100 + '%';
        c.act.style.height = Math.abs(v) / span * 100 + '%';
        c.bud.style.top = (hi - bud[i]) / span * 100 + '%';
        c.b.setAttribute('aria-label', MONTH[i] + ': actual ' + show(act[i]) + ', budget ' + show(bud[i]));
      });
      numbers(fig, ['Month 2017', 'Actual', 'Budget', 'Difference'], MON.map(function (m, i) {
        return [m, show(act[i]), show(bud[i]), metric === 'margin' ? ((act[i] - bud[i]) * 100).toFixed(1).replace('-', '−') + ' pts' : k(act[i] - bud[i], true)];
      }));
      read();
    }
    metric = choose($('[data-choose="metric"]', fig), function (v) { metric = v; draw(); });
    cat = choose($('[data-choose="cat"]', fig), function (v) { cat = v; draw(); });
    draw();
    whenSeen(fig, function () { drawn = true; draw(); });
  })();

  /* ======================= Superstore: what moved profit? ==================== */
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
    span = choose($('[data-choose]', fig), function (v) { span = v; draw(); });
    draw();
    whenSeen(fig, function () { drawn = true; draw(); });
  })();

  /* ======================= Superstore: where does profit leak? =============== */
  (function () {
    var box = $('#ss-leak'), host = $('.leak-field', box), slider = $('input', box), line = $('.leak-line', box), mark = $('.leak-line b', box);
    var label = $('output', box), verdict = $('.leak-verdict', box), dd = $$('.leak-stats dd', box);
    var L = S.byLevel, total = S.ytd.revenue;
    var field = window.makeField($('canvas', host), {
      box: function (name, W, H) { return { l: 4, r: W - 4, t: 10, b: H - 34 }; },
      onSize: function () { move(); }
    });
    var t = site.calm ? 1 : 0;
    var add = function (from, to, col) { return L.slice(from, to).reduce(function (a, l) { return a + l[col]; }, 0); };
    function paint() { field.draw({ a: 'date-x', b: 'level-x', t: t, axisA: 0, axisB: t, loss: t > .95 ? 1 : 0, dim: t > .95 ? 1 : 0, limit: +slider.value }); }
    function move() {
      var i = +slider.value, x = field.edge('level-x', i);
      line.style.left = x + 'px';
      line.classList.toggle('flip', x > host.clientWidth * .55);
      paint();
    }
    function read() {
      var i = +slider.value, at = Math.round(L[i][0] * 100) + '%', lines = add(i + 1, 12, 1), rev = add(i + 1, 12, 2), res = add(i + 1, 12, 3);
      label.textContent = i === 11 ? 'No discount needs approval' : 'Discounts above ' + at;
      slider.setAttribute('aria-valuetext', label.textContent);
      mark.textContent = i === 11 ? 'No rule' : 'Approval above ' + at;
      dd[0].textContent = Math.round(lines / 9);
      dd[1].textContent = pct(rev / total, 0);
      dd[2].textContent = k(res);
      if (i === 3) say(verdict, '<b>This is where I would draw the line.</b> Up to 20%, every discount level made money. Above it, every single level lost money.');
      else if (i < 3) say(verdict, '<b>Too strict.</b> Between ' + at + ' and 20% you would also slow down sales that earned ' + k(add(i + 1, 4, 3)) + '.');
      else say(verdict, '<b>Too loose.</b> Sales between 20% and ' + at + ' discount lost ' + k(Math.abs(add(4, i + 1, 3))) + ', and nobody would have to approve them.');
    }
    slider.addEventListener('input', function () { touched = true; read(); move(); });
    var touched = false;
    $('[data-answer]', box).addEventListener('click', function () { touched = true; slider.value = 3; read(); move(); });

    /* on first view the pieces sort themselves by discount, then the line slides to 20% */
    var watch = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      watch.disconnect();
      if (site.calm) { slider.value = 3; read(); move(); return; }
      var begin = performance.now();
      (function step(now) {
        t = Math.max(0, Math.min(1, (now - begin - 350) / 1900));
        if (t < 1) { paint(); requestAnimationFrame(step); return; }
        var i = 11;
        (function sweep() {
          if (touched) return paint();
          slider.value = i; read(); move();
          if (--i >= 3) setTimeout(sweep, 130);
        })();
      })(begin);
    }, { threshold: .35 });
    watch.observe(host);
    slider.value = 11; read();
    numbers($('.leak-table', box), ['Discount', 'Order lines', 'Revenue', 'Profit', 'Lines with a loss'], L.map(function (l) {
      return [Math.round(l[0] * 100) + '%', String(l[1]), k(l[2]), k(l[3]), String(l[4])];
    }));
  })();

  /* ======================= Superstore: same product, two discounts =========== */
  (function () {
    var fig = $('#fig-same'), box = $('.pairs', fig), lo = -1.46, hi = .68, x = function (v) { return (v - lo) / (hi - lo) * 100; }, rows = [];
    S.same.slice().sort(function (a, b) { return a[2] - b[2]; }).forEach(function (r) {
      var row = el('div', 'pair', box); el('span', '', row, r[0]);
      var t = el('span', 'track', row), z = el('span', 'zero', t); z.style.left = x(0) + '%';
      var o = { r: r, i: el('i', '', t), a: el('span', 'p', t), b: el('span', 'p after', t), va: el('b', '', t, pct(r[1], 0)), vb: el('b', '', t, pct(r[2], 0)) };
      rows.push(o);
    });
    function draw(on) {
      rows.forEach(function (o) {
        var a = x(o.r[1]), b = on ? x(o.r[2]) : a;
        o.a.style.left = a + '%'; o.b.style.left = b + '%';
        o.i.style.left = b + '%'; o.i.style.width = a - b + '%';
        o.va.style.left = 'calc(' + a + '% + 13px)'; o.vb.style.left = 'calc(' + b + '% - 13px)'; o.vb.style.translate = '-100% 0';
        o.vb.style.opacity = on ? 1 : 0;
      });
    }
    draw(false);
    numbers(fig, ['Product group', 'Margin up to 20%', 'Margin above 20%', 'Loss above 20%'], S.same.map(function (r) { return [r[0], pct(r[1]), pct(r[2]), k(r[4])]; }));
    whenSeen(fig, function () { draw(true); });
  })();

  /* ======================= Superstore: which states? ========================= */
  (function () {
    var fig = $('#fig-states'), box = $('.tiles', fig), out = $('.readout', fig);
    var map = ['..........ME', '.........VT NH', 'WA ID MT ND MN IL WI MI NY RI MA', 'OR NV WY SD IA IN OH PA NJ CT', 'CA UT CO NE MO KY WV VA MD DE', '. AZ NM KS AR TN NC SC DC', '. . . OK LA MS AL GA', '. . . TX . . . . FL'];
    var where = { ME: [1, 11], VT: [2, 10], NH: [2, 11] };
    map.slice(2).forEach(function (r, i) { r.split(' ').forEach(function (s, c) { if (s !== '.') where[s] = [i + 3, c + 1]; }); });
    var full = { AL: 'Alabama', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
    var tiles = [];
    Object.keys(where).sort(function (a, b) { return where[a][0] - where[b][0] || where[a][1] - where[b][1]; }).forEach(function (s) {
      var d = S.states[full[s]], n = el(d ? 'button' : 'span', '', box, s);
      n.style.gridRow = where[s][0]; n.style.gridColumn = where[s][1];
      if (!d) { n.title = full[s] + ': no sales in this period'; return; }
      n.type = 'button'; n.tabIndex = -1;
      var v = Math.sqrt(Math.max(0, d[2]) / 19805) * 100;
      n.className = (d[2] < 0 ? 'bad' : 'good' + (v > 44 ? ' strong' : '')) + (d[3] ? ' deep' : '');
      /* skip the mid tones, where neither dark nor light letters are easy to read */
      n.style.setProperty('--v', (v > 44 ? 66 + (v - 44) / 56 * 28 : 10 + v / 44 * 24) + '%');
      n.setAttribute('aria-label', full[s] + ': ' + (d[2] < 0 ? 'loss ' : 'profit ') + k(Math.abs(d[2])));
      var go = function () { pick(n); };
      n.addEventListener('click', go); n.addEventListener('pointerenter', go); n.addEventListener('focus', go);
      n.addEventListener('keydown', function (e) {
        var m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!m) return;
        e.preventDefault(); tiles[(tiles.indexOf(n) + m + tiles.length) % tiles.length].focus();
      });
      n.dataset.s = full[s]; tiles.push(n);
    });
    function pick(n) {
      tiles.forEach(function (t) { t.setAttribute('aria-pressed', t === n ? 'true' : 'false'); t.tabIndex = t === n ? 0 : -1; });
      var d = S.states[n.dataset.s], money = function (v) { return Math.abs(v) < 950 ? '$' + Math.round(Math.abs(v)) : k(Math.abs(v)); };
      say(out, '<b>' + n.dataset.s + ': ' + (d[2] < 0 ? 'loss of ' : 'profit of ') + money(d[2]) + '</b> on ' + money(d[1]) + ' of revenue. ' +
        (d[3] ? d[3] + ' of ' + d[0] + ' order lines went above 20% discount. Together they lost ' + money(d[4]) + '.' : 'None of its ' + d[0] + ' order lines went above 20% discount.'));
    }
    pick(tiles.filter(function (t) { return t.dataset.s === 'Texas'; })[0]);
    numbers(fig, ['State', 'Revenue', 'Profit', 'Lines above 20%'], Object.keys(S.states).sort(function (a, b) { return S.states[a][2] - S.states[b][2]; }).map(function (s) {
      var d = S.states[s]; return [s, '$' + Math.round(d[1]).toLocaleString('en-US'), minus('$' + Math.round(Math.abs(d[2])).toLocaleString('en-US'), d[2]), d[3] + ' of ' + d[0]];
    }));
  })();

  /* ======================= Superstore: the options =========================== */
  (function () {
    var fig = $('#fig-options'), out = $('.readout', fig);
    var text = {
      all: 'Office Supplies loses almost as much as Furniture on a fifth of the revenue, so a rule for one category would miss it. The main risk: customers may leave or buy less, and quotes take longer in the busiest months.',
      furniture: 'Easier to run, but it leaves $14.4k of the $23.4k loss untouched, because Office Supplies and Technology have the same problem.',
      none: 'Sales teams keep deciding on their own. The loss is already 40% larger than in the same months of last year.'
    };
    say(out, text[choose($('.options', fig), function (v) { say(out, text[v]); })]);
    var bars = $$('i', fig), w = bars.map(function (b) { return b.style.width; });
    bars.forEach(function (b) { b.style.width = 0; });
    whenSeen(fig, function () { bars.forEach(function (b, i) { b.style.width = w[i]; }); });
  })();

  /* ======================= Superstore: stress test =========================== */
  (function () {
    var fig = $('#fig-stress'), O = S.outlook, r = $('#stress-r'), m = $('#stress-m'), num = $('.stress-num', fig), word = $('.stress-word', fig), run = $('.run', fig), pin = $('.pin', fig);
    var lo = 74, hi = 118, x = function (v) { return Math.max(0, Math.min(100, (v / 1000 - lo) / (hi - lo) * 100)); };
    $('.mark', fig).style.left = x(O.budget) + '%';
    Object.keys(O.scenarios).forEach(function (n) { var s = el('span', 'sc', $('.scale', fig), n === 'Base Case' ? 'Base' : n); s.style.left = x(O.scenarios[n][2]) + '%'; });
    function sign(v, u) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + u; }
    function draw() {
      var dr = +r.value, dm = +m.value, v = O.ytdProfit + O.restRevenue * (1 + dr / 100) * (O.restMargin + dm / 100), d = v - O.budget;
      num.textContent = k(v);
      word.textContent = d >= 0 ? k(d) + ' above the budget' : k(-d) + ' below the budget';
      r.previousElementSibling.lastElementChild.textContent = dr ? sign(dr, '%') : 'as forecast';
      m.previousElementSibling.lastElementChild.textContent = dm ? sign(dm, ' points') : 'as forecast';
      run.style.left = Math.min(x(v), x(O.budget)) + '%'; run.style.width = Math.abs(x(v) - x(O.budget)) + '%';
      run.classList.toggle('miss', d < 0);
      $$('button', $('.chips', fig)).forEach(function (b) { var s = O.scenarios[b.dataset.key]; b.setAttribute('aria-pressed', s && s[0] * 100 === dr && s[1] === dm ? 'true' : 'false'); });
    }
    [r, m].forEach(function (i) { i.addEventListener('input', draw); });
    choose($('.chips', fig), function (n) { var s = O.scenarios[n]; r.value = Math.round(s[0] * 100); m.value = s[1]; draw(); });
    draw();
  })();

  /* ======================= Superstore: the export rules ====================== */
  (function () {
    var fig = $('#fig-gate'), a = $('#gate-checks'), b = $('#gate-review'), out = $('.gate-out', fig);
    function reset() { out.className = 'gate-out'; say(out, 'Set the two switches, then try to export the September report.'); }
    [a, b].forEach(function (i) { i.addEventListener('change', reset); });
    $('.btn', fig).addEventListener('click', function () {
      if (!a.checked) { out.className = 'gate-out stop'; say(out, '<b>Export stopped</b>The dashboard does not show complete, validated results. No file was created.'); }
      else if (!b.checked) { out.className = 'gate-out draft'; say(out, '<b>Draft only</b>The commentary needs analyst review first. The macro only offers a copy for internal use, and its file name ends in _DRAFT.'); }
      else { out.className = 'gate-out ok'; say(out, '<b>PDF report created</b>All checks passed and a person has read the commentary. The macro saves the file, but never sends or shares it.'); }
    });
    reset();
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

  /* ======================= Inditex: profit up, cash down ===================== */
  (function () {
    var fig = $('#fig-gap'), out = $('.readout', fig), hot = 'Free cash flow', ready = false;
    var small = window.innerWidth < 720;
    var set = [['Dividends paid', 'Dividends', 'var(--plan)', X.items['Dividends paid'], 'The dividend grew by €1.5bn in two years, much faster than profit.'],
      ['EBIT', small ? 'Op. profit' : 'Operating profit', 'var(--ink)', X.items.EBIT, 'Operating profit grew faster than sales, because costs grew more slowly than revenue.'],
      ['Net sales', small ? 'Sales' : 'Net sales', 'var(--soft)', X.items['Net sales'], 'Growth slowed from 7.5% in FY2024 to 3.2% in FY2025.'],
      ['OCF', small ? 'Op. cash' : 'Operating cash', 'var(--jade)', X.cash['Cash flows from operating activities'], 'It fell slightly in FY2025 although profit rose, because working capital absorbed the extra money.'],
      ['Free cash flow', 'Free cash', 'var(--loss)', X.items['Free cash flow'], 'It fell in both years, while capital expenditure rose from €1.9bn to €2.7bn.']];
    var plot = lines($('.lines', fig), X.years);
    function draw() {
      plot(set.map(function (s) {
        var c = s[3][2] / s[3][0] - 1;
        return { name: s[1], color: s[2], values: s[3].map(function (v) { return ready ? v / s[3][0] * 100 : 100; }), labels: s[3].map(function (v) { return '€' + (v / 1000).toFixed(1) + 'bn'; }), end: (c > 0 ? '+' : '') + pct(c, 0), hot: s[0] === hot, dim: s[0] !== hot };
      }), [84, 146], 100);
      var s = set.filter(function (q) { return q[0] === hot; })[0];
      say(out, '<b>' + $('[data-key="' + hot + '"]', fig).textContent + ': ' + eur(s[3][0]) + ', ' + eur(s[3][1]) + ', ' + eur(s[3][2]) + '.</b> ' + s[4]);
    }
    choose($('.chips', fig), function (v) { hot = v; draw(); });
    draw();
    numbers(fig, ['€ million'].concat(X.years), set.map(function (s) { return [s[1]].concat(s[3].map(function (v) { return v.toLocaleString('en-US'); })); }));
    whenSeen(fig, function () { ready = true; draw(); });
  })();

  /* ======================= Inditex: follow the cash ========================== */
  (function () {
    var box = $('#ix-cash'), stage = $('.stage', box), cv = $('canvas', stage), c = cv.getContext('2d'), labels = $('.cash-labels', stage), year = 2, front = 0, W = 0, H = 0;
    var UNIT = 50, F;
    var C = X.cash, I = X.items;
    function flow(y) {
      var ffo = C['Funds from operations'][y], wc = -C['Changes in working capital'][y], capex = C['Capital expenditure'][y], fcf = I['Free cash flow'][y], div = I['Dividends paid'][y];
      var lease = C['Cash flows from operating activities'][y] - capex - fcf;
      /* one thread is €50m; the largest remainders are rounded up so the threads add up */
      var n = Math.round(ffo / UNIT), raw = [wc, capex, lease, fcf].map(function (v) { return v / UNIT; }), out = raw.map(Math.floor), left = n - out.reduce(function (a, b) { return a + b; }, 0);
      raw.map(function (v, i) { return [v - out[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, Math.max(0, left)).forEach(function (r) { out[r[1]]++; });
      return { ffo: ffo, wc: wc, capex: capex, lease: lease, fcf: fcf, div: div, n: n, t: out, gap: div - fcf, dt: Math.round(div / UNIT) };
    }
    var tags = {};
    ['ffo', 'wc', 'capex', 'lease', 'fcf', 'div', 'gap'].forEach(function (n) { tags[n] = el('span', { ffo: '', wc: 'mid', capex: 'mid', lease: 'mid', fcf: 'mid', div: 'rt', gap: 'rt gap' }[n], labels); });
    var geo;
    function layout() {
      F = flow(year);
      var side = W < 720 ? 18 : Math.max(28, W * .05), top = H * (W < 720 ? .45 : .41), foot = H - (W < 720 ? 172 : 118), room = Math.max(70, (foot - top) * .6);
      var gap = Math.min(2.4, room / 205), xs = W < 720 ? [.2, .44, .68] : [.24, .42, .59];
      geo = { l: side, r: W - side, top: top, foot: foot, gap: gap, peel: xs.map(function (q) { return side + (W - 2 * side) * q; }), join: side + (W - 2 * side) * (W < 720 ? .8 : .79) };
      var tag = function (n, x, y, big, small) { tags[n].style.left = x + 'px'; tags[n].style.top = y + 'px'; say(tags[n], '<b>' + big + '</b>' + small); };
      var bn = function (v) { return '€' + (v / 1000).toFixed(1) + 'bn'; }, m = function (v) { return '€' + Math.abs(v).toLocaleString('en-US') + 'm'; };
      tag('ffo', side, top - (W < 720 ? 52 : 66), bn(F.ffo), 'from operations');
      tag('wc', geo.peel[0], foot + 6, m(F.wc), 'working capital');
      tag('capex', geo.peel[1], foot + 6, bn(F.capex), W < 720 ? 'investment' : 'stores and logistics');
      tag('lease', geo.peel[2], foot + 6, bn(F.lease), 'leases, other');
      tag('fcf', (geo.peel[2] + geo.join) / 2 + (W < 720 ? 0 : 10), top - (W < 720 ? 52 : 66), bn(F.fcf), W < 720 ? 'free cash' : 'free cash flow');
      tag('div', geo.r, top + Math.max(F.dt, F.t[3]) * gap + 12, bn(F.div), 'dividend');
      tag('gap', W < 720 ? geo.join - 6 : geo.r, top - (W < 720 ? 104 : 128), F.gap > 0 ? m(F.gap) : '', F.gap > 0 ? 'from existing cash' : '');
      if (F.gap <= 0) { say(tags.gap, '<b style="color:var(--ink)">' + m(F.gap) + '</b><span style="position:static;opacity:1;color:var(--ink)">left over</span>'); }
    }
    function thread(i, group, idx) {
      /* top threads travel furthest; bottom threads leave first */
      var y = geo.top + i * geo.gap, g = geo.gap;
      c.moveTo(geo.l, y);
      if (group < 3) {
        var x = geo.peel[group] + (idx - F.t[group] / 2) * g * -1, bend = 46 + (F.t[group] - idx) * g * .5;
        c.lineTo(x - bend, y); c.bezierCurveTo(x - bend * .35, y, x, y + bend * .35, x, y + bend); c.lineTo(x, geo.foot);
      } else c.lineTo(geo.r, y);
    }
    function draw() {
      if (!W) return;
      c.clearRect(0, 0, W, H);
      c.save(); c.beginPath(); c.rect(0, 0, geo.l + (geo.r - geo.l) * front, H); c.clip();
      var i = 0, order = [3, 2, 1, 0], tones = ['rgba(240,245,240,1)', 'rgba(203,216,208,.8)', 'rgba(226,235,228,.92)'];
      order.forEach(function (g) {
        for (var q = 0; q < F.t[g]; q++, i++) {
          c.beginPath(); c.strokeStyle = g === 3 && F.gap <= 0 && q >= F.dt ? 'rgba(69,191,169,.95)' : g === 3 ? tones[q % 3] : g === 1 ? 'rgba(224,174,69,.8)' : g ? 'rgba(168,190,180,.95)' : 'rgba(200,214,206,.8)';
          c.lineWidth = Math.max(.7, geo.gap * .5); thread(i, g, F.t[g] - 1 - q); c.stroke();
        }
      });
      if (F.gap > 0) for (var z = 0; z < F.dt - F.t[3]; z++) {
        /* the part of the dividend that free cash flow does not cover: down from the reserve */
        var y = geo.top + (F.t[3] + z) * geo.gap, x = geo.join - z * geo.gap * 1.6 + 26;
        c.beginPath(); c.strokeStyle = 'rgba(249,98,74,.98)'; c.lineWidth = Math.max(1, geo.gap * .8);
        c.moveTo(x, geo.top - (W < 720 ? 96 : 120)); c.lineTo(x, y - 26); c.quadraticCurveTo(x, y, x + 26, y); c.lineTo(geo.r, y); c.stroke();
      }
      c.restore();
      var at = function (x) { return (x - geo.l) / (geo.r - geo.l); };
      tags.ffo.classList.toggle('on', front > .02);
      ['wc', 'capex', 'lease'].forEach(function (n, j) { tags[n].classList.toggle('on', front > at(geo.peel[j]) + .02); });
      tags.fcf.classList.toggle('on', front > at((geo.peel[2] + geo.join) / 2));
      tags.div.classList.toggle('on', front > .96); tags.gap.classList.toggle('on', front > .98);
    }
    function size() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width) return;
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout(); draw();
    }
    new ResizeObserver(size).observe(cv);
    var play = 1, last = 0;
    site.scene(box, function (p) {
      last = p;
      var stops = [[0, .04], [.13, .16], [.2, .16], [.33, .33], [.42, .33], [.58, .68], [.66, .68], [.84, 1], [1, 1]], f = 1;
      for (var i = 1; i < stops.length; i++) if (p <= stops[i][0]) { f = stops[i - 1][1] + (stops[i][1] - stops[i - 1][1]) * part(p, stops[i - 1][0], stops[i][0]); break; }
      front = f * play; if (W) draw();
      var years = $('.chips', stage); years.style.visibility = p > .82 ? 'visible' : 'hidden';
    });
    choose($('.chips', stage), function (v) {
      year = +v; layout();
      var begin = performance.now();
      (function step(now) { play = site.calm ? 1 : Math.min(1, .12 + (now - begin) / 900); front = play; draw(); if (play < 1) requestAnimationFrame(step); })(begin);
      $('[data-year-head]', stage).textContent = 'The dividend was €' + (F.div / 1000).toFixed(1) + 'bn.';
      say($('[data-year-text]', stage), [
        'In FY2023, free cash flow covered the dividend 1.35 times. €1.3bn was left over.',
        'In FY2024, free cash flow and dividend were almost equal: covered 1.00 times.',
        'In FY2025, free cash flow covered the dividend only 0.90 times. €549m came out of existing cash.'][year]);
    });
    numbers($('.cash-table'), ['€ million'].concat(X.years), [
      ['Funds from operations'].concat(C['Funds from operations'].map(String)), ['Change in working capital'].concat(C['Changes in working capital'].map(function (v) { return String(v).replace('-', '−'); })),
      ['Operating cash flow'].concat(C['Cash flows from operating activities'].map(String)), ['Capital expenditure'].concat(C['Capital expenditure'].map(String)),
      ['Leases and other (derived)'].concat([0, 1, 2].map(function (y) { return String(flow(y).lease); })), ['Free cash flow'].concat(I['Free cash flow'].map(String)), ['Dividends paid'].concat(I['Dividends paid'].map(String))]);
  })();

  /* ======================= Inditex: €100 of sales ============================ */
  (function () {
    var fig = $('#fig-hundred'), bar = $('.hundred', fig), key = $('.hundred-key', fig), y;
    var parts = [['Cost of sales', 'var(--soft)', 'Cost of sales'], ['Operating expenses', 'var(--jade)', 'Operating expenses'], ['Depreciation and other (derived)', 'var(--line)', 'Depreciation and other'], ['EBIT', 'var(--plan)', 'Operating profit']].map(function (p) {
      var o = { v: X.hundred[p[0]], b: el('div', '', bar) }, r = el('div', '', key), i = el('i', '', r);
      o.b.style.setProperty('--c', p[1]); i.style.setProperty('--c', p[1]); el('span', '', r, p[2]); o.n = el('b', '', r); o.d = el('small', '', r); return o;
    });
    function draw() {
      parts.forEach(function (p) {
        p.b.style.width = p.v[y] + '%'; p.n.textContent = '€' + p.v[y].toFixed(2);
        var d = p.v[y] - p.v[0]; p.d.textContent = y ? (d > 0 ? '+' : '−') + Math.abs(d).toFixed(2) : '';
      });
    }
    y = +choose($('.chips', fig), function (v) { y = +v; draw(); });
    draw();
  })();

  /* ======================= Inditex: against its peers ======================== */
  (function () {
    var fig = $('#fig-peers'), out = $('.readout', fig), box = $('.ranks', fig), ready = false, now = 'Operating margin';
    var who = [['Inditex', 'var(--ink)'], ['H&M Group', 'var(--plan)'], ['Fast Retailing', 'var(--jade)']];
    var times = function (v) { return v.toFixed(2) + 'x'; };
    var M = {
      'Revenue growth': [pct, [-.05, .22], 'Growth is Inditex’s weaker area. It outgrew H&M every year but trailed Fast Retailing. Each company reports in its own currency.', 0],
      'Gross profit margin': [pct, [.49, .6], 'Inditex keeps the most after the cost of its goods, but the lead over both peers is under 5 points here.'],
      'Operating margin': [pct, [0, .22], 'Inditex leads every year, but Fast Retailing cut the gap from 5.2 to 3.5 points.', 0],
      'Net profit margin': [pct, [0, .18], 'The order is the same after interest and tax: Inditex, then Fast Retailing, then H&M.', 0],
      'Inventory turnover': [times, [2, 5.8], 'In FY2025, Inditex turned over its inventory about 1.6 times as fast as Fast Retailing and 1.8 times as fast as H&M. Accounting for inventory costs differs between companies.'],
      'Current ratio': [times, [.8, 3.3], 'Inditex’s ratio fell as it moved cash into stores and logistics. Fast Retailing keeps the largest buffer.']
    };
    Object.keys(M).forEach(function (n) {
      var b = el('button', '', box); b.type = 'button'; b.dataset.key = n; b.setAttribute('aria-pressed', n === now ? 'true' : 'false'); el('b', '', b, n.replace(' profit margin', ' margin'));
      who.map(function (w, i) { return [X.peers[n][i][2], w]; }).sort(function (a, c) { return c[0] - a[0]; }).forEach(function (r) { el('i', '', b, r[1][0].replace(' Group', '').replace('Fast Retailing', 'Fast Ret.')).style.setProperty('--c', r[1][1]); });
    });
    var plot = lines($('.lines', fig), X.years);
    function draw() {
      var m = M[now];
      plot(who.map(function (w, i) {
        var v = X.peers[now][i];
        return { name: w[0].replace(' Group', '').replace('Retailing', window.innerWidth < 720 ? 'Ret.' : 'Retailing'), color: w[1], values: v.map(function (q) { return ready ? q : m[1][0]; }), labels: v.map(function (q) { return m[0](q); }), end: m[0](v[2]), hot: i === 0, showAll: true };
      }), m[1], m[3]);
      $('[data-measure]', fig).textContent = now;
      say(out, m[2]);
      numbers(fig, [now].concat(X.years), who.map(function (w, i) { return [w[0]].concat(X.peers[now][i].map(function (q) { return m[0](q); })); }));
    }
    choose(box, function (v) { now = v; draw(); });
    draw();
    whenSeen(fig, function () { ready = true; draw(); });
  })();
})();
