/* Projects menu and chart buttons. The pages also work without this file. */
(function () {
  /* ---- Financial Projects menu: close on Escape or a click elsewhere ------ */
  var menu = document.querySelector('.menu');
  if (menu) {
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target)) menu.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary').focus();
    });
  }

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
})();
