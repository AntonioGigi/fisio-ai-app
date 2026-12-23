// Toglie la copia della versione precedente rimasta sul dispositivo e si disattiva: l'app attuale, in demo/, ha il suo.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(app-\d+|riconoscimento-1|voce)$/.test(k)) await caches.delete(k);
  await self.registration.unregister();
})()));
