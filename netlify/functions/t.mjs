// Page tracking for the GBN AI pages (/ai and /ai/checkout), saved in this
// site's own Netlify Blobs store "gbn-stats". No account elsewhere, no cookies,
// no names, emails or IP addresses: only what happened, where the visit came
// from, and a random id per browser so visitors can be counted once.
//
// The page script (ai/track.js) posts small events here:
//   view   a page was opened                    (p = ai | how | checkout)
//   time   seconds the page was on screen       (n), one per page view (id)
//   play   tapped "sound" or the video arrows   (x = sound | next | prev)
//   buy    clicked a buy button on /ai          (x = editor | outreach | ...)
//   pay    clicked through to Stripe            (x = gbn-179 | cart-134 | ...)
// Everything lives in the blob key, so the stats page only has to list keys:
//   <ET day>/<event>/<page>/<source>/<visitor>/<extra>/<time>-<rand>
// ("time" uses <view id>/<seconds> instead, and the stats page keeps the max).
// The stats page is netlify/functions/stats.mjs.

import { getStore } from '../lib/netlify-blobs.mjs';

const EVENTS = new Set(['view', 'time', 'play', 'buy', 'pay', 'seen']); // seen = scrolled to the buy card (Dec 19)
const PAGES = new Set(['ai', 'how', 'checkout']); // how = page 2 of the two-page flow (Dec 12)
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|curl|wget|python|node-fetch|go-http|axios/i;

// Only plain characters go into keys.
const part = (v, n, fallback = '-') => {
  const s = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, n);
  return s || fallback;
};
const etDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export default async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 });
  // Only the live site counts: preview links (deploy-preview-…netlify.app) share this store.
  if (!/(^|\.)vocreativeco\.com$/.test(new URL(req.url).hostname)) return new Response(null, { status: 204 });
  if (BOTS.test(req.headers.get('user-agent') || '')) return new Response(null, { status: 204 });

  let d;
  try {
    d = JSON.parse((await req.text()).slice(0, 1500));
  } catch (e) {
    return new Response('bad json', { status: 400 });
  }
  if (!d || !EVENTS.has(d.e) || !PAGES.has(d.p)) return new Response('bad event', { status: 400 });

  const now = new Date();
  const day = etDay(now);
  const base = [day, d.e, d.p, part(d.s, 30, 'direct'), part(d.v, 16)];
  let key;
  if (d.e === 'time') {
    const secs = Math.max(0, Math.min(1800, Math.round(Number(d.n) || 0)));
    key = [...base, part(d.id, 16), String(secs)].join('/');
  } else {
    key = [...base, part(d.x, 24), `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`].join('/');
  }

  try {
    await getStore('gbn-stats').set(key, '');
  } catch (err) {
    console.error('stats write failed:', err.message);
    return new Response(null, { status: 204 }); // never bother the visitor
  }
  return new Response(null, { status: 204 });
};

export const config = { path: '/api/t' };
