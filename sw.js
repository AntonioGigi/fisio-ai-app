// Tiene sul telefono i file grandi: dalla seconda volta Fisio si apre senza riscaricarli, anche senza rete.
const BUILD = "1798307240";   // cambiato a ogni pubblicazione
// lo stesso indirizzo può ospitare altri siti: si toccano solo i propri file, e quelli lasciati dalle versioni precedenti
const OLD = /^(f14-|prova-|app-\d+$|riconoscimento-1$|voce$)/;
const MINE = "fisio-", APP = MINE + "app-" + BUILD, BIG = MINE + "riconoscimento-1", VOICE = MINE + "voce-" + BUILD;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (OLD.test(k) || k.startsWith(MINE) && ![APP, BIG, VOICE].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const big = /\/(vendor|models)\//.test(u.pathname), voice = /\/voce\/.*\.mp3$/.test(u.pathname);
  // i file in _framework hanno un codice nel nome che cambia con il contenuto, tranne dotnet.js
  const fixed = big || voice || /\/_framework\/.+\.[a-z0-9]{10}\.\w+$/.test(u.pathname);
  const name = big ? BIG : voice ? VOICE : APP;
  e.respondWith((async () => {
    const c = await caches.open(name);
    if (fixed) { const hit = await c.match(e.request.url); if (hit) return hit; }
    try {
      const r = await fetch(e.request, fixed ? {} : { cache: "no-cache" });
      if (r.ok && r.status === 200) e.waitUntil(c.put(e.request.url.split("?prova")[0], r.clone()).catch(() => {}));
      return r;
    } catch (err) { const old = await c.match(e.request.url, { ignoreSearch: true }); if (old) return old; throw err; }
  })());
});
