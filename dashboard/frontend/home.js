/* 首页交互：打字机 + App 式视图切换 */
(function () {
  'use strict';

  /* ---------- 打字机：输入 → 停顿 → 删除 → 停 → 循环 ---------- */
  var TEXT = '欢迎来到.myal的个人页面';
  var el = document.getElementById('tw');
  var TYPE = 140, HOLD = 1800, ERASE = 70, GAP = 520;

  if (el) {
    var i = 0, dir = 1;
    (function tick() {
      el.textContent = TEXT.slice(0, i);
      var wait;
      if (dir === 1) {
        if (i < TEXT.length) { i++; wait = TYPE; }
        else { dir = -1; wait = HOLD; }
      } else {
        if (i > 0) { i--; wait = ERASE; }
        else { dir = 1; wait = GAP; }
      }
      setTimeout(tick, wait);
    })();
  }

  /* ---------- 视图切换：方向感知的滑动 ---------- */
  var ORDER = ['home', 'blog', 'projects'];
  var views = {};
  Array.prototype.forEach.call(document.querySelectorAll('.view'), function (v) {
    views[v.getAttribute('data-view')] = v;
  });

  var tabs = document.querySelectorAll('.tab[data-go]');
  var cur = 'home';

  function syncTabs() {
    Array.prototype.forEach.call(tabs, function (t) {
      t.classList.toggle('is-on', t.getAttribute('data-go') === cur);
    });
  }

  function go(next) {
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
  }

  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener('click', function (e) {
      e.preventDefault();
      go(t.getAttribute('data-go'));
    });
  });

  /* 键盘左右键切换 */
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
