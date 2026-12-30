/* theme.js: light or dark. Loaded in <head> so the right colours paint first. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var saved = null;
  try { saved = localStorage.getItem('sf-theme'); } catch (e) {}
  root.dataset.theme = saved || 'light';

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;
    function paint() {
      btn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light colours' : 'Switch to dark colours');
    }
    paint();
    btn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('sf-theme', root.dataset.theme); } catch (e) {}
      paint();
    });
  });
})();
