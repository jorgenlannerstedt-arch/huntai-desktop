// Mobile Service Worker for Offline Hunting App
// Bulletproof offline functionality to address competitor app complaints

const CACHE_NAME = 'huntbase-mobile-v1';
const OFFLINE_URLS = [
  '/mobile',
  '/mobile-app',
  '/offline.html'
];

// Essential assets for offline functionality
const CACHE_ASSETS = [
  '/mobile',
  '/assets/Figma/mobsplash.jpg',
  '/assets/Figma/Huntbase_logo_vert.svg',
  '/assets/Figma/google-color-svgrepo-com.svg'
];

// Install event - cache essential resources
self.addEventListener('install', (event) => {
  console.log('Mobile Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching essential mobile assets...');
        return cache.addAll(CACHE_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Mobile Service Worker activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', (event) => {
  const { request } = event;
  
  // Handle mobile app requests
  if (request.url.includes('/mobile') || request.url.includes('/api/auth/mobile-login')) {
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          // Return cached version if available
          if (cachedResponse) {
            return cachedResponse;
          }
          
          // Try to fetch from network
          return fetch(request)
            .then((networkResponse) => {
              // Cache successful responses
              if (networkResponse.status === 200) {
                const responseClone = networkResponse.clone();
                caches.open(CACHE_NAME)
                  .then((cache) => {
                    cache.put(request, responseClone);
                  });
              }
              return networkResponse;
            })
            .catch(() => {
              // Return offline page if network fails
              if (request.destination === 'document') {
                return caches.match('/mobile');
              }
              // Return basic offline response for API calls
              return new Response(
                JSON.stringify({ offline: true, error: 'Ingen internetanslutning' }),
                {
                  status: 503,
                  headers: { 'Content-Type': 'application/json' }
                }
              );
            });
        })
    );
  }
  
  // Handle asset requests (images, CSS, JS)
  if (request.destination === 'image' || request.destination === 'style' || request.destination === 'script') {
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          return cachedResponse || fetch(request);
        })
    );
  }
});

// Background sync for when connectivity returns
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag);
  
  if (event.tag === 'sync-hunt-data') {
    event.waitUntil(syncHuntData());
  }
});

// Sync cached hunt data when connectivity returns
async function syncHuntData() {
  try {
    const cache = await caches.open(CACHE_NAME);
    const cachedData = await cache.match('/cached-hunt-data');
    
    if (cachedData) {
      const data = await cachedData.json();
      
      // Send cached data to server
      const response = await fetch('/api/sync-hunt-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        console.log('Hunt data synchronized successfully');
        await cache.delete('/cached-hunt-data');
      }
    }
  } catch (error) {
    console.error('Failed to sync hunt data:', error);
  }
}

// Push notifications for hunt updates
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    
    const options = {
      body: data.body,
      icon: '/assets/Figma/Huntbase_logo_vert.svg',
      badge: '/assets/Figma/Huntbase_logo_vert.svg',
      data: data.data,
      actions: [
        {
          action: 'view',
          title: 'Visa'
        },
        {
          action: 'dismiss',
          title: 'Stäng'
        }
      ]
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  if (event.action === 'view') {
    event.waitUntil(
      clients.openWindow('/mobile?hunt=' + event.notification.data.huntId)
    );
  }
});