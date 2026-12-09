// Service worker mínimo de Mía Nova.
// No guarda datos de clientas en el dispositivo: todo se pide siempre al servidor.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
