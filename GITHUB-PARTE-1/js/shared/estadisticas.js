/**
 * Estadísticas anónimas de la app del cliente: se cuentan hechos sueltos (visita, plato visto,
 * instalación, reserva…) sin cookies ni datos personales y se envían juntos para no gastar batería.
 */
import { api } from '../api/api.js';

const cola = new Map();
const vistos = new Set();
let temporizador = null;

function enviar() {
  clearTimeout(temporizador);
  temporizador = null;
  if (!cola.size) return;
  const hechos = [...cola].map(([llave, n]) => {
    const [tipo, ...clave] = llave.split('\u0001');
    return { tipo, clave: clave.join('\u0001'), n };
  });
  cola.clear();
  api.contar(hechos);
}

/** Anota un hecho. Con `unaVez`, solo la primera vez en esta visita. */
export function contar(tipo, clave = '', unaVez = false) {
  const llave = `${tipo}\u0001${clave}`;
  if (unaVez) {
    if (vistos.has(llave)) return;
    vistos.add(llave);
  }
  cola.set(llave, (cola.get(llave) || 0) + 1);
  if (cola.size >= 25) enviar();
  else temporizador ||= setTimeout(enviar, 20000);
}

let observador = null;
/** Cuenta (una vez por visita) cuando el elemento se ve de verdad en pantalla. */
export function contarAlVer(elemento, tipo, clave) {
  if (!('IntersectionObserver' in window)) return elemento;
  observador ||= new IntersectionObserver(entradas => entradas.forEach(e => {
    if (!e.isIntersecting) return;
    observador.unobserve(e.target);
    contar(e.target.dataset.tipoEstadistica, e.target.dataset.claveEstadistica, true);
  }), { threshold: 0.6 });
  elemento.dataset.tipoEstadistica = tipo;
  elemento.dataset.claveEstadistica = clave;
  observador.observe(elemento);
  return elemento;
}

/** Una visita por apertura de la app; «o=qr» indica que entraron escaneando el QR. */
export function iniciarEstadisticas() {
  try {
    if (sessionStorage.getItem('laVarada.visita')) return;
    sessionStorage.setItem('laVarada.visita', '1');
  } catch { /* sin almacenamiento: se cuenta igualmente */ }
  contar('visita');
  if (new URLSearchParams(location.search).get('o') === 'qr') contar('qr');
  addEventListener('pagehide', enviar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) enviar(); });
}
