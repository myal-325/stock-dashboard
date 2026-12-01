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


/* ===== 播放器：可视化 / 卡片 两种风格 + 沉浸模式 ===== */
(function () {
  var pl = document.getElementById('pl');
  if (!pl) return;
  var audio = new Audio();
  audio.preload = 'metadata';
  var tracks = [], i = 0;
  var el = {
    bg: document.getElementById('plBg'),
    canvas: document.getElementById('plCanvas'),
    disc: document.getElementById('plDisc'),
    cover: document.getElementById('plCover'),
    cardCv: document.getElementById('plCardCv'),
    title: document.getElementById('plTitle'),
    artist: document.getElementById('plArtist'),
    meta: document.getElementById('plMeta'),
    wave: document.getElementById('plWave'),
    fill: document.getElementById('plFill'),
    bar: document.getElementById('plBar'),
    cur: document.getElementById('plCur'),
    dur: document.getElementById('plDur'),
    play: document.getElementById('plPlay'),
    prev: document.getElementById('plPrev'),
    next: document.getElementById('plNext'),
    list: document.getElementById('plList'),
    style: document.getElementById('plStyle'),
    imm: document.getElementById('plImm'),
    lyric: document.getElementById('plLyricInner')
  };
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1"/><rect x="13.4" y="5" width="3.6" height="14" rx="1"/></svg>';
  var DEF_COVER = '/assets/home/bg.jpg';
  var NBARS = 56;

  var hint = document.createElement('div');
  hint.className = 'pl-exit';
  hint.textContent = '按 Esc 或 I 退出沉浸';
  document.body.appendChild(hint);

  /* 波形条 */
  var bars = [];
  for (var b = 0; b < NBARS; b++) { var s = document.createElement('i'); el.wave.appendChild(s); bars.push(s); }

  /* WebAudio 分析 */
  var actx = null, analyser = null, freq = null, tdata = null, srcNode = null, started = false;
  function ensureAudio() {
    if (started) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      actx = new AC();
      srcNode = actx.createMediaElementSource(audio);
      analyser = actx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      srcNode.connect(analyser);
      analyser.connect(actx.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
      tdata = new Uint8Array(analyser.fftSize);
      started = true;
      return true;
    } catch (e) { return false; }
  }

  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), s2 = Math.floor(t % 60);
    return m + ':' + (s2 < 10 ? '0' : '') + s2;
  }

  function setCover(src) {
    var u = 'url("' + (src || DEF_COVER) + '")';
    pl.style.setProperty('--pl-cover', u);
    document.body.style.setProperty('--imm-cover', u);
    if (el.cover) el.cover.style.backgroundImage = u;
    if (el.cardCv) el.cardCv.style.backgroundImage = u;
  }

  function paintList() {
    el.list.innerHTML = '';
    if (!tracks.length) return;
    tracks.forEach(function (t, idx) {
      var li = document.createElement('li');
      li.className = idx === i ? 'is-on' : '';
      li.innerHTML = '<span class="n">' + (idx + 1) + '</span><span class="t"></span><span class="d"></span>';
      li.querySelector('.t').textContent = t.title || ('曲目 ' + (idx + 1));
      li.querySelector('.d').textContent = t.artist || '';
      li.addEventListener('click', function () { load(idx, true); });
      el.list.appendChild(li);
    });
  }

  function paint() {
    var t = tracks[i];
    el.title.textContent = t ? (t.title || '未命名') : '暂无音乐';
    el.artist.textContent = t ? (t.artist || '') : '把你的歌放进 music.json';
    el.meta.textContent = t ? ((t.album || '') + (t.year ? ' · ' + t.year : '')) : '';
    el.lyric.textContent = t ? (t.lyric || '暂无歌词') : '暂无歌词';
    setCover(t && (t.cover || t.coverUrl));
    paintList();
  }

  function load(idx, autoplay) {
    if (!tracks.length) return;
    i = (idx + tracks.length) % tracks.length;
    audio.src = tracks[i].src;
    paint();
    if (autoplay) { ensureAudio(); audio.play().catch(function () {}); }
  }

  function toggle() {
    if (!tracks.length) return;
    if (audio.paused) { ensureAudio(); audio.play().catch(function () {}); }
    else audio.pause();
  }

  el.play.addEventListener('click', toggle);
  el.prev.addEventListener('click', function () { load(i - 1, true); });
  el.next.addEventListener('click', function () { load(i + 1, true); });
  audio.addEventListener('play', function () { el.play.innerHTML = ICON_PAUSE; pl.classList.add('is-playing'); });
  audio.addEventListener('pause', function () { el.play.innerHTML = ICON_PLAY; pl.classList.remove('is-playing'); });
  audio.addEventListener('ended', function () { load(i + 1, true); });
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) return;
    el.fill.style.width = (audio.currentTime / audio.duration * 100) + '%';
    el.cur.textContent = fmt(audio.currentTime);
    el.dur.textContent = fmt(audio.duration);
  });
  el.bar.addEventListener('click', function (ev) {
    if (!audio.duration) return;
    var r = el.bar.getBoundingClientRect();
    audio.currentTime = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * audio.duration;
  });

  /* 风格切换 */
  var saved = localStorage.getItem('plStyle') || 'viz';
  if (saved !== 'amll') saved = 'viz';
  function applyStyle(st) {
    pl.setAttribute('data-style', st);
    localStorage.setItem('plStyle', st);
    Array.prototype.forEach.call(el.style.querySelectorAll('button'), function (x) {
      x.classList.toggle('is-on', x.getAttribute('data-style') === st);
    });
  }
  applyStyle(saved);
  Array.prototype.forEach.call(el.style.querySelectorAll('button'), function (b2) {
    b2.addEventListener('click', function () { applyStyle(b2.getAttribute('data-style')); });
  });

  /* 沉浸 */
  function immersive(on) {
    document.body.classList.toggle('immersive', on);
  }
  el.imm.addEventListener('click', function () { immersive(true); });
  document.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (k === 'Escape' || k === 'i' || k === 'I') {
      if (document.body.classList.contains('immersive')) { immersive(false); ev.preventDefault(); ev.stopPropagation(); }
      return;
    }
    if (document.body.classList.contains('immersive')) {
      if (k === 'ArrowRight') { load(i + 1, true); ev.preventDefault(); ev.stopPropagation(); }
      else if (k === 'ArrowLeft') { load(i - 1, true); ev.preventDefault(); ev.stopPropagation(); }
      else if (k === ' ') { toggle(); ev.preventDefault(); ev.stopPropagation(); }
    }
  }, true);

  /* 可视化绘制 */
  var cv = el.canvas, ctx = cv.getContext('2d');
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  function sizeCanvas() {
    var r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
  }
  window.addEventListener('resize', sizeCanvas);
  sizeCanvas();

  var energy = 0, levels = new Array(NBARS).fill(0.08);
  function sample() {
    if (!analyser) return;
    analyser.getByteFrequencyData(freq);
    analyser.getByteTimeDomainData(tdata);
    var sum = 0;
    for (var k = 0; k < NBARS; k++) {
      var f0 = Math.floor(Math.pow(k / NBARS, 1.7) * freq.length * 0.62);
      var v = 0;
      for (var m = 0; m < 3; m++) v = Math.max(v, freq[Math.min(freq.length - 1, f0 + m)] || 0);
      levels[k] = levels[k] * 0.62 + (v / 255) * 0.38;
      sum += levels[k];
    }
    energy = sum / NBARS;
    for (var w = 0; w < NBARS; w++) {
      bars[w].style.height = Math.max(6, Math.min(100, levels[w] * 100)) + '%';
    }
  }

  function draw() {
    var W = cv.width, H = cv.height;
    if (!W || !H) { sizeCanvas(); return; }
    ctx.clearRect(0, 0, W, H);
    var cx = W * 0.5, cy = H * 0.5;
    var baseR = Math.min(W, H) * 0.30;
    ctx.save();
    ctx.translate(cx, cy);
    var n = 72;
    for (var k = 0; k < n; k++) {
      var idx2 = Math.floor(Math.pow(k / n, 1.6) * NBARS);
      var v = Math.max(0.06, levels[Math.min(NBARS - 1, idx2)]);
      var a = (k / n) * Math.PI * 2 - Math.PI / 2;
      var len = baseR * (0.62 + v * 0.95);
      var x1 = Math.cos(a) * baseR, y1 = Math.sin(a) * baseR;
      var x2 = Math.cos(a) * (baseR + len), y2 = Math.sin(a) * (baseR + len);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = (2 * Math.PI * baseR / n) * 0.46;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.34 + v * 0.58) + ')';
      ctx.stroke();
    }
    ctx.restore();
    var glow = ctx.createRadialGradient(cx, cy, baseR * 0.6, cx, cy, baseR * 1.9);
    glow.addColorStop(0, 'rgba(255,255,255,' + (0.05 + energy * 0.10) + ')');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    if (pl.getAttribute('data-style') !== 'viz') return;
    if (!audio.paused && analyser) sample();
    else {
      for (var k = 0; k < NBARS; k++) {
        levels[k] += (0.06 - levels[k]) * 0.08;
        bars[k].style.height = Math.max(6, levels[k] * 100) + '%';
      }
      energy *= 0.94;
    }
    draw();
  }
  loop();

  fetch('/music.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var t = (d && (d.tracks || d)) || [];
      if (!Array.isArray(t)) t = [];
      tracks = t.filter(function (x) { return x && x.src; });
      if (tracks.length) { i = 0; load(0, false); } else { paint(); }
    })
    .catch(function () { paint(); });

  paint();
})();
