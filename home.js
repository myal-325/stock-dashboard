/* 首页交互：逐字打字机（无上浮）+ 视图切换 + 每次换页模糊脉冲 + hash 路由 */
(function () {
  'use strict';

  /* ================= 打字机：逐字出现，不做上浮淡入 ================= */
  var TEXT = '欢迎来到.myal的个人页面 ☕';
  var box = document.getElementById('tw');
  var TYPE = 190, TYPE_JITTER = 40, HOLD = 2200, ERASE = 90, GAP = 700;

  if (box) {
    var i = 0, dir = 1;
    (function tick() {
      var wait;
      if (dir === 1) {
        if (i < TEXT.length) {
          i++; box.textContent = TEXT.slice(0, i);
          wait = TYPE + Math.random() * TYPE_JITTER;
        }
        else { dir = -1; wait = HOLD; }
      } else {
        if (i > 0) {
          i--; box.textContent = TEXT.slice(0, i);
          wait = ERASE;
        }
        else { dir = 1; wait = GAP; }
      }
      setTimeout(tick, wait);
    })();
  }

  /* ================= 模糊脉冲 ================= */

  /* ================= 视图切换 ================= */
  /* 可横向切换的六个页面（头像页只能点头像进，不参与滑动） */
  var ORDER = ['home', 'article', 'projects', 'gallery', 'player', 'settings'];
  /* 视觉顺序（含头像页），只用来决定滑入滑出方向 */
  var VIS = ['home', 'about', 'article', 'projects', 'gallery', 'player', 'settings'];
  var views = {};
  Array.prototype.forEach.call(document.querySelectorAll('.view'), function (v) {
    views[v.getAttribute('data-view')] = v;
  });

  var tabs = document.querySelectorAll('[data-go]');
  var cur = 'home';

  /* 卡片数量决定手机端列数：>2 张走双列 */
  var cardsBox = document.querySelector('.cards');
  if (cardsBox && cardsBox.children.length > 2) { cardsBox.classList.add('many'); }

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
    var forward = VIS.indexOf(next) > VIS.indexOf(cur);


    from.classList.remove('is-active');
    if (forward) { from.classList.add('is-left'); }
    else { from.classList.remove('is-left'); }

    to.classList.remove('is-left');
    to.classList.add('is-active');

    cur = next;
    syncTabs();

    if (!silent) {
      var h = next === 'home' ? '' : '#' + next;
      if (location.hash !== h) { history.replaceState(null, '', location.pathname + h); }
    }
  }

  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener('click', function () { go(t.getAttribute('data-go')); });
  });

  (function init() {
    var h = (location.hash || '').replace('#', '');
    if (h && views[h] && h !== 'home') {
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

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (cur === 'about') { go(e.key === 'ArrowRight' ? 'article' : 'home'); return; }
    var idx = ORDER.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1);
    if (idx >= 0 && idx < ORDER.length) go(ORDER[idx]);
  });

  var x0 = null, y0 = null;
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    /* 头像只接受点击，从它起点的手势不参与横滑；底栏与卡片同理 */
    var t = e.target;
    if (t.closest && (t.closest('.who') || t.closest('.nav') || t.closest('.card'))) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (cur === 'about') { go(dx < 0 ? 'article' : 'home'); return; }
    var idx = ORDER.indexOf(cur) + (dx < 0 ? 1 : -1);
    if (idx >= 0 && idx < ORDER.length) go(ORDER[idx]);
  }, { passive: true });
})();


