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
  }

  document.getElementById('skip').addEventListener('click', function () {
    clearInterval(timer);
    sheet.innerHTML = frames.map(function (src, n) {
      return '<li><img src="' + src + '" alt="Print ' + (n + 1) + ' of 12" width="640" height="800"></li>';
    }).join('');
    show('sheet');
    Array.prototype.forEach.call(sheet.children, function (li, n) {
      setTimeout(function () { li.classList.add('dev'); }, 350 + n * 170);
    });
  });

  document.getElementById('reload').addEventListener('click', function () {
    shot = 0;
    count.textContent = '00';
    scene.src = frames[0];
    hint.textContent = lines[0];
    show('shoot');
    shutter.focus();
  });
})();
