/** Suplementos y avisos (hielo, leche vegetal…): una línea cada uno, de una sección o de una categoría. */
import { h } from '../shared/dom.js';
import { t, tc } from '../shared/idiomas.js';

/** El bloque con las líneas del texto, o nada si está vacío. */
export const suplementos = texto => texto && h('aside', { class: 'suplementos' }, h('h3', {}, t('Suplementos y notas')),
  h('ul', {}, String(texto).split('\n').filter(Boolean).map(l => h('li', {}, tc(l)))));

/** Notas propias de una categoría; la clave es «carta|Sección» o «idSección|Categoría». */
export function notasDeCategoria(datos, clave) {
  try { return JSON.parse(datos?.ajustes?.categoriaNotas || '{}')[clave] || ''; } catch { return ''; }
}
