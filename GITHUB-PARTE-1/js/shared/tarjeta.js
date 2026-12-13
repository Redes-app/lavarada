/** Dibujo de la tarjeta de fidelidad, común a la app del cliente y a administración. */
import { h } from './dom.js';
import { t } from './idiomas.js';

export const codigoLegible = codigo => `${codigo.slice(0, 3)}-${codigo.slice(3)}`;

export function casillas(sellos, meta) {
  const marcados = Math.min(sellos, meta);
  return h('ol', { class: 'sellos', 'aria-label': t('{0} de {1} sellos', marcados, meta) },
    Array.from({ length: meta }, (_, i) => h('li', { class: i < marcados ? 'puesto' : '', 'aria-hidden': 'true' }, i < marcados ? '★' : String(i + 1))));
}

/** ¿Está la promoción activa en esa fecha (AAAA-MM-DD)? */
export const vigente = (promo, hoy) => promo.visible === 'si' && (!promo.desde || promo.desde <= hoy) && (!promo.hasta || promo.hasta >= hoy);
