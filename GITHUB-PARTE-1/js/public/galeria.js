/** Fotos del bar en el inicio. */
import { t, tc } from '../shared/idiomas.js';
import { h, foto } from '../shared/dom.js';
import { marca } from '../shared/marca.js';
import { pase } from './pase.js';

export function galeria(lista = []) {
  if (!lista.length) return null;
  return [h('h3', { class: 'seccion' }, t('{0} en imágenes', marca.nombre)),
    h('div', { class: 'galeria' }, pase(lista.map(x => h('figure', {},
      foto(x.foto, tc(x.titulo) || marca.nombre), x.titulo && h('figcaption', {}, tc(x.titulo))))))];
}
