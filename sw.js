// ============================================
// SERVICE WORKER — OFLAYN REJIM
// KV Ijara Tizimi (6 sahifa)
// ============================================

const CACHE_NAME = 'kv-ijara-v1';

// Keshga olinadigan fayllar
const STATIC_FILES = [
  'index.html',
  'index.css',
  'index.js',
  'ijarachi.html',
  'ijarachi.css',
  'ijarachi.js',
  'xarajat.html',
  'xarajat.css',
  'xarajat.js',
  'hisobot.html',
  'hisobot.css',
  'hisobot.js',
  'navbatchi.html',
  'navbatchi.css',
  'navbatchi.js',
  'sms.html',
  'sms.css',
  'sms.js',
  'style.css',
  'config.js',
  'theme.js',
  'manifest.json',
  'icon-192.png',
  'icon-512.png'
];

// CDN kutubxonalar (ixtiyoriy — birinchi yuklashda keshlanadi)
const CDN_FILES = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
];

// ---------- INSTALL ----------

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_FILES).catch(err => {
        console.warn('Ba\'zi fayllar keshlanmadi:', err);
      });
    })
  );
  self.skipWaiting();
});

// ---------- ACTIVATE ----------

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ---------- FETCH ----------

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Supabase API — har doim tarmoqdan (keshlamaymiz)
  if (url.hostname.includes('supabase.co')) {
    return;
  }

  // Faqat GET so'rovlarini keshlaymiz
  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;

      return fetch(e.request).then(response => {
        // Muvaffaqiyatli javobni keshlash (CDN kutubxonalar va statik fayllar)
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() => {
        // Oflayn va keshda yo'q — navigatsiya bo'lsa index.html
        if (e.request.mode === 'navigate') {
          return caches.match('index.html');
        }
        return new Response('Oflayn rejim', {
          status: 503,
          statusText: 'Offline'
        });
      });
    })
  );
});

// ---------- BACKGROUND SYNC (ixtiyoriy) ----------

self.addEventListener('sync', e => {
  if (e.tag === 'sync-data') {
    console.log('Background sync:', e.tag);
  }
});