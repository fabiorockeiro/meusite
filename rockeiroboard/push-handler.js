/* RockeiroBoard Web Push handler. Kept dependency-free for broad PWA support. */
self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() }; }
  const notification = payload.notification || payload;
  const scopeUrl = new URL(self.registration.scope);
  event.waitUntil(self.registration.showNotification(notification.title || "RockeiroBoard", {
    body: notification.body || "Você tem uma tarefa pedindo atenção.",
    icon: new URL("icons/app-icon-192.png", scopeUrl).href,
    badge: new URL("icons/app-icon-192.png", scopeUrl).href,
    tag: notification.tag || payload.id || "rockeiroboard-reminder",
    data: { url: notification.navigate || notification.url || self.registration.scope, notificationId: payload.id },
    renotify: false
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawTarget = event.notification.data?.url;
  const target = rawTarget
    ? new URL(rawTarget.replace(/^\//, ""), self.registration.scope).href
    : self.registration.scope;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    const existing = clients.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) return existing.focus().then((client) => client.navigate(target));
    return self.clients.openWindow(target);
  }));
});
