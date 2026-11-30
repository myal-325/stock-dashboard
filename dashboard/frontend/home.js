/* 首页交互：逐字打字机 + App 式视图切换 + hash 路由 */
(function () {
  'use strict';

  /* ================= 打字机：逐字淡入，慢一点、顺一点 ================= */
  var TEXT = '欢迎来到.myal的个人页面';
  var box = document.getElementById('tw');
  var TYPE = 200, TYPE_JITTER = 45, HOLD = 2400, ERASE = 95, GAP = 760;

  if (box) {
    var i = 0, dir = 1;

    function put(n) {
      box.textContent = '';
      var frag = document.createDocumentFragment();
      for (var k = 0; k < n; k++) {
        var s = document.createElement('span');
        s.textContent = TEXT.charAt(k);
        frag.appendChild(s);
      }
      box.appendChild(frag);
    }

    (function tick() {
      var wait;
      if (dir === 1) {
        if (i < TEXT.length) {
          put(++i);                                   /* 新字符自带 chIn 淡入 */
          wait = TYPE + Math.random() * TYPE_JITTER;
        } else {
          dir = -1; wait = HOLD;
        }
      } else {
        if (i > 0) { put(--i); wait = ERASE; }
        else { dir = 1; wait = GAP; }
      }
      setTimeout(tick, wait);
    })();
  }

  /* ================= 视图切换 ================= */
  var ORDER = ['home', 'blog', 'projects', 'settings'];
  var views = {};
  Array.prototype.forEach.call(document.querySelectorAll('.view'), function (v) {
    views[v.getAttribute('data-view')] = v;
  });

  var tabs = document.querySelectorAll('.iconbtn[data-go]');
  var cur = 'home';

  function syncTabs() {
    Array.prototype.forEach.call(tabs, function (t) {
      var on = t.getAttribute('data-go') === cur;
      t.classList.toggle('is-on', on);
      if (on) { t.setAttribute('aria-current', 'page'); }
      else { t.removeAttribute('aria-current'); }
    });
  }

  function go(next, silent) {
    if (!views[next] || next === cur) return;
    var from = views[cur], to = views[next];
    var forward = ORDER.indexOf(next) > ORDER.indexOf(cur);

    from.classList.remove('is-active');
    if (forward) { from.classList.add('is-left'); }
    else { from.classList.remove('is-left'); }

    to.classList.remove('is-left');
    to.classList.add('is-active');

    cur = next;
    syncTabs();

    if (!silent) {
      var h = next === 'home' ? '' : '#' + next;
      if (location.hash !== h) {
        history.replaceState(null, '', location.pathname + h);
      }
    }
  }

  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener('click', function () {
      go(t.getAttribute('data-go'));
    });
  });

  /* 初始 hash */
  (function init() {
    var h = (location.hash || '').replace('#', '');
    if (h && views[h]) {
      views.home.classList.remove('is-active');
      views[h].classList.add('is-active');
      cur = h;
    }
    syncTabs();
  })();

  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace('#', '') || 'home';
    go(h, true);
  });

  /* 键盘左右键 */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var idx = ORDER.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1);
    if (idx >= 0 && idx < ORDER.length) go(ORDER[idx]);
  });

  /* 触屏左右滑 */
  var x0 = null, y0 = null;
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    var idx = ORDER.indexOf(cur) + (dx < 0 ? 1 : -1);
    if (idx >= 0 && idx < ORDER.length) go(ORDER[idx]);
  }, { passive: true });
})();
