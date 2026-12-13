/** Primero la red, para recibir siempre la última versión; la copia guardada solo sirve sin conexión. */
const CACHE = 'la-varada-v61';
const ARCHIVOS = [
  "/",
  "/admin/",
  "/assets/fonts/bodoni-moda-latin-400-normal.woff2",
  "/assets/fonts/bodoni-moda-latin-600-normal.woff2",
  "/assets/fonts/lora-latin-400-normal.woff2",
  "/assets/fonts/lora-latin-600-normal.woff2",
  "/assets/fonts/dm-sans-latin-400-normal.woff2",
  "/assets/fonts/dm-sans-latin-500-normal.woff2",
  "/assets/fonts/dm-sans-latin-700-normal.woff2",
  "/assets/icons/favicon-64.png",
  "/assets/icons/icono-192.png",
  "/assets/icons/icono-512.png",
  "/assets/icons/icono-apple-180.png",
  "/assets/icons/icono-maskable-512.png",
  "/assets/logos/la-varada.png",
  "/css/admin.css",
  "/css/base.css",
  "/css/publico.css",
  "/js/admin/acceso.js",
  "/js/admin/ajustes.js",
  "/js/admin/alergenos.js",
  "/js/admin/app.js",
  "/js/admin/asistente/a4.js",
  "/js/admin/asistente/imagen.js",
  "/js/admin/asistente/publicacion.js",
  "/js/admin/asistente/textos.js",
  "/js/admin/carta.js",
  "/js/admin/coleccion.js",
  "/js/admin/especiales.js",
  "/js/admin/formulario.js",
  "/js/admin/fotos.js",
  "/js/admin/funciones.js",
  "/js/admin/galeria.js",
  "/js/admin/horarios.js",
  "/js/admin/marca.js",
  "/js/admin/menuDia.js",
  "/js/admin/novedades.js",
  "/js/admin/portada.js",
  "/js/admin/portadasCarta.js",
  "/js/admin/precios.js",
  "/js/admin/sesion.js",
  "/js/admin/tarjetas.js",
  "/js/admin/traduccion.js",
  "/js/admin/usuarios.js",
  "/js/api/adapters/appsScript.js",
  "/js/api/api.js",
  "/js/config.js",
  "/js/public/app.js",
  "/js/public/carta.js",
  "/js/public/componentes.js",
  "/js/public/estado.js",
  "/js/public/info.js",
  "/js/public/galeria.js",
  "/js/admin/asistente/lienzo.js",
  "/js/admin/preguntas.js",
  "/js/admin/fijos.js",
  "/js/admin/inicio.js",
  "/js/admin/mesas.js",
  "/js/admin/plano.js",
  "/js/admin/redes.js",
  "/js/admin/clientes.js",
  "/js/admin/bloques.js",
  "/js/admin/reservasLogica.js",
  "/js/admin/compartir.js",
  "/js/admin/zonas.js",
  "/js/admin/reservas.js",
  "/js/admin/ayuda.js",
  "/js/admin/reservasAjustes.js",
  "/js/admin/comprobar.js",
  "/js/admin/copias.js",
  "/js/admin/sugerencias.js",
  "/js/admin/promociones.js",
  "/js/admin/importarCarta.js",
  "/js/admin/qr.js",
  "/js/admin/plantillaMenu.js",
  "/js/shared/iconos.js",
  "/js/admin/estadisticas.js",
  "/js/admin/traducciones.js",
  "/js/shared/estadisticas.js",
  "/js/shared/qr.js",
  "/js/vendor/qrcode.js",
  "/js/shared/excel.js",
  "/js/shared/excelEscribir.js",
  "/js/shared/exportarCartas.js",
  "/js/public/cartas.js",
  "/assets/avisos-worker.js",
  "/js/public/area.js",
  "/js/public/avisos.js",
  "/js/public/baja.js",
  "/js/public/miReserva.js",
  "/js/public/cancelar.js",
  "/js/admin/cartas.js",
  "/js/admin/imprimirCarta.js",
  "/js/admin/selectorPdf.js",
  "/js/admin/tarjetaCumple.js",
  "/js/shared/importarCarta.js",
  "/js/shared/subir.js",
  "/js/shared/banderas.js",
  "/js/shared/horarios.js",
  "/js/public/preguntas.js",
  "/js/public/horarios.js",
  "/js/public/compartir.js",
  "/js/public/pase.js",
  "/js/public/chef.js",
  "/js/public/suplementos.js",
  "/js/public/inicio.js",
  "/js/public/secciones.js",
  "/js/public/perfil.js",
  "/js/admin/avisos.js",
  "/js/public/bebidas.js",
  "/js/shared/importarBebidas.js",
  "/js/shared/bebidas.js",
  "/js/admin/bebidas.js",
  "/js/admin/notasCategoria.js",
  "/js/admin/carteles.js",
  "/js/admin/editorCarteles.js",
  "/js/admin/importarBebidas.js",
  "/js/public/menus.js",
  "/js/public/privacidad.js",
  "/js/public/reservar.js",
  "/js/public/tarjeta.js",
  "/js/public/traductor.js",
  "/js/admin/asistente/descripcion.js",
  "/js/shared/alergenos.js",
  "/js/shared/carta.js",
  "/js/shared/dom.js",
  "/js/shared/fechas.js",
  "/js/shared/formato.js",
  "/js/shared/diccionario.js",
  "/js/shared/iconosAlergenos.js",
  "/js/shared/idiomas.js",
  "/js/shared/legal.js",
  "/js/shared/marca.js",
  "/js/shared/menu.js",
  "/js/shared/modulosInicio.js",
  "/js/shared/pdf.js",
  "/js/shared/pwa.js",
  "/js/shared/tarjeta.js",
  "/js/shared/version.js",
  "/manifest.webmanifest"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nombres => Promise.all(nombres.filter(n => n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(fetch(request)
    .then(r => {
      if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(request, copia))); }
      return r;
    })
    .catch(async () => (await caches.match(request, { ignoreSearch: true })) || Response.error()));
});

/** Avisos de promociones y eventos: se muestran y, al tocarlos, abren la app en la dirección indicada. */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {}; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'La Varada', {
    body: d.texto || '', image: d.imagen || undefined, icon: '/assets/icons/icono-192.png', badge: '/assets/icons/icono-192.png', tag: d.etiqueta || 'aviso', data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const destino = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
    const abierta = ventanas.find(v => v.url.startsWith(self.location.origin));
    if (abierta) { abierta.navigate(destino); return abierta.focus(); }
    return self.clients.openWindow(destino);
  }));
});
