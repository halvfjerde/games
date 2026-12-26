/*
 * 칩 — 인터넷 없이도 열리게 하는 일꾼.
 * 글꼴은 담아 둔 것부터, 나머지는 새것부터 (받지 못하거나 늦으면 담아 둔 것). 그래서 고친 것이 늦게 보이는 일은 없다.
 */
const CACHE = 'chips-3';
const CORE = ['./', 'style.css', 'ui.js', 'engine.js', 'art.js', 'plate.js', 'app.webmanifest', 'app.ja.webmanifest', 'icons/192.png', '../common.css', '../lang.js', '../games.js', '../shell.js', '../kit.js'];
const SLOW = 2500;   // 이만큼 기다려도 오지 않으면 담아 둔 것을 쓴다

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('chips-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const isFont = (u) => /\.woff2?(\?|$)/.test(u);
const keep = (req, res) => {
  if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
  return res;
};
const kept = (req) => caches.match(req, { ignoreSearch: new URL(req.url).origin === self.location.origin });

async function fresh(req) {
  const net = fetch(req).then((res) => keep(req, res));
  const old = await kept(req);
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => old), new Promise((r) => setTimeout(() => r(old), SLOW))]);
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  e.respondWith(isFont(req.url) ? kept(req).then((x) => x || fetch(req).then((res) => keep(req, res))) : fresh(req));
});

/** 일꾼이 서기 전에 화면이 받은 것들 */
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(e.data.filter((u) => /^https?:/.test(u)).map(async (u) => {
    if (await c.match(u)) return;
    const res = await fetch(u, { mode: 'cors' }).catch(() => fetch(u, { mode: 'no-cors' })).catch(() => null);
    if (res && (res.ok || res.type === 'opaque')) await c.put(u, res);
  }))));
});
