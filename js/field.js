/* field.js: draws the 2,093 Superstore order lines as pieces of eggshell on lacquer.
   Every piece is one order line of the public Sample Superstore data. Height = profit or loss (log scale), size = revenue.
   Used by the opening of the home page and by the discount chapter of the case study. */
(function () {
  'use strict';
  var EGG = ['235,241,236', '214,226,218', '247,242,228', '192,208,198'];
  var LOSS = '249,98,74', GOLD = '224,174,69';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
  var MONTH_DAY = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273];

  function random(seed) { /* same shapes on every visit */
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var height = function (p) { return Math.sign(p) * Math.log10(1 + Math.abs(p) / 3); };
  var TOP = height(6720) + .12, LOW = height(-3400) - .12;

  window.makeField = function (canvas, opts) {
    var data = window.SUPERSTORE;
    var ctx = canvas.getContext('2d');
    var rand = random(86);
    var pieces = data.lines.split(';').map(function (row, i) {
      var v = row.split(',').map(Number);
      var k = rand() < .55 ? 4 : 5, turn = rand() * 6.283, pts = [];
      for (var j = 0; j < k; j++) {
        var a = turn + (j + (rand() - .5) * .55) / k * 6.283, r = .72 + rand() * .46;
        pts.push(Math.cos(a) * r, Math.sin(a) * r);
      }
      return { day: v[0], level: v[1], sales: v[2], profit: v[3], sub: v[4], pts: pts, tone: Math.floor(rand() * 4),
               a: .5 + rand() * .45, j: (i * .61803) % 1, j2: rand(), x: 0, y: 0, r: 0 };
    });
    /* large pieces first, so small ones stay visible on top */
    pieces.sort(function (a, b) { return b.sales - a.sales; });

    /* columns by discount level: wider where there are more order lines */
    var weights = data.byLevel.map(function (l) { return Math.max(.36, Math.sqrt(l[1] / 1016)); });
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    var columns = [], at = 0;
    weights.forEach(function (w) { columns.push([at / sum, (at + w) / sum]); at += w; });

    var W = 0, H = 0, state = { a: 'date', b: 'date', t: 0 }, spots = {}, boxes = {};

    function place(name) {
      var box = opts.box(name, W, H), kind = name.split('-')[0];
      boxes[name] = box;
      spots[name] = pieces.map(function (p) {
        var x;
        if (kind === 'date') x = (p.day + p.j) / 273;
        else {
          var c = columns[p.level], pad = (c[1] - c[0]) * .1;
          x = c[0] + pad + (c[1] - c[0] - 2 * pad) * p.j;
        }
        return [box.l + x * (box.r - box.l), box.t + (TOP - height(p.profit)) / (TOP - LOW) * (box.b - box.t)];
      });
    }
    function size() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width) return;
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spots = {};
      var k = clamp(Math.sqrt(W * H) / 900, .62, 1.15);
      pieces.forEach(function (p) { p.r = (1.5 + Math.sqrt(p.sales) * .145) * k; });
      draw(state);
      if (opts.onSize) opts.onSize();
    }

    function axis(name, alpha) {
      if (alpha <= .02) return;
      var b = boxes[name], kind = name.split('-')[0];
      var y0 = b.t + TOP / (TOP - LOW) * (b.b - b.t);
      ctx.font = '400 ' + (W < 600 ? 12 : 14) + 'px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = 'rgba(235,241,236,' + .78 * alpha + ')';
      ctx.strokeStyle = 'rgba(235,241,236,' + .5 * alpha + ')';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b.l, y0); ctx.lineTo(b.r, y0); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      if (kind === 'date') MONTHS.forEach(function (m, i) {
        ctx.fillText(m, b.l + (MONTH_DAY[i] + MONTH_DAY[i + 1]) / 2 / 273 * (b.r - b.l), b.b + 8);
      });
      else data.levels.forEach(function (l, i) {
        var c = columns[i], w = (c[1] - c[0]) * (b.r - b.l);
        if (w < 34 && [0, 3, 4, 6, 8, 11].indexOf(i) < 0) return;
        if (w < 19 && i === 6) return;
        ctx.fillText(Math.round(l * 100) + '%', b.l + (c[0] + c[1]) / 2 * (b.r - b.l), b.b + 8);
      });
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      [[1000, '+$1,000'], [-1000, '−$1,000']].forEach(function (g) {
        var y = b.t + (TOP - height(g[0])) / (TOP - LOW) * (b.b - b.t);
        ctx.strokeStyle = 'rgba(235,241,236,' + .16 * alpha + ')';
        ctx.beginPath(); ctx.moveTo(b.l, y); ctx.lineTo(b.r, y); ctx.stroke();
        var tw = ctx.measureText(g[1]).width;
        if (kind === 'level' && g[0] > 0) { ctx.textAlign = 'right'; ctx.fillText(g[1], b.r, y - 10); }
        else { ctx.textAlign = 'left'; ctx.fillText(g[1], b.l, y - 10); }
      });
    }

    /* s: { a, b, t, loss, dim, limit, axisA, axisB } */
    function draw(s) {
      state = s;
      if (!W) return;
      if (!spots[s.a]) place(s.a);
      if (!spots[s.b]) place(s.b);
      var A = spots[s.a], B = spots[s.b], loss = s.loss || 0, dim = s.dim || 0;
      ctx.clearRect(0, 0, W, H);
      axis(s.a, s.axisA === undefined ? clamp(1 - s.t * 3, 0, 1) : s.axisA);
      if (s.a !== s.b) axis(s.b, s.axisB === undefined ? clamp(s.t * 3 - 2, 0, 1) : s.axisB);
      for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i], a = A[i], b = B[i];
        var t = s.t <= 0 ? 0 : s.t >= 1 ? 1 : ease(clamp(s.t * 1.55 - p.j2 * .55, 0, 1));
        p.x = a[0] + (b[0] - a[0]) * t;
        p.y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * (p.j - .3) * 46;
        var above = s.limit !== undefined ? p.level > s.limit : p.level > 3;
        var color = EGG[p.tone], alpha = p.a;
        if (above && loss > 0) {
          if (p.profit < 0) { color = loss > .5 ? LOSS : color; alpha = p.a + (.95 - p.a) * loss; }
          else if (s.limit !== undefined) { color = GOLD; alpha = .9; }
        } else if (dim) alpha = p.a * (1 - dim * .62);
        ctx.fillStyle = 'rgba(' + color + ',' + alpha + ')';
        ctx.beginPath();
        for (var j = 0; j < p.pts.length; j += 2) {
          var px = p.x + p.pts[j] * p.r, py = p.y + p.pts[j + 1] * p.r;
          if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.fill();
      }
    }

    /* point at a piece to read it */
    var tip = document.querySelector('.tip');
    if (tip && window.matchMedia('(hover: hover)').matches) {
      canvas.parentNode.addEventListener('pointermove', function (e) {
        var r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = null, near = 196;
        if (e.target.closest('a, button, input, .beat.on > *')) { tip.classList.remove('on'); return; }
        for (var i = pieces.length - 1; i >= 0; i--) {
          var d = Math.pow(pieces[i].x - mx, 2) + Math.pow(pieces[i].y - my, 2);
          if (d < near) { near = d; best = pieces[i]; }
        }
        tip.classList.toggle('on', !!best);
        if (!best) return;
        var day = new Date(2017, 0, 1 + best.day);
        var money = function (v) { return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0 }); };
        tip.innerHTML = '';
        var b = document.createElement('b');
        b.textContent = data.subs[best.sub] + (data.levels[best.level] ? ', ' + Math.round(data.levels[best.level] * 100) + '% discount' : ', no discount');
        tip.append(b, 'Revenue ' + money(best.sales) + ', ' + (best.profit < 0 ? 'loss ' : 'profit ') + money(Math.abs(best.profit)),
          document.createElement('br'), day.getDate() + ' ' + MONTHS[day.getMonth()] + ' 2017');
        tip.style.transform = 'translate(' + Math.min(e.clientX + 16, window.innerWidth - 260) + 'px,' + Math.max(8, e.clientY - 84) + 'px)';
      });
      canvas.parentNode.addEventListener('pointerleave', function () { tip.classList.remove('on'); });
    }

    new ResizeObserver(size).observe(canvas);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(state); });
    return {
      draw: draw,
      redo: function () { spots = {}; draw(state); },
      edge: function (name, i) { if (!spots[name]) place(name); var b = boxes[name]; return b.l + columns[i][1] * (b.r - b.l); }
    };
  };
})();