/* ===== 播放器：数据 / 两种风格 / 沉浸模式 ===== */
(function () {
  var pl = document.getElementById('pl');
  if (!pl) return;
  var audio = new Audio();
  var tracks = [], i = 0, ready = false;
  var el = {
    vinyl: document.getElementById('plVinyl'),
    cover: document.getElementById('plCover'),
    cardCv: document.getElementById('plCardCv'),
    title: document.getElementById('plTitle'),
    artist: document.getElementById('plArtist'),
    cardTitle: document.getElementById('plCardTitle'),
    cardArtist: document.getElementById('plCardArtist'),
    fill: document.getElementById('plFill'),
    bar: document.getElementById('plBar'),
    cur: document.getElementById('plCur'),
    dur: document.getElementById('plDur'),
    play: document.getElementById('plPlay'),
    prev: document.getElementById('plPrev'),
    next: document.getElementById('plNext'),
    list: document.getElementById('plList'),
    style: document.getElementById('plStyle'),
    imm: document.getElementById('plImm')
  };
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1"/><rect x="13.4" y="5" width="3.6" height="14" rx="1"/></svg>';
  var DEF_COVER = '/assets/home/bg.jpg';

  var hint = document.createElement('div');
  hint.className = 'pl-exit';
  hint.textContent = '按 Esc 或 I 退出沉浸';
  document.body.appendChild(hint);

  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), sec = Math.floor(t % 60);
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  function setCover(src) {
    src = src || DEF_COVER;
    el.cover.style.backgroundImage = 'url("' + src + '")';
    el.cardCv.style.backgroundImage = 'url("' + src + '")';
    var ab = document.querySelector('.pl');
    if (ab) ab.style.setProperty('--pl-cover', 'url("' + src + '")');
  }

  function renderList() {
    el.list.innerHTML = '';
    if (!tracks.length) return;
    tracks.forEach(function (t, idx) {
      var li = document.createElement('li');
      li.className = idx === i ? 'is-on' : '';
      li.innerHTML = '<span class="n">' + (idx + 1) + '</span><span class="t"></span><span class="d">' + (t.artist || '') + '</span>';
      li.querySelector('.t').textContent = t.title || ('曲目 ' + (idx + 1));
      li.addEventListener('click', function () { load(idx, true); });
      el.list.appendChild(li);
    });
  }

  function paint() {
    var t = tracks[i];
    el.title.textContent = t ? (t.title || '未命名') : '暂无音乐';
    el.artist.textContent = t ? (t.artist || '') : '把你的歌放进 music.json';
    el.cardTitle.textContent = el.title.textContent;
    el.cardArtist.textContent = el.artist.textContent || '—';
    setCover(t && (t.cover || t.coverUrl));
    renderList();
  }

  function load(idx, autoplay) {
    if (!tracks.length) return;
    i = (idx + tracks.length) % tracks.length;
    var t = tracks[i];
    audio.src = t.src;
    paint();
    if (autoplay) audio.play().catch(function () {});
  }

  function toggle() {
    if (!tracks.length) return;
    if (audio.paused) audio.play().catch(function () {}); else audio.pause();
  }

  el.play.addEventListener('click', toggle);
  el.prev.addEventListener('click', function () { load(i - 1, true); });
  el.next.addEventListener('click', function () { load(i + 1, true); });
  audio.addEventListener('play', function () { el.play.innerHTML = ICON_PAUSE; pl.classList.add('is-playing'); });
  audio.addEventListener('pause', function () { el.play.innerHTML = ICON_PLAY; pl.classList.remove('is-playing'); });
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) return;
    el.fill.style.width = (audio.currentTime / audio.duration * 100) + '%';
    el.cur.textContent = fmt(audio.currentTime);
    el.dur.textContent = fmt(audio.duration);
  });
  audio.addEventListener('ended', function () { load(i + 1, true); });
  el.bar.addEventListener('click', function (ev) {
    if (!audio.duration) return;
    var r = el.bar.getBoundingClientRect();
    audio.currentTime = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * audio.duration;
  });

  /* 风格切换：唱片 / 卡片，记住选择 */
  var savedStyle = localStorage.getItem('plStyle') || 'disc';
  pl.setAttribute('data-style', savedStyle);
  Array.prototype.forEach.call(el.style.querySelectorAll('button'), function (b) {
    if (b.getAttribute('data-style') === savedStyle) b.classList.add('is-on'); else b.classList.remove('is-on');
    b.addEventListener('click', function () {
      var st = b.getAttribute('data-style');
      pl.setAttribute('data-style', st);
      localStorage.setItem('plStyle', st);
      Array.prototype.forEach.call(el.style.querySelectorAll('button'), function (x) {
        x.classList.toggle('is-on', x === b);
      });
    });
  });

  /* 沉浸模式：隐藏所有按钮，Esc / I 退出，方向键切歌 */
  function immersive(on) {
    document.body.classList.toggle('immersive', on);
    if (on) {
      document.body.style.setProperty('--imm-cover', el.cover.style.backgroundImage || 'url("' + DEF_COVER + '")');
    }
  }
  el.imm.addEventListener('click', function () { immersive(true); });

  document.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (k === 'Escape' || k === 'i' || k === 'I') {
      if (document.body.classList.contains('immersive')) {
        immersive(false); ev.preventDefault(); ev.stopPropagation();
      }
      return;
    }
    if (document.body.classList.contains('immersive')) {
      if (k === 'ArrowRight') { load(i + 1, true); ev.preventDefault(); ev.stopPropagation(); }
      else if (k === 'ArrowLeft') { load(i - 1, true); ev.preventDefault(); ev.stopPropagation(); }
      else if (k === ' ') { toggle(); ev.preventDefault(); ev.stopPropagation(); }
    }
  }, true);

  fetch('/music.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      tracks = (d && (d.tracks || d)) || [];
      if (!Array.isArray(tracks)) tracks = [];
      tracks = tracks.filter(function (t) { return t && t.src; });
      ready = true;
      if (tracks.length) { i = 0; load(0, false); } else { paint(); }
    })
    .catch(function () { paint(); });

  paint();
})();
