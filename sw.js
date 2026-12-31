self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', event => {
  let payload = {
    title: 'TODO',
    body: '¿Realizaste tu actividad pendiente?',
    itemType: 'habit',
    itemId: '',
    date: ''
  };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch (e) {}

  const options = {
    body: payload.body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [180, 80, 180],
    requireInteraction: true,
    tag: `${payload.itemType}_${payload.itemId}_${payload.date}`,
    data: payload,
    actions: [
      { action: 'yes', title: 'Sí, la hice ✓' },
      { action: 'no', title: 'No todavía' }
    ]
  };

  event.waitUntil(self.registration.showNotification(payload.title || 'TODO', options));
});

self.addEventListener('notificationclick', event => {
  const data = event.notification.data || {};
  event.notification.close();

  if (event.action === 'yes') {
    event.waitUntil(
      fetch('/api/mark-done', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemType: data.itemType,
          itemId: data.itemId,
          meal: data.meal || '',
          date: data.date
        })
      }).catch(() => {})
    );
    return;
  }

  if (event.action === 'no') {
    return;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});
