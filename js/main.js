// 甚松一真 | 動きは「浮かび上がる」と「深度計」だけ
(function () {
  // スクロールで浮かび上がる
  var targets = document.querySelectorAll('.reveal, .curve-divider');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('is-visible'); });
  }

  // 深度計：いま見ている層の深度を表示
  var sections = document.querySelectorAll('[data-depth]');
  var value = document.querySelector('.depth-value');
  var fill = document.querySelector('.depth-fill');
  function updateDepth() {
    var mid = window.innerHeight * 0.4;
    var current = sections[0];
    sections.forEach(function (s) { if (s.getBoundingClientRect().top < mid) current = s; });
    if (value && current) value.textContent = current.getAttribute('data-depth');
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (fill && max > 0) fill.style.height = Math.min(100, (window.scrollY / max) * 100) + '%';
  }
  window.addEventListener('scroll', updateDepth, { passive: true });
  updateDepth();

  // スマホのメニュー
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open);
      btn.textContent = open ? 'CLOSE' : 'MENU';
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', false); btn.textContent = 'MENU';
      });
    });
  }

  // 動きを減らす設定なら動画を止める
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var v = document.querySelector('.hero-video');
    if (v) { v.removeAttribute('autoplay'); v.pause(); }
  }

  // ===== スクロール連動（A 色 / B 鉱脈 / C 写真 / D 見出し） =====
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // D 見出しの文字を1字ずつに分ける（先頭のテキストのみ）
  document.querySelectorAll('.stratum-head h2').forEach(function (h) {
    var node = h.firstChild;
    if (!node || node.nodeType !== 3) return;
    var text = node.textContent; var frag = document.createDocumentFragment();
    Array.prototype.forEach.call(text, function (ch, i) {
      var s = document.createElement('span'); s.className = 'split-ch'; s.textContent = ch;
      s.style.setProperty('--d', (i * 0.12) + 's');
      s.style.setProperty('--dx', (i % 2 ? '-0.18em' : '0.18em'));
      frag.appendChild(s);
    });
    h.replaceChild(frag, node);
  });
  if (reduce) return;

  // A 掘るほど深くなる色（地表の土色 → 深い黒）
  var stops = [[0, [74, 62, 50]], [0.25, [58, 49, 41]], [0.55, [36, 33, 30]], [1, [13, 12, 11]]];
  function bgAt(p) {
    for (var i = 1; i < stops.length; i++) {
      if (p <= stops[i][0]) {
        var a = stops[i - 1], b = stops[i], t = (p - a[0]) / (b[0] - a[0]);
        return 'rgb(' + a[1].map(function (v, k) { return Math.round(v + (b[1][k] - v) * t); }).join(',') + ')';
      }
    }
    return 'rgb(13,12,11)';
  }

  // B 鉱脈の線（系譜から作品まで、ゆるく蛇行する線）
  var mainEl = document.querySelector('main');
  var startEl = document.getElementById('roots');
  var endEl = document.getElementById('works');
  var svgNS = 'http://www.w3.org/2000/svg';
  var vein = document.createElementNS(svgNS, 'svg'); vein.setAttribute('class', 'vein-line'); vein.setAttribute('aria-hidden', 'true');
  var path = document.createElementNS(svgNS, 'path'); var dot = document.createElementNS(svgNS, 'circle');
  dot.setAttribute('r', '2.5'); vein.appendChild(path); vein.appendChild(dot); mainEl.appendChild(vein);
  var veinTop = 0, veinH = 0, len = 0;
  function buildVein() {
    sizeNoren();
    vein.style.height = '0px';
    veinTop = startEl.offsetTop;
    veinH = Math.max(1, Math.min(endEl.offsetTop + endEl.offsetHeight * 0.5, mainEl.offsetHeight) - veinTop);
    vein.style.top = veinTop + 'px'; vein.style.height = veinH + 'px';
    vein.setAttribute('viewBox', '0 0 40 ' + veinH);
    var d = 'M20 0'; var step = 160;
    for (var y = step; y <= veinH; y += step) {
      var x = 20 + Math.sin(y / 420) * 12 + Math.sin(y / 97) * 3;
      d += ' Q' + (20 + Math.sin((y - step / 2) / 300) * 16).toFixed(1) + ' ' + (y - step / 2) + ' ' + x.toFixed(1) + ' ' + y;
    }
    path.setAttribute('d', d);
    len = path.getTotalLength();
    path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  }

  // C 写真のせり上がり
  var imgs = document.querySelectorAll('.band img');

  // 暖簾：ステージを通過する割合で左右に払う
  var stage = document.getElementById('noren');
  var panels = document.querySelectorAll('.noren-panel');
  var norenEl = document.querySelector('.noren');
  var behindEl = document.querySelector('.noren-behind');
  function sizeNoren() {
    if (!norenEl || !behindEl) return;
    var top = norenEl.parentElement.getBoundingClientRect().top;
    var bottom = behindEl.getBoundingClientRect().bottom;
    norenEl.style.setProperty('--noren-h', Math.ceil(bottom - top + 32) + 'px');
  }

  var ticking = false;
  function onScroll() {
    var y = window.scrollY, vh = window.innerHeight;
    if (stage) {
      var st = stage.getBoundingClientRect();
      var span = stage.offsetHeight - vh;
      // PC：画面に固定して払う／スマホ：章の頭が画面の下から上がってくる間に、暖簾が消えて系譜が現れる
      var np, eased;
      if (window.matchMedia('(max-width: 960px)').matches) {
        np = Math.max(0, Math.min(1, (vh * 0.62 - st.top) / (vh * 0.4)));
        eased = np * np * (3 - 2 * np);
      } else {
        np = Math.max(0, Math.min(1, -st.top / Math.max(1, span)));
        eased = np < 0.15 ? 0 : Math.min(1, (np - 0.15) / 0.7);
        eased = eased * eased * (3 - 2 * eased);
      }
      stage.style.setProperty('--np', eased.toFixed(3));
      panels.forEach(function (pn) { pn.style.setProperty('--p', eased.toFixed(3)); });
    }
    var max = document.documentElement.scrollHeight - vh;
    document.body.style.setProperty('--bg', bgAt(max > 0 ? Math.min(1, y / max) : 0));

    // 鉱脈：画面の6割の高さまで線が伸びる
    var reach = y + vh * 0.6 - veinTop;
    var p = Math.max(0, Math.min(1, reach / veinH));
    path.style.strokeDashoffset = len * (1 - p);
    if (len) { var pt = path.getPointAtLength(len * p); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.style.opacity = p > 0 && p < 1 ? 1 : 0; }

    imgs.forEach(function (img) {
      var r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var t = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1〜1
      var big = img.closest('.band') ? 1.15 : 1.08;
      img.style.transform = 'translateY(' + (t * 28).toFixed(1) + 'px) scale(' + (big - Math.max(0, 1 - Math.abs(t)) * (big - 1) * 0.6).toFixed(3) + ')';
    });
    ticking = false;
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { buildVein(); req(); });
  window.addEventListener('load', function () { buildVein(); req(); });
  if ('ResizeObserver' in window) {
    var lastH = 0;
    new ResizeObserver(function () {
      var hNow = mainEl.offsetHeight;
      if (Math.abs(hNow - lastH) > 2) { lastH = hNow; buildVein(); req(); }
    }).observe(mainEl);
  }
  buildVein(); onScroll();
})();

// 連絡（金の層）に入ったら、深度計の色を暗くする
(function () {
  var c = document.getElementById('contact');
  if (!c || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { document.body.classList.toggle('in-gold', e.isIntersecting); });
  }, { rootMargin: '0px 0px -50% 0px' }).observe(c);
})();
