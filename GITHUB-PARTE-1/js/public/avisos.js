/**
 * Avisos de promociones y eventos en el móvil (notificaciones push).
 * Solo se activan si la persona pulsa «Acepto…»: nunca antes, y puede quitarlos cuando quiera.
 */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { t, idioma } from '../shared/idiomas.js';
import { marca } from '../shared/marca.js';

const CLAVE = 'laVarada.avisos';
const PUNTO = 'laVarada.avisosPunto';
const leer = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const guardar = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* sin almacenamiento */ } };

const base64aBytes = texto => Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - texto.length % 4) % 4)), c => c.charCodeAt(0));
const bytesABase64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** ¿Puede este móvil recibir avisos y ya los ha preparado el equipo? (en iPhone, solo con la app instalada) */
export const avisosDisponibles = datos => Boolean(datos?.ajustes?.pushClave) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const avisosActivos = () => leer(CLAVE) === 'si' && Notification.permission === 'granted';

export async function activarAvisos(datos) {
  if (!avisosDisponibles(datos)) throw new Error(t('Este móvil no permite avisos todavía. En iPhone hay que instalar antes la app en la pantalla de inicio.'));
  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') { guardar(CLAVE, 'no'); throw new Error(t('No has permitido las notificaciones en este móvil. Puedes cambiarlo en los ajustes del navegador.')); }
  const registro = await navigator.serviceWorker.ready;
  const suscripcion = (await registro.pushManager.getSubscription())
    || await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64aBytes(datos.ajustes.pushClave) });
  const j = suscripcion.toJSON();
  await api.suscribirAvisos({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, idioma: idioma() });
  guardar(CLAVE, 'si');
  guardar(PUNTO, j.endpoint);
}

export async function desactivarAvisos() {
  try {
    const registro = await navigator.serviceWorker.ready;
    const suscripcion = await registro.pushManager.getSubscription();
    const punto = suscripcion?.endpoint || leer(PUNTO);
    await suscripcion?.unsubscribe();
    if (punto) await api.bajaAvisos(punto);
  } finally {
    guardar(CLAVE, 'no');
    guardar(PUNTO, '');
  }
}

/** Una sola pregunta, con la frase de consentimiento en el propio botón. Se hace una vez; si dice «ahora no», no se insiste. */
export function preguntarAvisos(datos) {
  if (!avisosDisponibles(datos) || leer(CLAVE) || Notification.permission === 'denied' || document.querySelector('.pregunta-avisos')) return;
  const cerrar = () => caja.remove();
  const mensaje = h('p', { class: 'nota', role: 'status' });
  const caja = h('aside', { class: 'pregunta-avisos', role: 'dialog', 'aria-label': t('Avisos de {0}', marca.nombre) },
    h('p', {}, h('strong', {}, t('¿Te avisamos de lo que pase en {0}?', marca.nombre)), h('small', {}, t('Promociones, eventos y menús especiales. Sin spam: solo cosas del bar. Puedes quitarlos cuando quieras.'))),
    mensaje,
    h('button', {
      type: 'button', class: 'boton oro',
      onclick: async e => {
        e.target.disabled = true;
        try { await activarAvisos(datos); mensaje.textContent = t('¡Listo! Te avisaremos.'); setTimeout(cerrar, 1800); } catch (x) { mensaje.textContent = x.message; e.target.disabled = false; }
      }
    }, t('Acepto recibir promociones y eventos de {0}', marca.nombre)),
    h('button', { type: 'button', class: 'boton linea', onclick: () => { guardar(CLAVE, 'no'); cerrar(); } }, t('Ahora no')),
    h('a', { href: '#privacidad' }, t('Política de privacidad')));
  document.body.append(caja);
}

/** Bloque de «Mi área» para ver y cambiar el estado de los avisos. */
export function bloqueAvisos(datos) {
  if (!avisosDisponibles(datos)) return null;
  const mensaje = h('p', { class: 'nota', role: 'status' });
  const activos = avisosActivos();
  const boton = h('button', {
    type: 'button', class: 'boton ' + (activos ? 'linea' : 'oro'),
    onclick: async e => {
      e.target.disabled = true;
      try { if (activos) await desactivarAvisos(); else await activarAvisos(datos); document.dispatchEvent(new Event('avisos-cambiados')); } catch (x) { mensaje.textContent = x.message; e.target.disabled = false; }
    }
  }, activos ? t('Dejar de recibir avisos en este móvil') : t('Acepto recibir promociones y eventos de {0}', marca.nombre));
  return h('div', { class: 'tarjeta' }, h('h3', {}, t('Avisos en este móvil')),
    h('p', { class: 'nota' }, activos ? t('Ahora recibes promociones, eventos y menús especiales.') : t('Ahora no recibes avisos. Si lo aceptas, te enviaremos promociones, eventos y menús especiales, y nada más.')),
    boton, mensaje);
}
