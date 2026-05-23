/* =============================================
   SERVICE WORKER – 30-Day Transformation Tracker
   Strategy: Cache First with Network Fallback
   ============================================= */

const CACHE_NAME = 'transform30-v2';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icons/icon-72.png',
  './icons/icon-96.png',
  './icons/icon-128.png',
  './icons/icon-144.png',
  './icons/icon-152.png',
  './icons/icon-192.png',
  './icons/icon-384.png',
  './icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap'
];

// ─────────────────────────────────────────────
// INSTALL – Cache all assets
// ─────────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[SW] Caching assets...');
      // Cache local assets (required)
      const localAssets = ASSETS.filter(url => !url.startsWith('https://fonts.'));
      await cache.addAll(localAssets);

      // Cache fonts (optional — won't fail install if offline)
      try {
        const fontAssets = ASSETS.filter(url => url.startsWith('https://fonts.'));
        await cache.addAll(fontAssets);
      } catch(e) {
        console.log('[SW] Fonts not cached (offline install)', e);
      }

      return self.skipWaiting();
    })
  );
});

// ─────────────────────────────────────────────
// ACTIVATE – Clean old caches
// ─────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ─────────────────────────────────────────────
// FETCH – Cache first, network fallback
// ─────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Skip non-http(s) requests
  if (!url.protocol.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) {
        // Return cached, also update in background (stale-while-revalidate for non-local)
        if (!url.origin.includes(self.location.origin)) {
          return cached;
        }
        // For local assets: return cache but also fetch update
        fetchAndCache(event.request);
        return cached;
      }

      // Not in cache: fetch from network and cache it
      return fetchAndCache(event.request);
    }).catch(() => {
      // Offline fallback for navigation requests
      if (event.request.mode === 'navigate') {
        return caches.match('./index.html');
      }
      return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
    })
  );
});

async function fetchAndCache(request) {
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch(e) {
    // Network failed
    const cached = await caches.match(request);
    if (cached) return cached;
    throw e;
  }
}

// ─────────────────────────────────────────────
// PUSH NOTIFICATIONS (for future expansion)
// ─────────────────────────────────────────────
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || '🔥 30-Day Transformation';
  const options = {
    body: data.body || 'Time for your daily transformation tasks!',
    icon: './icons/icon-192.png',
    badge: './icons/icon-72.png',
    tag: 'daily-reminder',
    requireInteraction: false,
    data: { url: './' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      for (const client of windowClients) {
        if (client.url === url && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

// ─────────────────────────────────────────────
// PERIODIC BACKGROUND SYNC (Chrome Android)
// ─────────────────────────────────────────────
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'daily-reminder') {
    event.waitUntil(sendDailyReminder());
  }
});

async function sendDailyReminder() {
  await self.registration.showNotification('🔥 Time for your 30-Day Transformation tasks', {
    body: 'Keep building your discipline. Every day counts.',
    icon: './icons/icon-192.png',
    badge: './icons/icon-72.png',
    tag: 'daily-reminder'
  });
}
