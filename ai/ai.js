// Shared script for /ai/ (page 1) and /ai/how/ (page 2). Moved out of ai/index.html, Dec 12.
// Every part checks that its element is on the page first.
(function () {
  'use strict';
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Keep ?src=... (where the visit came from) on the way to page 2 and on to Stripe,
  // so each sale shows where it came from.
  var q = new URLSearchParams(location.search);
  var src = (q.get('src') || q.get('utm_source') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (src) document.querySelectorAll('a[data-next]').forEach(function (a) {
    a.href += (a.href.indexOf('?') < 0 ? '?' : '&') + 'src=' + src;
  });

  // One offer: everything for $97, straight to Stripe's own payment page (Link, Apple Pay
  // and Google Pay show there). Cart "full@97" from scripts/gbn-stripe-setup.js (Dec 12).
  // Without this script the buttons still jump to the $97 box.
  var CHECKOUT = 'https://buy.stripe.com/14A5kF1G1eAggu1dUQ9fW1p';
  if (CHECKOUT) document.querySelectorAll('a[data-buy]').forEach(function (a) {
    a.href = CHECKOUT + (src ? '?client_reference_id=' + encodeURIComponent(src) : '');
  });

  // Scrolling strip: copy the clips once so the loop is seamless.
  var track = document.querySelector('#reels .track');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (track && !still) {
    Array.prototype.slice.call(track.children).forEach(function (f) {
      var c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c);
    });
  }

  // Motion (Dec 12): cards rise into place one after another as they come on screen, and the
  // stickers on the screenshots pop on. Anything already scrolled past shows at once, so a fast
  // flick never leaves a card hidden. Skipped for people who turn motion off.
  if (!still && window.requestAnimationFrame) {
    var pending = [];
    ['.does > div', '.versus > .side', '.refs > li', '.stats > div', '.wall > figure', '.formats > figure'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        el.classList.add('reveal');
        el.style.setProperty('--d', (i % 4) * 90 + 'ms');
        pending.push(el);
      });
    });
    document.documentElement.classList.add('js');
    var queued = false;
    var check = function () {
      queued = false;
      var line = window.innerHeight * 0.9;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top < line) { el.classList.add('in'); return false; }
        return true;
      });
      if (!pending.length) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); }
    };
    var onScroll = function () { if (!queued) { queued = true; window.requestAnimationFrame(check); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
  }

  // Video slider: one video at a time, arrows to move, tap for sound.
  var slider = document.getElementById('slider');
  if (slider) {
    var slides = slider.querySelectorAll('.slide');
    var cur = 0;
    var title = document.getElementById('slide-title');
    var count = document.getElementById('slide-count');
    var show = function (n) {
      var old = slides[cur].querySelector('video');
      if (old) { old.pause(); old.muted = true; var b = slides[cur].querySelector('.sound'); if (b) b.hidden = false; }
      slides[cur].classList.remove('is-on');
      cur = (n + slides.length) % slides.length;
      slides[cur].classList.add('is-on');
      title.textContent = slides[cur].getAttribute('data-title');
      count.textContent = (cur + 1) + ' / ' + slides.length;
      var v = slides[cur].querySelector('video');
      if (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    };
    slider.querySelector('.prev').addEventListener('click', function () { show(cur - 1); });
    slider.querySelector('.next').addEventListener('click', function () { show(cur + 1); });
    slider.querySelectorAll('.sound').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.parentNode.querySelector('video');
        v.muted = false; v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {});
        b.hidden = true;
      });
    });
  }

  // Live countdown to the end of the launch price (Dec 30, midnight Eastern).
  var DEADLINE = Date.parse('2026-12-31T05:00:00Z');
  var clock = document.getElementById('clock');
  var tick = function () {
    var ms = DEADLINE - Date.now();
    if (ms <= 0) { clock.hidden = true; return; }
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    clock.textContent = 'Price goes up in ' + d + 'd ' + h + 'h ' + m + 'm';
    clock.hidden = false;
  };
  if (clock) { tick(); setInterval(tick, 30000); }

  // Play the clips only while they are on screen (the slider plays only the one showing).
  var vids = document.querySelectorAll('video:not(.slide video)');
  vids.forEach(function (v) { v.muted = true; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
        else e.target.pause();
      });
    }, { rootMargin: '200px' });
    vids.forEach(function (v) { io.observe(v); });
    if (slider) {
      new IntersectionObserver(function (entries) {
        var v = slider.querySelector('.slide.is-on video');
        if (!v) return;
        if (entries[0].isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      }).observe(slider);
    }
  } else {
    vids.forEach(function (v) { v.autoplay = true; v.preload = 'auto'; });
  }

  // Landing video (YouTube): starts playing muted as soon as the page loads (browsers only
  // allow muted autoplay) and loops. "Tap for sound" restarts it with sound.
  var box = document.getElementById('vid');
  var yt = box ? (box.getAttribute('data-youtube') || '').replace(/[^\w-]/g, '') : '';
  if (yt) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&mute=1&loop=1&playlist=' + yt +
      '&playsinline=1&rel=0&modestbranding=1&controls=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    f.title = 'How I did it: the AI behind my 1.5M views';
    f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen');
    f.setAttribute('allowfullscreen', '');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sound';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="#fff"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>Tap for sound';
    var cmd = function (func, args) {
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e) { /* player not ready */ }
    };
    b.addEventListener('click', function () {
      cmd('unMute'); cmd('setVolume', [100]); cmd('seekTo', [0, true]); cmd('playVideo');
      b.remove();
    });
    box.appendChild(f);
    box.appendChild(b);
    box.hidden = false;
  }
})();
