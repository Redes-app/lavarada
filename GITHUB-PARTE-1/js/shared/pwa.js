import { contar } from './estadisticas.js';

/** Registro sin conexión e instalación en el teléfono. */
let aviso = null;
const oyentes = new Set();
const avisar = () => oyentes.forEach(f => f());

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; avisar(); });
window.addEventListener('appinstalled', () => { aviso = null; contar('instalar'); avisar(); });

export function registrarServicio() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(console.error);
}
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
export const puedeInstalar = () => aviso !== null;
export const alCambiarInstalacion = f => oyentes.add(f);
export async function instalar() {
  if (!aviso) return;
  aviso.prompt();
  await aviso.userChoice;
  aviso = null;
  avisar();
}
