// Copia sin conexión de Inicio. También guarda los módulos que Inicio usa de tus otras apps
// (…/semestre-app/js/calculos.js, …/finanzas-app/ledger.js…), para que las tarjetas abran sin internet.
const CACHE = "inicio-v0.25.0";
const ARCHIVOS = [
  "./", "index.html", "taller.html", "css/taller.css", "js/taller.js", "js/taller-modelo.js", "css/temas.css", "css/estilos.css", "css/gatitos.css",
  "css/fuentes-sobrio.css", "css/movimiento.css", "css/componentes.css", "js/apariencia.js", "js/movimiento.js",
  "fuentes/plus-jakarta-sans-latin-wght-normal.woff2", "fuentes/plus-jakarta-sans-latin-wght-italic.woff2",
  "fuentes/plus-jakarta-sans-latin-ext-wght-normal.woff2", "fuentes/plus-jakarta-sans-latin-ext-wght-italic.woff2",
  "js/app.js", "js/nucleo.js", "js/umbral.js", "js/fuentes.js", "js/registros.js", "js/escritura.js", "js/acciones.js", "js/buscador.js", "js/eco.js", "js/avisos.js", "js/pc.js",
  "js/tarjetas/semestre.js", "js/tarjetas/finanzas.js", "js/tarjetas/gym.js", "js/tarjetas/biblioteca.js", "js/tarjetas/notas.js", "js/tarjetas/viaje.js", "js/tarjetas/vigia.js", "js/tarjetas/alacena.js", "js/tarjetas/tesis.js", "js/tarjetas/pulso.js", "js/tarjetas/vineta.js", "js/tarjetas/rumbo.js", "js/tarjetas/dictamen.js", "js/tarjetas/instrumentos.js", "js/tarjetas/saber.js", "js/tarjetas/paideia.js", "js/tarjetas/predio.js", "js/tarjetas/hoy.js", "js/tarjetas/taller.js",
  "js/comun/sync.js", "js/comun/crypto.js", "js/comun/github.js", "js/comun/merge.js",
  "js/comun/store.js", "js/comun/errors.js", "js/comun/documento.js",
  "manifest.webmanifest", "img/icono.svg", "img/icono-192.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

// Todas tus apps comparten el mismo origen (airktcher27.github.io): solo se borran las cachés viejas de ESTA app.
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.startsWith("inicio-")).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Siempre pregunta primero a la red (así una versión nueva llega al recargar); sin conexión, usa la copia.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // GitHub: nunca se guarda aquí
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache" })
      .then((r) => {
        if (r.ok) {
          const copia = r.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copia));
        }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

// Tocar una notificación abre Inicio (o la trae al frente si ya está abierta).
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const destino = new URL("./", self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      const abierta = ventanas.find((v) => v.url.startsWith(destino));
      return abierta ? abierta.focus() : self.clients.openWindow(destino);
    })
  );
});
