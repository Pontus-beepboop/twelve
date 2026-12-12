(function () {
  'use strict';
  var TOTAL = 12;
  var frames = [];
  for (var i = 1; i <= TOTAL; i++) frames.push('img/frame-' + (i < 10 ? '0' + i : i) + '.jpg');

  /* negative strip: two copies of the roll for a seamless loop */
  var strip = document.getElementById('strip');
  if (strip) {
    var html = '';
    for (var r = 0; r < 2; r++) {
      frames.forEach(function (src, n) {
        html += '<div class="neg"><img src="' + src + '" alt="" loading="lazy" width="640" height="800"><span>' +
          (n + 1) + ' &nbsp;▸ ' + (n + 1) + 'A &nbsp; TWELVE</span></div>';
      });
    }
    strip.innerHTML = html;
  }

  /* camera demo */
  var phone = document.getElementById('demo');
  if (!phone) return;
  var scene = document.getElementById('scene');
  var count = document.getElementById('count');
  var hint = document.getElementById('hint');
  var shutter = document.getElementById('shutter');
  var finder = phone.querySelector('.finder');
  var tank = phone.querySelector('.tank');
  var sheetBox = phone.querySelector('.sheet');
  var sheet = document.getElementById('sheet');
  var clock = document.getElementById('clock');
  var shot = 0, busy = false, timer = null, remaining = 0;

  var lines = [
    'Press the shutter. You won\'t see the photo.',
    'Gone. No preview. Eleven left.',
    'Ten left. Make them count.',
    'Nine left.',
    'Eight left. No, you can\'t check.',
    'Seven left.',
    'Halfway through the roll.',
    'Five left.',
    'Four left. Getting careful now?',
    'Three left.',
    'Two left.',
    'Last frame.'
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function show(state) {
    phone.setAttribute('data-state', state);
    finder.hidden = state !== 'shoot';
    tank.hidden = state !== 'tank';
    sheetBox.hidden = state !== 'sheet';
  }
  function preload(n) { if (n < TOTAL) { var im = new Image(); im.src = frames[n]; } }
  preload(1);

  shutter.addEventListener('click', function () {
    if (busy || shot >= TOTAL) return;
    busy = true;
    shot++;
    phone.classList.remove('fire');
    void phone.offsetWidth;
    phone.classList.add('fire');
    count.textContent = pad(shot);
    setTimeout(function () {
      if (shot < TOTAL) {
        scene.src = frames[shot];
        scene.alt = 'Viewfinder, frame ' + (shot + 1) + ' of 12';
        hint.textContent = lines[shot];
        preload(shot + 1);
        busy = false;
      } else {
        toTank();
      }
    }, 280);
  });

  function tick() {
    remaining--;
    if (remaining < 0) remaining = 0;
    var h = Math.floor(remaining / 3600), m = Math.floor(remaining % 3600 / 60), s = remaining % 60;
    clock.textContent = pad(h) + ':' + pad(m) + ':' + pad(s);
  }
  function toTank() {
    remaining = 72 * 3600;
    tick();
    show('tank');
    timer = setInterval(tick, 1000);
    busy = false;
    hint.textContent = 'Roll finished. It is in the tank for three days.';
    document.getElementById('skip').focus();
  }

  document.getElementById('skip').addEventListener('click', function () {
    clearInterval(timer);
    sheet.innerHTML = frames.map(function (src, n) {
      return '<li><img src="' + src + '" alt="Print ' + (n + 1) + ' of 12" width="640" height="800"></li>';
    }).join('');
    show('sheet');
    hint.textContent = 'Your twelve prints are ready.';
    document.getElementById('reload').focus();
    Array.prototype.forEach.call(sheet.children, function (li, n) {
      setTimeout(function () { li.classList.add('dev'); }, 350 + n * 170);
    });
  });

  document.getElementById('reload').addEventListener('click', function () {
    shot = 0;
    count.textContent = '00';
    scene.src = frames[0];
    scene.alt = 'Viewfinder, frame 1 of 12';
    hint.textContent = lines[0];
    show('shoot');
    shutter.focus();
  });
})();

/* motion: reveals, counters, header, dock, tilt */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  /* tag elements for reveal, staggered among siblings */
  var groups = [
    ['.section-head > *', ''], ['.trip', ''], ['.use-cards li', ''], ['.rule', ''],
    ['.step', 'shot'], ['.box', 'box'], ['.export-stage', ''], ['.opts', ''], ['.export-facts', ''], ['.private > *', ''], ['.plan', ''], ['.final h2, .final .cta-row', '']
  ];
  groups.forEach(function (g) {
    all(g[0]).forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.setAttribute('data-reveal', g[1]);
      el.style.setProperty('--d', Math.min(i, 5) * 90 + 'ms');
    });
  });
  all('.trip-grid li').forEach(function (li, i) { li.style.setProperty('--i', i); });

  function count(el) {
    var to = +el.getAttribute('data-count'), from = +(el.getAttribute('data-from') || 0), t0 = null, dur = 1100;
    if (reduce) return;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = from;
    requestAnimationFrame(step);
  }

  if (!('IntersectionObserver' in window)) {
    all('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        var n = en.target.querySelector('[data-count]');
        if (n) count(n);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    all('[data-reveal]').forEach(function (el) { io.observe(el); });
    /* safety: never leave anything hidden if the observer stalls */
    window.addEventListener('load', function () {
      setTimeout(function () {
        all('[data-reveal]:not(.in)').forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
        });
      }, 1200);
    });
  }

  /* header: glass when scrolled, tucks away on the way down */
  var top = document.querySelector('.top'), last = 0, big = document.querySelector('.final-n'), ticking = false;
  function onScroll() {
    var y = window.pageYOffset;
    top.classList.toggle('scrolled', y > 12);
    if (Math.abs(y - last) > 7) { top.classList.toggle('away', !reduce && y > 500 && y > last); last = y; }
    if (big && !reduce) {
      var r = big.parentNode.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) big.style.setProperty('--py', Math.round((r.top - window.innerHeight * .2) * .18) + 'px');
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* mobile dock: visible while no download button is on screen */
  var dock = document.getElementById('dock');
  if (dock && 'IntersectionObserver' in window) {
    var vis = [];
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var k = vis.indexOf(en.target);
        if (en.isIntersecting && k < 0) vis.push(en.target);
        if (!en.isIntersecting && k >= 0) vis.splice(k, 1);
      });
      var on = vis.length === 0;
      dock.classList.toggle('show', on);
      dock.setAttribute('aria-hidden', on ? 'false' : 'true');
      dock.tabIndex = on ? 0 : -1;
    });
    all('.btn-store, .plan .btn, .hero-cam, #trip-grid, .opts, .foot').forEach(function (b) { dio.observe(b); });
  }

  if (window.matchMedia('(max-width: 700px)').matches) all('.steps, .boxes').forEach(function (el) { el.tabIndex = 0; });

  /* the holiday roll: a viewer that advances like film */
  (function () {
    var trip = document.getElementById('trip');
    if (!trip) return;
    var viewer = document.getElementById('viewer'), gate = trip.querySelector('.viewer-gate');
    var imgs = gate.querySelectorAll('img'), thumbs = all('#trip-grid button'), grid = document.getElementById('trip-grid');
    var ticks = all('#trip-meter i'), no = document.getElementById('trip-no'), cap = document.getElementById('trip-cap');
    var status = document.getElementById('trip-status'), play = document.getElementById('trip-play');
    var idx = 0, cur = 0, timer = null, playing = !reduce, inView = false, DUR = 3200, lock = false;
    trip.style.setProperty('--dur', DUR + 'ms');

    function paint() {
      ticks.forEach(function (t, i) { t.classList.toggle('on', i < idx); t.classList.remove('now'); });
      void trip.offsetWidth;
      ticks[idx].classList.add('on'); ticks[idx].classList.add('now');
      thumbs.forEach(function (b, i) { if (i === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      no.textContent = (idx < 9 ? '0' : '') + (idx + 1);
      cap.textContent = thumbs[idx].getAttribute('data-cap');
      if (grid.scrollWidth > grid.clientWidth + 4) {
        var li = thumbs[idx].parentNode;
        grid.scrollTo({ left: li.offsetLeft - (grid.clientWidth - li.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    function go(n, back) {
      n = (n + 12) % 12;
      if (n === idx || lock) return;
      lock = true;
      var a = imgs[cur], b = imgs[1 - cur], t = thumbs[n].querySelector('img');
      b.className = 'pre' + (back ? ' back' : '');
      b.src = t.getAttribute('src'); b.alt = t.alt; a.alt = '';
      void b.offsetWidth;
      a.className = 'out' + (back ? ' back' : '');
      b.className = 'cur';
      cur = 1 - cur; idx = n;
      viewer.classList.remove('adv'); void viewer.offsetWidth; viewer.classList.add('adv');
      paint();
      setTimeout(function () { lock = false; }, reduce ? 0 : 420);
    }
    function run() {
      clearInterval(timer);
      var on = playing && inView;
      trip.classList.toggle('playing', on);
      if (on) { paint(); timer = setInterval(function () { go(idx + 1); }, DUR); }
    }
    function setPlaying(p) {
      playing = p;
      play.setAttribute('aria-pressed', p ? 'true' : 'false');
      play.setAttribute('aria-label', p ? 'Pause the roll' : 'Play the roll');
      run();
    }
    thumbs.forEach(function (b, i) { b.addEventListener('click', function () { setPlaying(false); go(i, i < idx); }); });
    document.getElementById('trip-prev').addEventListener('click', function () { setPlaying(false); go(idx - 1, true); });
    document.getElementById('trip-next').addEventListener('click', function () { setPlaying(false); go(idx + 1); });
    play.addEventListener('click', function () { setPlaying(!playing); });
    /* swipe on the viewer */
    var sx = null;
    gate.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    gate.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 36) { setPlaying(false); go(idx + (dx < 0 ? 1 : -1), dx > 0); }
    }, { passive: true });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { setPlaying(false); go(idx + 1); }
      if (e.key === 'ArrowLeft') { setPlaying(false); go(idx - 1, true); }
    });
    if (reduce) setPlaying(false);
    paint();

    /* first time in view: the status counts through development, then the roll plays */
    var first = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView && first && !reduce) {
          first = false;
          var k = 0; status.classList.add('busy');
          var dev = setInterval(function () {
            k++; status.textContent = (k < 10 ? '0' : '') + k + ' / 12';
            if (k >= 12) { clearInterval(dev); setTimeout(function () { status.textContent = 'Developed'; status.classList.remove('busy'); }, 500); }
          }, 150);
        }
        run();
      }, { threshold: 0.3 }).observe(trip);
    } else { inView = true; run(); }
  })();

  /* export preview */
  var mat = document.getElementById('mat'), opts = document.getElementById('opts');
  if (mat && opts) {
    opts.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-k]') : null;
      if (!b) return;
      all('#opts button[data-k="' + b.getAttribute('data-k') + '"]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      mat.setAttribute('data-' + b.getAttribute('data-k'), b.getAttribute('data-v'));
      mat.classList.add('bump');
      setTimeout(function () { mat.classList.remove('bump'); }, 260);
    });
  }

  /* the camera leans toward the pointer */
  var phone = document.getElementById('demo'), cam = document.querySelector('.hero-cam');
  if (phone && cam && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cam.addEventListener('pointermove', function (e) {
      var r = phone.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      phone.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
      phone.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
    });
    cam.addEventListener('pointerleave', function () { phone.style.setProperty('--ry', '0deg'); phone.style.setProperty('--rx', '0deg'); });
  }
})();
