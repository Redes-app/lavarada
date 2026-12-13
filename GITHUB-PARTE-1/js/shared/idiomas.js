/**
 * Idiomas de la app del cliente. Los textos fijos se traducen aquí; los que escribe el equipo
 * (platos, menús, novedades) llegan traducidos desde el servidor.
 * Administración no cambia el idioma, así que siempre trabaja en castellano.
 */
import { DICCIONARIO } from './diccionario.js';

export const IDIOMAS = { es: 'Español', ca: 'Català', en: 'English', fr: 'Français', de: 'Deutsch' };
const LOCALES = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB', fr: 'fr-FR', de: 'de-DE' };
const COLUMNA = { ca: 0, en: 1, fr: 2, de: 3 };
let actual = 'es';
let contenido = {};

export const idioma = () => actual;
export const locale = () => LOCALES[actual];
export function ponerIdioma(codigo) {
  actual = Object.hasOwn(IDIOMAS, codigo) ? codigo : 'es';
  contenido = {};
}
export const ponerContenido = mapa => { contenido = mapa || {}; };

/** Texto fijo de la app. Los huecos {0}, {1}… se rellenan con los valores. */
export function t(texto, ...valores) {
  const fila = actual !== 'es' && Object.hasOwn(DICCIONARIO, texto) ? DICCIONARIO[texto] : null;
  return valores.reduce((r, v, i) => r.replaceAll(`{${i}}`, v), fila ? fila[COLUMNA[actual]] : texto);
}

/** Texto escrito por el equipo; si aún no está traducido se muestra el original. */
export function tc(texto) {
  if (actual === 'es' || !texto) return texto;
  return Object.hasOwn(DICCIONARIO, texto) ? t(texto) : Object.hasOwn(contenido, texto) ? contenido[texto] : texto;
}
