/** Preparar las notificaciones del móvil (una sola vez, solo la propietaria) y probarlas. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

const bytesABase64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const aleatorio = () => bytesABase64(crypto.getRandomValues(new Uint8Array(24)));
const memoria = { estado: null, valores: null, mensaje: '' };

const bytesDe = texto => Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - texto.length % 4) % 4)), c => c.charCodeAt(0));

/** Par de claves de firma (VAPID): la pública va a la app de clientes y la privada al programa de avisos. */
async function generarClaves() {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', par.privateKey);
  return { clave: bytesABase64(new Uint8Array([4, ...bytesDe(jwk.x), ...bytesDe(jwk.y)])), jwk: JSON.stringify(jwk), secreto: aleatorio() };
}

const copiable = (texto, etiqueta) => {
  const aviso = h('span', { class: 'nota' });
  return h('div', { class: 'copiable' },
    h('strong', {}, etiqueta),
    h('textarea', { readonly: true, rows: 3, onfocus: e => e.target.select() }, texto),
    h('button', {
      type: 'button', class: 'boton linea',
      onclick: async () => { try { await navigator.clipboard.writeText(texto); aviso.textContent = ' Copiado.'; } catch { aviso.textContent = ' Selecciona el texto y cópialo.'; } }
    }, 'Copiar'), aviso);
};

export function vistaPrepararAvisos(datos, token, alFallar, repintar) {
  if (!memoria.estado) api.estadoAvisos(token).then(r => { memoria.estado = r; repintar(); }).catch(alFallar);
  const e = memoria.estado;
  const aviso = h('p', { class: 'mensaje bien', role: 'status' }, memoria.mensaje);
  memoria.mensaje = '';
  const falla = x => { alFallar?.(x); aviso.className = 'mensaje mal'; aviso.textContent = x.message; };

  const generar = h('button', {
    type: 'button', class: 'boton oro',
    onclick: async ev => {
      if (e?.clave && !window.confirm('Si generas claves nuevas, los móviles que ya aceptaron los avisos dejarán de recibirlos hasta que vuelvan a aceptar. ¿Seguro?')) return;
      ev.target.disabled = true;
      try {
        const v = await generarClaves();
        memoria.estado = await api.configurarAvisos(token, { clave: v.clave, secreto: v.secreto });
        memoria.valores = v;
        memoria.mensaje = 'Claves generadas. Sigue los pasos de abajo.';
        repintar();
      } catch (x) { ev.target.disabled = false; falla(x); }
    }
  }, e?.clave ? 'Generar claves nuevas' : '1. Generar las claves');

  const campoWorker = h('input', { name: 'worker', type: 'url', placeholder: 'https://avisos-lavarada.tu-nombre.workers.dev', value: e?.worker || '', 'aria-label': 'Dirección del programa de avisos' });
  const guardar = h('button', {
    type: 'button', class: 'boton oro',
    onclick: async () => {
      try { memoria.estado = await api.configurarAvisos(token, { worker: campoWorker.value.trim() }); memoria.mensaje = 'Dirección guardada.'; repintar(); } catch (x) { falla(x); }
    }
  }, 'Guardar la dirección');

  const codigo = h('div', { class: 'copiable' }, h('strong', {}, 'Código del programa'), h('p', { class: 'nota' }, 'Pulsa «Copiar el código» y pégalo en Cloudflare.'),
    h('button', {
      type: 'button', class: 'boton linea',
      onclick: async ev => {
        try {
          const texto = await (await fetch('/assets/avisos-worker.js')).text();
          await navigator.clipboard.writeText(texto);
          ev.target.textContent = 'Código copiado ✓';
        } catch { ev.target.textContent = 'No se pudo copiar: abre /assets/avisos-worker.js y copia todo el texto'; }
      }
    }, 'Copiar el código'));

  const prueba = h('button', {
    type: 'button', class: 'boton linea',
    onclick: async ev => {
      const punto = (() => { try { return localStorage.getItem('laVarada.avisosPunto') || ''; } catch { return ''; } })();
      if (!punto) { falla(new Error('Este móvil no está suscrito. Abre la app de clientes en este mismo móvil, acepta los avisos y vuelve aquí.')); return; }
      ev.target.disabled = true;
      try {
        const r = await api.enviarAviso(token, { tipo: 'novedad', titulo: 'Prueba de avisos', texto: 'Si ves esto, las notificaciones funcionan.', urlApp: location.origin + '/', canales: { notificacion: true }, soloEndpoint: punto });
        aviso.className = 'mensaje ' + (r.notificaciones ? 'bien' : 'mal');
        aviso.textContent = r.notificaciones ? 'Enviada. Debería llegarte en unos segundos.' : 'No ha salido ninguna notificación. Revisa que este móvil haya aceptado los avisos.';
      } catch (x) { falla(x); }
      ev.target.disabled = false;
    }
  }, 'Enviarme una notificación de prueba');

  return [
    h('h2', {}, 'Preparar las notificaciones'),
    h('p', { class: 'nota' }, 'Se hace una sola vez. Es gratis y tarda unos 10 minutos. Después, desde «Clientes» podrás enviar avisos a todos los móviles que los hayan aceptado.'),
    e && h('p', { class: 'tarjeta' }, e.configurado ? `✓ Preparado. Móviles que han aceptado los avisos: ${e.suscritos}.` : 'Todavía sin preparar.'),
    aviso,
    h('div', { class: 'tarjeta' },
      h('h3', {}, 'Paso 1 · Claves'), h('p', { class: 'nota' }, 'Se generan aquí, en tu navegador. Solo tú las ves.'), generar),
    memoria.valores && h('div', { class: 'tarjeta' },
      h('h3', {}, 'Paso 2 · Crear el programa en Cloudflare'),
      h('ol', { class: 'pasos' }, [
        'Entra en dash.cloudflare.com › Workers y Pages › Crear › Crear Worker. Ponle de nombre avisos-lavarada y pulsa Implementar.',
        'Pulsa Editar código, borra todo lo que hay, pega el código de abajo y pulsa Implementar.',
        'Ve a Configuración › Variables y secretos y añade estas dos, de tipo Secreto (pega cada valor tal cual): SECRETO y VAPID_JWK. Pulsa Implementar.',
        'Copia la dirección del Worker (acaba en .workers.dev) y pégala en el Paso 3.'
      ].map(x => h('li', {}, x))),
      codigo,
      copiable(memoria.valores.secreto, 'SECRETO'),
      copiable(memoria.valores.jwk, 'VAPID_JWK'),
      h('p', { class: 'nota' }, 'Estos valores solo se enseñan ahora. Si los pierdes, genera claves nuevas.')),
    e?.clave && h('div', { class: 'tarjeta' }, h('h3', {}, 'Paso 3 · Dirección del programa'), campoWorker, guardar),
    e?.configurado && h('div', { class: 'tarjeta' }, h('h3', {}, 'Paso 4 · Probar'),
      h('p', { class: 'nota' }, 'Primero abre la app de clientes en este mismo móvil y acepta los avisos. Después pulsa el botón.'), prueba)
  ];
}
