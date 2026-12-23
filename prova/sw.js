// Versione precedente: si disattiva, l'app è all'indirizzo principale.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.registration.unregister()));
