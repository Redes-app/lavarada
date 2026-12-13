/** Pestañas de zonas compartidas por el plano de mesas y el de reservas. */
import { h } from '../shared/dom.js';

export const SIN_ZONA = '__sin__';
export const TODAS = '__todas__';

/** Nombres de pestaña: las zonas creadas y, si hay mesas sueltas, «Sin zona». */
export function pestanasDeZonas(datos) {
  const nombres = (datos.zonas || []).map(z => z.nombre);
  if ((datos.mesas || []).some(m => !m.zona || !nombres.includes(m.zona)) || !nombres.length) nombres.push(SIN_ZONA);
  // Con varias zonas se puede ver el local entero: cada zona con su plano, una debajo de otra.
  return nombres.length > 1 ? [TODAS, ...nombres] : nombres;
}

export const mesasDeZona = (datos, zona) => zona === TODAS ? (datos.mesas || []) : (datos.mesas || []).filter(m =>
  zona === SIN_ZONA ? !m.zona || !(datos.zonas || []).some(z => z.nombre === m.zona) : m.zona === zona);

export function barraZonas(nombres, actual, alElegir) {
  return h('div', { class: 'zonas', role: 'tablist', 'aria-label': 'Zonas' }, nombres.map(n => h('button', {
    type: 'button', role: 'tab', class: 'zona' + (n === actual ? ' activa' : ''), 'aria-selected': String(n === actual), onclick: () => alElegir(n)
  }, n === SIN_ZONA ? 'Sin zona' : n === TODAS ? 'Todas las zonas' : n)));
}

/** Zonas que tienen mesas, para dibujar un plano de cada una en la vista «Todas las zonas». */
export const zonasConMesas = datos => pestanasDeZonas(datos).filter(n => n !== TODAS && mesasDeZona(datos, n).length);

/** Un plano por zona, con su título, uno debajo de otro. */
export const planosDeTodas = (datos, hacerPlano) => h('div', { class: 'todas-zonas' }, zonasConMesas(datos).map(n =>
  h('section', { class: 'zona-en-todas' }, h('h3', {}, n === SIN_ZONA ? 'Sin zona' : n), hacerPlano(n))));
