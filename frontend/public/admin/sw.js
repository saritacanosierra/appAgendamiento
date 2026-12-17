/* Service worker del panel admin — avisos push de citas nuevas. */
self.addEventListener('install', (evento) => {
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(self.clients.claim());
});

self.addEventListener('push', (evento) => {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = { cuerpo: evento.data ? evento.data.text() : '' };
  }

  const titulo = datos.titulo || 'Nueva cita';
  const opciones = {
    body: datos.cuerpo || 'Tienes una cita nueva por revisar.',
    icon: '/pwa/admin-icon.svg',
    badge: '/pwa/admin-icon.svg',
    tag: datos.etiqueta || 'cita-nueva',
    renotify: true,
    data: {
      url: datos.url || '/admin/agenda',
    },
  };

  evento.waitUntil(self.registration.showNotification(titulo, opciones));
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = evento.notification?.data?.url || '/admin/agenda';

  evento.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const cliente of ventanas) {
      if ('focus' in cliente) {
        await cliente.focus();
        if ('navigate' in cliente) {
          await cliente.navigate(destino);
        }
        return;
      }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(destino);
    }
  })());
});
