/* ============================================================
   Shubh Vivah · Kaushik & Mansi — interactions
   ============================================================ */
(function () {
  'use strict';

  var GU = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
  function gu(n, pad) {
    var s = String(n);
    if (pad) { while (s.length < pad) { s = '0' + s; } }
    return s.replace(/\d/g, function (d) { return GU[+d]; });
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel) { return document.querySelector(sel); };

  /* ----------------------------------------------------------
     guest name  ?to=નામ
     ---------------------------------------------------------- */
  try {
    var to = new URLSearchParams(location.search).get('to');
    if (to) {
      var clean = to.replace(/[<>]/g, '').trim().slice(0, 60);
      if (clean) { $('#guestName').textContent = clean; }
    }
  } catch (e) { /* ignore */ }

  /* ----------------------------------------------------------
     reveal on scroll
     ---------------------------------------------------------- */
  var rvItems = document.querySelectorAll('[data-rv]');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
    rvItems.forEach(function (el) { io.observe(el); });
  } else {
    rvItems.forEach(function (el) { el.classList.add('in'); });
  }

  /* ----------------------------------------------------------
     lazy background images on the art panels
     ---------------------------------------------------------- */
  var panels = document.querySelectorAll('.panel[style*="background-image"]');
  if ('IntersectionObserver' in window) {
    panels.forEach(function (p) {
      var url = p.style.backgroundImage;
      if (p.getBoundingClientRect().top < window.innerHeight * 2) { return; }
      p.dataset.bg = url;
      p.style.backgroundImage = 'none';
    });
    var bgo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && en.target.dataset.bg) {
          en.target.style.backgroundImage = en.target.dataset.bg;
          delete en.target.dataset.bg;
          bgo.unobserve(en.target);
        }
      });
    }, { rootMargin: '600px 0px' });
    panels.forEach(function (p) { if (p.dataset.bg) { bgo.observe(p); } });
  }

  /* ----------------------------------------------------------
     scroll progress bar
     ---------------------------------------------------------- */
  var bar = $('#bar');
  var ticking = false;
  function progress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? (window.scrollY / h) * 100 : 0;
    bar.style.width = Math.min(100, Math.max(0, p)) + '%';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(progress); }
  }, { passive: true });

  /* ----------------------------------------------------------
     music
     ---------------------------------------------------------- */
  var audio = $('#music');
  var mBtn = $('#musicBtn');
  var audioOk = true;

  audio.addEventListener('error', function () {
    audioOk = false;
    mBtn.classList.remove('playing');
  });

  function playMusic() {
    if (!audioOk) { return; }
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () { mBtn.classList.remove('playing'); });
    }
    mBtn.classList.add('playing');
  }
  function fadeIn() {
    if (!audioOk) { return; }
    audio.volume = 0;
    playMusic();
    var v = 0;
    var t = setInterval(function () {
      v += 0.04;
      if (v >= 0.75) { v = 0.75; clearInterval(t); }
      try { audio.volume = v; } catch (e) { clearInterval(t); }
    }, 120);
  }
  mBtn.addEventListener('click', function () {
    if (audio.paused) { playMusic(); }
    else { audio.pause(); mBtn.classList.remove('playing'); }
  });

  /* ----------------------------------------------------------
     the gate (temple doors)
     ---------------------------------------------------------- */
  var gate = $('#gate');
  var opened = false;

  function openGate() {
    if (opened) { return; }
    opened = true;
    gate.classList.add('opening');
    fadeIn();
    startPetals();
    burst(26);
    setTimeout(function () {
      gate.classList.add('gone');
      document.body.classList.remove('locked');
      mBtn.classList.add('show');
      progress();
    }, reduced ? 100 : 1500);
    setTimeout(function () { gate.style.display = 'none'; }, reduced ? 400 : 3200);
  }
  $('#openBtn').addEventListener('click', openGate);
  gate.addEventListener('click', openGate);          /* tapping anywhere works too */
  document.addEventListener('keydown', function (e) {
    if (!opened && (e.key === 'Enter' || e.key === ' ')) { openGate(); }
  });

  /* ----------------------------------------------------------
     countdown  →  Hast Melap, 28 Jan 2027, 19:30 IST
     ---------------------------------------------------------- */
  var TARGET = new Date('2027-01-28T19:30:00+05:30').getTime();
  var cd = {
    d: document.querySelector('[data-cd="d"]'),
    h: document.querySelector('[data-cd="h"]'),
    m: document.querySelector('[data-cd="m"]'),
    s: document.querySelector('[data-cd="s"]')
  };
  var cdTimer;
  function tick() {
    var diff = TARGET - Date.now();
    if (diff <= 0) {
      cd.d.textContent = cd.h.textContent = cd.m.textContent = cd.s.textContent = gu(0, 2);
      clearInterval(cdTimer);
      return;
    }
    var sec = Math.floor(diff / 1000);
    cd.d.textContent = gu(Math.floor(sec / 86400));
    cd.h.textContent = gu(Math.floor(sec / 3600) % 24, 2);
    cd.m.textContent = gu(Math.floor(sec / 60) % 60, 2);
    cd.s.textContent = gu(sec % 60, 2);
  }
  tick();
  cdTimer = setInterval(tick, 1000);

  /* ----------------------------------------------------------
     scratch-to-reveal muhurat
     ---------------------------------------------------------- */
  var cv = $('#scratchCv');
  var ctx = cv.getContext('2d', { willReadFrequently: true });
  var painting = false;
  var cleared = false;
  var last = null;

  function paintFoil() {
    var r = cv.getBoundingClientRect();
    if (!r.width) { return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    var g = ctx.createLinearGradient(0, 0, r.width, r.height);
    g.addColorStop(0.00, '#8A6118');
    g.addColorStop(0.18, '#E9C97C');
    g.addColorStop(0.34, '#FFF6DA');
    g.addColorStop(0.52, '#C08C2E');
    g.addColorStop(0.70, '#F3E3B0');
    g.addColorStop(0.86, '#A9791F');
    g.addColorStop(1.00, '#6E4D12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r.width, r.height);

    /* brushed-metal speckle */
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    for (var i = 0; i < 140; i++) {
      ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 2, 1);
    }
    ctx.fillStyle = 'rgba(80,45,10,.18)';
    for (var j = 0; j < 90; j++) {
      ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1, 2);
    }

    /* engraved border + label */
    ctx.strokeStyle = 'rgba(61,13,18,.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, r.width - 16, r.height - 16);

    ctx.fillStyle = 'rgba(61,13,18,.6)';
    ctx.textAlign = 'center';
    ctx.font = '600 ' + Math.round(r.width * 0.075) + 'px "Noto Sans Gujarati", sans-serif';
    ctx.fillText('અહીં ઘસો', r.width / 2, r.height / 2 + r.width * 0.025);
    ctx.font = '400 ' + Math.round(r.width * 0.045) + 'px "Noto Sans Gujarati", sans-serif';
    ctx.fillText('મુહૂર્ત જોવા માટે', r.width / 2, r.height / 2 + r.width * 0.11);
  }

  function pos(e) {
    var r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function dot(p) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  function scratch(e) {
    if (!painting || cleared) { return; }
    e.preventDefault();
    var p = pos(e);
    if (last) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 48;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    dot(p);
    last = p;
  }
  function pctCleared() {
    try {
      var d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      var clear = 0, total = 0;
      for (var i = 3; i < d.length; i += 4 * 32) {
        total++;
        if (d[i] < 24) { clear++; }
      }
      return total ? clear / total : 0;
    } catch (err) { return 0; }
  }
  function endScratch() {
    if (!painting) { return; }
    painting = false;
    last = null;
    if (!cleared && pctCleared() > 0.42) {
      cleared = true;
      cv.classList.add('cleared');
      burst(44);
    }
  }

  cv.addEventListener('pointerdown', function (e) {
    painting = true;
    last = pos(e);
    dot(last);
  });
  cv.addEventListener('pointermove', scratch);
  window.addEventListener('pointerup', endScratch);
  cv.addEventListener('pointercancel', endScratch);

  paintFoil();
  window.addEventListener('load', paintFoil);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (!cleared) { paintFoil(); } });
  }
  var rsz;
  window.addEventListener('resize', function () {
    if (cleared) { return; }
    clearTimeout(rsz);
    rsz = setTimeout(paintFoil, 220);
  });

  /* ----------------------------------------------------------
     falling petals
     ---------------------------------------------------------- */
  var box = $('#petals');
  var kinds = ['', 'r', 'g', 'w'];
  var petalTimer = null;

  function dropPetal() {
    if (document.hidden) { return; }
    var p = document.createElement('div');
    var k = kinds[(Math.random() * kinds.length) | 0];
    p.className = 'petal' + (k ? ' ' + k : '');
    var size = 7 + Math.random() * 10;
    p.style.left = (Math.random() * 100) + 'vw';
    p.style.width = size + 'px';
    p.style.height = (size * 0.82) + 'px';
    p.style.setProperty('--dx', (Math.random() * 150 - 75) + 'px');
    p.style.animationDuration = (7 + Math.random() * 8) + 's';
    box.appendChild(p);
    setTimeout(function () { p.remove(); }, 16000);
  }
  function startPetals() {
    if (petalTimer || reduced) { return; }
    for (var i = 0; i < 9; i++) { setTimeout(dropPetal, i * 320); }
    petalTimer = setInterval(dropPetal, 850);
  }
  function burst(n) {
    if (reduced) { return; }
    for (var i = 0; i < n; i++) { setTimeout(dropPetal, i * 40); }
  }

  /* ----------------------------------------------------------
     add to calendar
     ---------------------------------------------------------- */
  $('#icsBtn').addEventListener('click', function () {
    var ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Jasoliya Parivar//Shubh Vivah//GU',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:kaushik-mansi-28012027@jasoliya',
      'DTSTAMP:20261222T000000Z',
      'DTSTART:20270128T140000Z',
      'DTEND:20270128T180000Z',
      'SUMMARY:Kaushik & Mansi - Shubh Vivah (Hast Melap)',
      'DESCRIPTION:Hast Melap on 28/01/2027 (Thursday) at 7:30 PM.' +
        '\\nJaan Prasthan at 4:00 PM.\\nJasoliya Parivar, Surat.',
      'LOCATION:Sundarvan Party Plot, Vedant Circle, Ring Road, Kosad, Surat',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:kaushik-mansi-mandap-25012027@jasoliya',
      'DTSTAMP:20261222T000000Z',
      'DTSTART:20270125T080000Z',
      'DTEND:20270125T093000Z',
      'SUMMARY:Mandap Muhurat - Kaushik & Mansi',
      'LOCATION:Apex Party Plot, Mota Varachha, Surat',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:kaushik-mansi-sangeet-25012027@jasoliya',
      'DTSTAMP:20261222T000000Z',
      'DTSTART:20270125T123000Z',
      'DTEND:20270125T160000Z',
      'SUMMARY:Sangeet Sandhya & Bhojan - Kaushik & Mansi',
      'LOCATION:Apex Party Plot, Mota Varachha, Surat',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'kaushik-mansi-shubh-vivah.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
  });

  /* ----------------------------------------------------------
     RSVP + share
     ---------------------------------------------------------- */
  var rsvp = 'જય શ્રી ખોડિયાર 🙏\n' +
    'આમંત્રણ મળેલ છે — OK ✅\n' +
    'ચિ. કૌશિક ♥ ચિ. માનસી ના શુભ લગ્ન, તા. ૨૮/૦૧/૨૦૨૭';
  $('#rsvpBtn').href = 'https://wa.me/919913873505?text=' + encodeURIComponent(rsvp);

  $('#shareBtn').addEventListener('click', function () {
    var data = {
      title: 'ચિ. કૌશિક ♥ ચિ. માનસી — શુભ વિવાહ',
      text: 'શુભ વિવાહ — તા. ૨૮/૦૧/૨૦૨૭, ગુરુવાર · જાસોલીયા પરિવાર',
      url: location.href.split('?')[0]
    };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
    } else {
      window.open('https://wa.me/?text=' +
        encodeURIComponent(data.text + '\n' + data.url), '_blank');
    }
  });
})();
