// Simple, private tracking for /ai and /ai/checkout (Nathan, Dec 11, 2026).
// Dec 19: /ai is one long page again (/ai/how now redirects to it).
// Sends small events to /api/t (netlify/functions/t.mjs), which saves them on
// this site's own Netlify storage. No cookies; no names, emails or IPs. A random
// id in this browser lets the stats count each visitor once.
// Stats page: /ai/stats?k=<key> (netlify/functions/stats.mjs).
(function () {
  'use strict';
  var ENDPOINT = '/api/t';
  var page = /^\/ai\/checkout/.test(location.pathname) ? 'checkout' : /^\/ai\/how/.test(location.pathname) ? 'how' : 'ai';
  var GBN_LINKS = ['6oU3cxgAV2Ry2Dbg2Y9fW0Q', 'fZucN73O91Nu1z75ok9fW0I']; // the $179 GBN AI links
  var GBN_97 = '14A5kF1G1eAggu1dUQ9fW1p'; // the $97 everything link (Dec 12)
  var GBN_197 = '9B67sNckFcs8dhP9EA9fW1q'; // the $197 everything link (Dec 19)

  var rand = function () { return Math.random().toString(36).slice(2, 12); };
  var get = function (store, k) { try { return window[store].getItem(k); } catch (e) { return null; } };
  var put = function (store, k, v) { try { window[store].setItem(k, v); } catch (e) { /* storage blocked */ } };

  var visitor = get('localStorage', 'gbn_vid');
  if (!visitor) { visitor = rand(); put('localStorage', 'gbn_vid', visitor); }
  var view = rand();

  // Where the visit came from: ?src= / utm_source first, then the referring site.
  function fromReferrer() {
    var r = document.referrer;
    if (!r) return 'direct';
    try {
      var h = new URL(r).hostname.replace(/^www\./, '');
      if (h === location.hostname.replace(/^www\./, '')) return 'site';
      if (/(^|\.)instagram\.com$/.test(h)) return 'ig';
      if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(h)) return 'youtube';
      if (/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
      if (/(^|\.)facebook\.com$|(^|\.)fb\.me$/.test(h)) return 'facebook';
      if (/(^|\.)t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/.test(h)) return 'x';
      if (/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/.test(h)) return 'linkedin';
      if (/(^|\.)google\./.test(h)) return 'google';
      if (/(^|\.)discord(app)?\.com$|(^|\.)discord\.gg$/.test(h)) return 'discord';
      return h;
    } catch (e) { return 'other'; }
  }
  var q = new URLSearchParams(location.search);
  var src = (q.get('src') || q.get('utm_source') || '').toLowerCase();
  if (!src && page !== 'ai') src = get('sessionStorage', 'gbn_src') || '';
  if (!src) src = fromReferrer();
  src = src.replace(/[^a-z0-9._-]/g, '').slice(0, 30) || 'direct';
  if (page === 'ai') put('sessionStorage', 'gbn_src', src);

  function send(e, extra) {
    var data = { e: e, p: page, s: src, v: visitor };
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) data[k] = extra[k];
    var body = JSON.stringify(data);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return;
    } catch (err) { /* fall through */ }
    try { fetch(ENDPOINT, { method: 'POST', body: body, keepalive: true }); } catch (err) { /* ignore */ }
  }

  send('view', {});

  // Time on page: only while the page is actually on screen. Phones don't always
  // send anything as a page closes, so the time is also saved at a few
  // milestones and when they click through. The stats keep the longest one.
  var shown = 0, since = document.visibilityState === 'visible' ? Date.now() : 0, lastSent = -1;
  var onScreen = function () { return Math.round((shown + (since ? Date.now() - since : 0)) / 1000); };
  function flushTime() {
    var secs = onScreen();
    if (secs > 0 && secs !== lastSent) { lastSent = secs; send('time', { id: view, n: secs }); }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (since) { shown += Date.now() - since; since = 0; } flushTime(); }
    else since = Date.now();
  });
  window.addEventListener('pagehide', flushTime);
  var milestones = [10, 30, 60, 120, 300];
  var timer = setInterval(function () {
    if (!milestones.length) return clearInterval(timer);
    if (onScreen() >= milestones[0]) { milestones.shift(); flushTime(); }
  }, 2000);

  // Clicks. Listened for after the page's own handlers, so a click the page
  // stops (like "Continue" opening the GBN AI popup) isn't counted as leaving.
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('.sound')) return send('play', { x: 'sound' });
    if (t.closest('.arrow.next')) return send('play', { x: 'next' });
    if (t.closest('.arrow.prev')) return send('play', { x: 'prev' });
    var a = t.closest('a[href]');
    if (!a || ev.defaultPrevented) return;
    var href = a.getAttribute('href') || '';
    if (page === 'ai' && /\/ai\/how\//.test(href)) { // "See how I did it": page 1 -> page 2 (Dec 12)
      flushTime();
      return send('buy', { x: 'how' });
    }
    if (page === 'ai' && /(^|\/)checkout\//.test(href)) {
      var pick = 'editor';
      try { pick = new URL(a.href).searchParams.get('pick') || 'editor'; } catch (e) { /* keep editor */ }
      flushTime();
      return send('buy', { x: pick });
    }
    if (/buy\.stripe\.com/.test(href)) {
      var isGbn = GBN_LINKS.some(function (id) { return href.indexOf(id) >= 0; });
      var m = (a.textContent || '').replace(/,/g, '').match(/\$(\d+)/);
      flushTime();
      return send('pay', { x: href.indexOf(GBN_197) >= 0 ? 'gbn-197' : href.indexOf(GBN_97) >= 0 ? 'gbn-97' : isGbn ? 'gbn-179' : 'cart-' + (m ? m[1] : '0') });
    }
  });

  // Dec 19: count who scrolls far enough to see the buy card with the price (once per view).
  var buyCard = page === 'ai' && document.getElementById('buy');
  if (buyCard && 'IntersectionObserver' in window) {
    var seenIO = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      seenIO.disconnect();
      send('seen', { x: 'price' });
    }, { threshold: 0.3 });
    seenIO.observe(buyCard);
  }
})();
