// Script for the /ai/ landing page (Dec 19: one long page). Every part checks that its
// element is on the page first.
(function () {
  'use strict';
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Where the visit came from (?src=ig and so on) goes on to Stripe with the order.
  var q = new URLSearchParams(location.search);
  var src = (q.get('src') || q.get('utm_source') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);

  // One offer: everything for $197 until Jan 30 (New Year special, moved from Dec 31 on Dec 31), then $597. Straight to Stripe's own payment
  // page (Link, Apple Pay and Google Pay show there). Cart "full@197" from
  // scripts/gbn-stripe-setup.js. Without this script the buttons jump to the buy card.
  var CHECKOUT = 'https://buy.stripe.com/9B67sNckFcs8dhP9EA9fW1q';
  if (CHECKOUT) document.querySelectorAll('a[data-buy]').forEach(function (a) {
    a.href = CHECKOUT + (src ? '?client_reference_id=' + encodeURIComponent(src) : '');
  });

  // Countdown to the end of the $197 price (end of Jan 30, midnight Eastern).
  var DEADLINE = Date.parse('2027-01-31T05:00:00Z');
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var cds = document.querySelectorAll('[data-cd]');
  var lines = document.querySelectorAll('[data-cd-line]');
  var tick = function () {
    var ms = Math.max(0, DEADLINE - Date.now());
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    cds.forEach(function (c) {
      c.querySelector('[data-d]').textContent = pad(d); c.querySelector('[data-h]').textContent = pad(h);
      c.querySelector('[data-m]').textContent = pad(m); c.querySelector('[data-s]').textContent = pad(s);
    });
    lines.forEach(function (l) { l.innerHTML = '$197 until Jan 30<span class="cd-t"> · ' + d + 'd ' + h + 'h ' + m + 'm</span>'; });
  };
  if (cds.length || lines.length) { tick(); setInterval(tick, 1000); }

  // Strip of edits at the top: copy the clips once so the loop is seamless.
  var track = document.querySelector('#reels .track');
  if (track && !still) {
    Array.prototype.slice.call(track.children).forEach(function (f) {
      var c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c);
    });
  }

  // Videos play only while they are on screen.
  var vids = document.querySelectorAll('video');
  vids.forEach(function (v) { v.muted = true; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
        else e.target.pause();
      });
    }, { rootMargin: '200px' });
    vids.forEach(function (v) { io.observe(v); });
  } else {
    vids.forEach(function (v) { v.autoplay = true; v.preload = 'auto'; });
  }

  // The bar with the price and countdown shows once the first buy button is off screen
  // (and hides again over the buy card, which has its own button).
  var bar = document.getElementById('bar');
  var heroBtn = document.querySelector('.hero a[data-buy]');
  var buyCard = document.getElementById('buy');
  if (bar && heroBtn && 'IntersectionObserver' in window) {
    var heroGone = false, atBuy = false;
    var setBar = function () {
      var on = heroGone && !atBuy;
      bar.classList.toggle('on', on);
      bar.setAttribute('aria-hidden', on ? 'false' : 'true');
      bar.querySelector('a').tabIndex = on ? 0 : -1;
    };
    new IntersectionObserver(function (en) { heroGone = !en[0].isIntersecting && en[0].boundingClientRect.top < 0; setBar(); }).observe(heroBtn);
    if (buyCard) new IntersectionObserver(function (en) { atBuy = en[0].isIntersecting; setBar(); }, { threshold: 0.25 }).observe(buyCard);
  }

  // Motion: cards rise into place one after another as they come on screen. Anything already
  // scrolled past shows at once, so a fast flick never leaves a card hidden.
  if (!still && window.requestAnimationFrame) {
    var pending = [];
    ['.duo > .duo-card', '.fmts > .fmt', '.team > .tm', '.nums > div', '.stats > div', '.wall > figure', '.costs > .cost', '.gets > .gt', '.steps > .stp', '.apps'].forEach(function (sel) {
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

  // The 3 steps: each mockup plays its little scene on a loop once it's on screen.
  // [data-t] = when (ms) that piece appears; [data-off] = when it goes away again.
  var mocks = document.querySelectorAll('.mock');
  if (mocks.length && !still && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-mock');
    var play = function (m) {
      var items = m.querySelectorAll('[data-t]');
      items.forEach(function (el) { el.classList.remove('on', 'off'); });
      items.forEach(function (el) {
        setTimeout(function () { el.classList.add('on'); }, +el.getAttribute('data-t'));
        if (el.hasAttribute('data-off')) setTimeout(function () { el.classList.add('off'); }, +el.getAttribute('data-off'));
      });
    };
    var started = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var m = e.target;
        started.unobserve(m);
        play(m);
        setInterval(function () { play(m); }, +m.getAttribute('data-cycle') || 7600);
      });
    }, { threshold: 0.35 });
    mocks.forEach(function (m) { started.observe(m); });
  }
})();
