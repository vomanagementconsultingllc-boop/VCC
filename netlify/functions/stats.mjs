// Private stats page for the GBN AI pages: https://vocreativeco.com/ai/stats?k=<key>
// Reads the events that netlify/functions/t.mjs saved in this site's Netlify
// Blobs store "gbn-stats" and shows visits, where they came from, time on page,
// video taps, buy clicks and clicks through to Stripe. Paid orders are in Stripe.
// The key isn't stored here, only its SHA-256, so the public repo doesn't reveal it.

import { createHash } from 'node:crypto';
import { getStore } from '../lib/netlify-blobs.mjs';

const KEY_SHA256 = '5c8bd063cecaee3fa200de46157033a96c122b0a5497e5747daa8506b03f991b';
const TZ = 'America/New_York';
const DAYS = 30;
const IGNORE_SOURCES = new Set(['claude-test']); // test events from setup

const etDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
const secs = (n) => (n == null ? '–' : n < 60 ? `${Math.round(n)}s` : `${Math.floor(n / 60)}m ${String(Math.round(n % 60)).padStart(2, '0')}s`);
const SOURCE_NAMES = { ig: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok', facebook: 'Facebook', x: 'X', linkedin: 'LinkedIn', google: 'Google', discord: 'Discord', direct: 'Direct / typed in', site: 'Your own site', email: 'Email', 'free-video': 'Free video page' };
const sourceName = (s) => SOURCE_NAMES[s] || s;
const BUY_NAMES = { how: '"See how I did it" (to page 2)', editor: 'AI Video Editor', outreach: 'AI Outreach System', researcher: 'Viral Video Researcher', social: 'Social Media Manager' };

function parse(key) {
  const [day, e, p, s, v, x, last] = key.split('/');
  if (!last || IGNORE_SOURCES.has(s)) return null;
  return e === 'time' ? { day, e, p, s, v, id: x, n: Number(last) || 0 } : { day, e, p, s, v, x };
}

// Numbers for one set of events.
function summarize(events) {
  const uniq = (list) => new Set(list.map((r) => r.v)).size;
  const views = events.filter((r) => r.e === 'view' && r.p === 'ai');
  const times = new Map(); // view id -> longest time seen
  events.filter((r) => r.e === 'time' && r.p === 'ai').forEach((r) => times.set(r.id, Math.max(times.get(r.id) || 0, r.n)));
  const t = [...times.values()].sort((a, b) => a - b);
  const play = events.filter((r) => r.e === 'play' && r.p === 'ai');
  const buy = events.filter((r) => r.e === 'buy');
  const checkout = events.filter((r) => r.e === 'view' && (r.p === 'how' || r.p === 'checkout')); // page 2 (or the old checkout page)
  const pay = events.filter((r) => r.e === 'pay');
  return {
    visitors: uniq(views),
    views: views.length,
    avgTime: t.length ? t.reduce((n, x) => n + x, 0) / t.length : null,
    medianTime: t.length ? t[Math.floor(t.length / 2)] : null,
    stayed30: t.filter((x) => x >= 30).length,
    timed: t.length,
    soundTaps: play.filter((r) => r.x === 'sound').length,
    soundVisitors: uniq(play.filter((r) => r.x === 'sound')),
    arrowTaps: play.filter((r) => r.x === 'next' || r.x === 'prev').length,
    buyClicks: buy.length,
    buyVisitors: uniq(buy),
    buyBy: buy.reduce((m, r) => ((m[r.x] = (m[r.x] || 0) + 1), m), {}),
    checkoutVisitors: uniq(checkout),
    payClicks: pay.length,
    payVisitors: uniq(pay),
    payGbn: pay.filter((r) => r.x === 'gbn-179').length,
    payGbn97: pay.filter((r) => r.x === 'gbn-97').length,
    payGbn197: pay.filter((r) => r.x === 'gbn-197').length,
    priceVisitors: uniq(events.filter((r) => r.e === 'seen' && r.x === 'price')),
    payBy: pay.reduce((m, r) => ((m[r.x] = (m[r.x] || 0) + 1), m), {}),
  };
}

function page(body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>GBN AI stats</title>
<style>
  :root { --ink:#0A0A0A; --muted:#5E5E5E; --line:#E6E6E6; --soft:#F4F4F4; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; color: var(--ink); font: 16px/1.45 -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
  main { max-width: 900px; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { margin: 0 0 4px; font-size: 28px; } h2 { margin: 32px 0 10px; font-size: 19px; }
  .sub { margin: 0 0 18px; color: var(--muted); font-size: 14px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .tile { padding: 14px; border: 1px solid var(--line); border-radius: 14px; }
  .tile b { display: block; font-size: 26px; line-height: 1.1; } .tile span { color: var(--muted); font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 14.5px; }
  th, td { padding: 9px 8px; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; white-space: normal; min-width: 170px; }
  .wrap table { min-width: 560px; }
  th { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
  .wrap { overflow-x: auto; }
  .funnel div { display: flex; align-items: center; gap: 10px; margin: 6px 0; font-size: 15px; }
  .funnel i { display: block; height: 22px; border-radius: 6px; background: #15803D; min-width: 4px; }
  .note { margin-top: 26px; color: var(--muted); font-size: 13px; }
</style></head><body><main>${body}</main></body></html>`;
}

export default async (req) => {
  const k = new URL(req.url).searchParams.get('k') || '';
  if (createHash('sha256').update(k).digest('hex') !== KEY_SHA256) {
    return new Response(page('<h1>Not found</h1>'), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } });
  }

  const store = getStore('gbn-stats');
  const now = new Date();
  const days = [];
  for (let i = 0; i < DAYS; i++) days.push(etDay(new Date(now.getTime() - i * 86400000)));
  const uniqueDays = [...new Set(days)];
  const lists = await Promise.all(uniqueDays.map((d) => store.list({ prefix: `${d}/` }).then((r) => r.blobs.map((b) => b.key)).catch(() => [])));
  const events = lists.flat().map(parse).filter(Boolean);

  const today = uniqueDays[0];
  const week = new Set(uniqueDays.slice(0, 7));
  const sToday = summarize(events.filter((r) => r.day === today));
  const sWeek = summarize(events.filter((r) => week.has(r.day)));
  const sMonth = summarize(events);

  const row = (label, f) => `<tr><td>${label}</td><td>${f(sToday)}</td><td>${f(sWeek)}</td><td>${f(sMonth)}</td></tr>`;
  const overview = `<div class="wrap"><table><tr><th></th><th>Today</th><th>7 days</th><th>30 days</th></tr>
    ${row('People who visited /ai', (s) => s.visitors)}
    ${row('Page views', (s) => s.views)}
    ${row('Average time on the page', (s) => secs(s.avgTime))}
    ${row('Stayed 30 seconds or more', (s) => `${s.stayed30} (${pct(s.stayed30, s.timed)})`)}
    ${row('Tapped "sound" on a video', (s) => `${s.soundTaps} (${people(s.soundVisitors)})`)}
    ${row('Tapped the video arrows', (s) => s.arrowTaps)}
    ${row('Scrolled to the price', (s) => s.priceVisitors)}
    ${row('Tapped "See how I did it" (old 2-page version)', (s) => `${s.buyClicks} (${people(s.buyVisitors)})`)}
    ${row('Opened page 2 (old 2-page version)', (s) => s.checkoutVisitors)}
    ${row('Clicked through to Stripe', (s) => `${s.payClicks} (${people(s.payVisitors)})`)}
    ${row('&nbsp;&nbsp;of those, $197 for everything', (s) => s.payGbn197)}
    ${row('&nbsp;&nbsp;of those, $97 for everything', (s) => s.payGbn97)}
    ${row('&nbsp;&nbsp;of those, GBN AI ($179)', (s) => s.payGbn)}
  </table></div>`;

  // Funnel, last 7 days (people)
  const steps = [['Visited /ai', sWeek.visitors], ['Scrolled to the price', sWeek.priceVisitors], ['Clicked through to Stripe', sWeek.payVisitors]];
  const top = Math.max(1, steps[0][1]);
  const funnel = `<div class="funnel">${steps.map(([l, n]) => `<div><i style="width:${Math.max(1, (n / top) * 60)}%"></i><span><b>${n}</b> ${l}${l === 'Visited /ai' ? '' : ` (${pct(n, steps[0][1])})`}</span></div>`).join('')}</div>`;

  // By source, last 30 days
  const sources = [...new Set(events.filter((r) => r.e === 'view' && r.p === 'ai').map((r) => r.s))];
  const bySource = sources.map((s) => ({ s, ...summarize(events.filter((r) => r.s === s)) })).sort((a, b) => b.visitors - a.visitors);
  const sourceTable = bySource.length
    ? `<div class="wrap"><table><tr><th>Source</th><th>People</th><th>Avg time</th><th>Clicked buy</th><th>To Stripe</th></tr>
      ${bySource.map((r) => `<tr><td>${esc(sourceName(r.s))}</td><td>${r.visitors}</td><td>${secs(r.avgTime)}</td><td>${r.buyVisitors}</td><td>${r.payVisitors}</td></tr>`).join('')}</table></div>`
    : '<p class="sub">No visits yet.</p>';

  // Which buy buttons, and what they clicked through to Stripe for (30 days)
  const buyRows = Object.entries(sMonth.buyBy).sort((a, b) => b[1] - a[1]).map(([x, n]) => `<tr><td>${esc(BUY_NAMES[x] || x)}</td><td>${n}</td></tr>`).join('');
  const payRows = Object.entries(sMonth.payBy).sort((a, b) => b[1] - a[1]).map(([x, n]) => {
    const [kind, amt] = x.split('-');
    return `<tr><td>${kind === 'gbn' ? (amt === '197' ? 'Everything, $197' : amt === '97' ? 'Everything, $97' : 'GBN AI, $179') : `Order of $${esc(amt)}`}</td><td>${n}</td></tr>`;
  }).join('');

  // Daily, last 14 days
  const daily = uniqueDays.slice(0, 14).map((d) => ({ d, ...summarize(events.filter((r) => r.day === d)) }));
  const dailyTable = `<div class="wrap"><table><tr><th>Day</th><th>People</th><th>Avg time</th><th>Clicked buy</th><th>Checkout</th><th>To Stripe</th></tr>
    ${daily.map((r) => `<tr><td>${new Date(`${r.d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}</td><td>${r.visitors}</td><td>${secs(r.avgTime)}</td><td>${r.buyVisitors}</td><td>${r.checkoutVisitors}</td><td>${r.payVisitors}</td></tr>`).join('')}</table></div>`;

  const body = `<h1>GBN AI stats</h1>
  <p class="sub">vocreativeco.com/ai and its checkout. Updated ${esc(now.toLocaleString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))} ET. Refresh to update.</p>
  <h2>Overview</h2>${overview}
  <h2>Last 7 days, step by step</h2>${funnel}
  <h2>Where visitors came from (30 days)</h2>${sourceTable}
  <h2>Buy buttons clicked (30 days)</h2>${buyRows ? `<div class="wrap"><table>${buyRows}</table></div>` : '<p class="sub">None yet.</p>'}
  <h2>Clicked through to Stripe for (30 days)</h2>${payRows ? `<div class="wrap"><table>${payRows}</table></div>` : '<p class="sub">None yet.</p>'}
  <h2>Day by day</h2>${dailyTable}
  <p class="note">"People" counts each browser once. Bots aren't counted, and neither is anyone who blocks storage or scripts. Clicks to Stripe aren't sales: paid orders are in your Stripe dashboard. Days are Eastern time.</p>`;

  return new Response(page(body), {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
  });
};

export const config = { path: '/ai/stats' };
