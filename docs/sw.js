'use strict';

// Bump this on every release. The browser activates a new worker only after
// the last client using the old game closes, never in the middle of a shift.
const VERSION = '1.2.0';
const ROOT = self.registration.scope;
const PREFIX = 'hiyori-tea-shop::' + ROOT + '::';
const CACHE = PREFIX + VERSION;
const files = [
  './', 'manifest.webmanifest', 'game.css', 'rush.css', 'pwa.css',
  'base.js', 'glass.js', 'shift.js', 'rush.js', 'pwa.js', 'game.js',
  'icons/tea-192.png', 'icons/tea-512.png', 'icons/tea-maskable.png',
  'icons/apple-touch-icon.png', 'art/leaf.svg',
  'art/counter.webp', 'art/guests.webp', 'art/guests2.webp',
  'art/hands.webp', 'art/levels.webp', 'art/mix.webp',
  'art/night-mix.webp', 'art/night-portrait-mix.webp', 'art/night-tall.webp',
  'art/night-tea.webp', 'art/night.webp', 'art/portrait-mix.webp',
  'art/portrait-shop.webp', 'art/props.webp', 'art/tea.webp',
  'sounds/hiyori.mp3', 'sounds/rush.mp3', 'sounds/tea.mp3'
];
const urls = new Set(files.map(path => new URL(path, ROOT).href));
const indexURL = new URL('index.html', ROOT).href;

async function precache() {
  const cache = await caches.open(CACHE);
  // addAll is atomic, including the two full tracks (not partial audio ranges).
  await cache.addAll([...urls].map(url => new Request(url, {cache:'reload', mode:'same-origin'})));
}
self.addEventListener('install', event => event.waitUntil(precache()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

async function complete() {
  const cache = await caches.open(CACHE);
  const saved = new Set((await cache.keys()).map(r => r.url));
  return [...urls].every(url => saved.has(url));
}
self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || !['status', 'repair'].includes(event.data)) return;
  event.waitUntil((async () => {
    try {
      if (event.data === 'repair' && !await complete()) await precache();
      port.postMessage({version:VERSION, ready:await complete()});
    } catch {
      port.postMessage({version:VERSION, ready:false});
    }
  })());
});

// WebKit and Chromium request byte ranges even for local, looping music.
async function audioRange(response, header) {
  const parts = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!parts || !(parts[1] || parts[2])) return response;
  const blob = await response.blob();
  const size = blob.size;
  const start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]));
  const end = parts[1] && parts[2] ? Math.min(Number(parts[2]), size-1) : size-1;
  if (start > end || start >= size) {
    return new Response(null, {status:416, headers:{'Content-Range':'bytes */'+size}});
  }
  return new Response(blob.slice(start, end+1), {status:206, headers:{
    'Content-Type': blob.type || 'audio/mpeg',
    'Accept-Ranges': 'bytes',
    'Content-Length': String(end-start+1),
    'Content-Range': 'bytes '+start+'-'+end+'/'+size
  }});
}
async function serve(request, key) {
  let cached;
  try {
    const cache = await caches.open(CACHE);
    cached = await cache.match(key, {ignoreVary:true});
  } catch { /* Leave normal online play available if storage is blocked. */ }
  if (!cached) return fetch(request);
  const range = request.headers.get('Range');
  if (range && key.endsWith('.mp3')) return audioRange(cached, range);
  return cached;
}
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  url.hash = '';
  url.search = '';
  const key = url.href === indexURL ? ROOT : url.href;
  // Other Pages projects and unrelated resources must pass through untouched.
  if (urls.has(key)) event.respondWith(serve(req, key));
});
