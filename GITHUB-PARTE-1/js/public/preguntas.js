/** Preguntas frecuentes: se toca una para ver la respuesta. */
import { t, tc } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { titulo } from './componentes.js';

const abiertas = new Set();

export const listaPreguntas = (lista = []) => lista.map(q => h('details', {
  class: 'tarjeta pregunta', open: abiertas.has(q.id),
  ontoggle: e => { if (e.target.open) abiertas.add(q.id); else abiertas.delete(q.id); }
}, h('summary', {}, tc(q.pregunta)), h('p', {}, tc(q.respuesta))));

export function vistaPreguntas(datos) {
  return [titulo(t('Preguntas frecuentes'), t('Antes de venir')),
    datos.preguntas?.length ? listaPreguntas(datos.preguntas) : h('p', { class: 'tarjeta centrada' }, t('Muy pronto'))];
}
