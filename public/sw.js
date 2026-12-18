const CACHE_NAME = 'ah-shell-v1';

const SHELL_ROUTES = [
  '/',
  '/profile',
  '/board',
  '/presence',
  '/skills',
  '/skills/calligraphy',
  '/skills/quranic-arabic',
  '/skills/workout',
  '/skills/culinary',
  '/skills/painting-sketching',
];

const PRECACHE_ASSETS = [
  ...SHELL_ROUTES,
  '/sounds/stopwatch-tick.mp3',
  '/manifest.webmanifest',
  '/icon.svg',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/offline.html',
];

const STATIC_EXT_RE = /\.(?:js|css|woff2?|ttf|otf|png|jpg|jpeg|webp|svg|ico|mp3|wav)$/i;

function isBypassedRequest(request, url) {
  if (request.method !== 'GET') return true;
  if (url.origin !== self.location.origin) return true;
  if (url.pathname.startsWith('/api/')) return true;
  if (
    url.hostname.includes('supabase.co') ||
    url.pathname.startsWith('/auth/v1/') ||
    url.pathname.startsWith('/rest/v1/') ||
    url.pathname.startsWith('/storage/v1/')
  ) {
    return true;
  }
  return false;
}

function isStaticAsset(url) {
  if (url.pathname.startsWith('/_next/static/')) return true;
  if (url.pathname.startsWith('/sounds/')) return true;
  if (url.pathname.startsWith('/icons/')) return true;
  if (url.pathname === '/manifest.webmanifest') return true;
  return STATIC_EXT_RE.test(url.pathname);
}

function isRscRequest(request, url) {
  return request.headers.get('RSC') === '1' || url.searchParams.has('_rsc');
}

function getNormalizedRscKey(url) {
  return `${url.origin}${url.pathname}?_rsc=cached`;
}

async function safeCachePut(cache, key, response) {
  if (!response || !response.ok || response.type === 'opaque') return;
  try {
    await cache.put(key, response.clone());
  } catch {
    // Ignore storage quota or opaque response errors
  }
}

async function precacheResilient(cache, urls) {
  await Promise.allSettled(
    urls.map(async (path) => {
      try {
        const res = await fetch(path, { cache: 'reload' });
        await safeCachePut(cache, path, res);
      } catch {
        // Ignore single-asset precache failures so install completes
      }
    })
  );
}

async function prewarmShellRoutes() {
  const cache = await caches.open(CACHE_NAME);
  await precacheResilient(cache, PRECACHE_ASSETS);

  await Promise.allSettled(
    SHELL_ROUTES.map(async (route) => {
      try {
        const rscKey = `${self.location.origin}${route}?_rsc=cached`;
        const res = await fetch(route, {
          headers: { RSC: '1' },
        });
        await safeCachePut(cache, rscKey, res);
      } catch {
        // Best-effort background RSC warming
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => precacheResilient(cache, PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PREWARM_SHELL') {
    event.waitUntil(prewarmShellRoutes());
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (isBypassedRequest(request, url)) {
    return;
  }

  // 1. Cache-First for Next.js static bundles, audio, icons, fonts, media
  if (isStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached =
          (await cache.match(request)) || (await cache.match(url.pathname));
        if (cached) {
          return cached;
        }
        try {
          const response = await fetch(request);
          await safeCachePut(cache, request, response);
          return response;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })()
    );
    return;
  }

  // 2. Network-First with Cache Fallback for RSC client navigation payloads
  if (isRscRequest(request, url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const normalizedKey = getNormalizedRscKey(url);
        try {
          const response = await fetch(request);
          await safeCachePut(cache, request, response);
          await safeCachePut(cache, normalizedKey, response);
          return response;
        } catch {
          const fallback =
            (await cache.match(request)) || (await cache.match(normalizedKey));
          if (fallback) return fallback;
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })()
    );
    return;
  }

  // 3. Network-First with Cache Fallback for same-origin page navigations
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const response = await fetch(request);
          await safeCachePut(cache, request, response);
          await safeCachePut(cache, url.pathname, response);
          return response;
        } catch {
          return (
            (await cache.match(request)) ||
            (await cache.match(url.pathname)) ||
            (await cache.match('/')) ||
            (await cache.match('/offline.html')) ||
            new Response('Offline', {
              status: 503,
              headers: { 'Content-Type': 'text/plain' },
            })
          );
        }
      })()
    );
    return;
  }
});
