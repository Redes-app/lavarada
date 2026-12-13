/** Una sección de productos (Bebidas, Cafetería, Desayunos, Bocadillos…): categorías desplegables con foto. */
import { h, foto } from '../shared/dom.js';
import { euros } from '../shared/formato.js';
import { t, tc } from '../shared/idiomas.js';
import { marcaAgotado, fotoAmpliable } from './componentes.js';
import { suplementos, notasDeCategoria } from './suplementos.js';
import { agruparBebidas, deSeccion } from '../shared/bebidas.js';

/** Categorías desplegadas; siguen abiertas aunque la pantalla se actualice. */
const abiertas = new Set();

/** «Copa 3,50 € · Botella 16,00 €», o solo el precio si es un producto normal. */
export function textoPrecio(b) {
  if (b.precioCopa && b.precio) return `${t('Copa')} ${euros(b.precioCopa)} · ${t('Botella')} ${euros(b.precio)}`;
  if (b.precioCopa) return `${t('Copa')} ${euros(b.precioCopa)}`;
  return b.tipo ? `${t('Botella')} ${euros(b.precio)}` : euros(b.precio);
}

const ficha = b => h('article', { class: 'plato bebida' + (b.agotado === 'si' ? ' agotado' : '') + (b.foto ? ' con-foto' : '') },
  fotoAmpliable(b.foto, tc(b.nombre)),
  h('h4', {}, tc(b.nombre)), h('span', { class: 'importe' }, textoPrecio(b)),
  (b.tipo || b.origen) && h('p', { class: 'vino-datos' }, [b.tipo && t(b.tipo), b.origen && tc(b.origen)].filter(Boolean).join(' · ')),
  b.agotado === 'si' && h('p', { class: 'sellos' }, marcaAgotado()),
  b.descripcion && h('p', {}, tc(b.descripcion)));

/** Las categorías de la sección, con la foto que se haya puesto a cada una (o la de su primer producto con foto). */
export function categoriasDeSeccion(datos, seccion) {
  const portadas = (datos.categoriasBarra || []).filter(c => c.seccion === seccion.id);
  return agruparBebidas(deSeccion(datos.bebidas, seccion.id)).map(g => ({
    ...g,
    foto: portadas.find(c => c.nombre.toLowerCase() === g.categoria.toLowerCase())?.foto || g.bebidas.find(b => b.foto)?.foto || ''
  }));
}

/** Contenido de una sección: su horario (si lo tiene) y sus categorías, como en la carta (fotos que se abren al tocar). */
export function contenidoSeccion(datos, seccion) {
  const grupos = categoriasDeSeccion(datos, seccion);
  return [
    seccion.horario && h('p', { class: 'horario-seccion' }, tc(seccion.horario)),
    grupos.length
      ? [h('p', { class: 'nota' }, t('Toca una categoría para ver lo que hay')),
        h('div', { class: 'categorias' }, grupos.map(g => h('details', { class: 'categoria', open: abiertas.has(seccion.id + '|' + g.categoria) },
          h('summary', { onclick: e => { const k = seccion.id + '|' + g.categoria; if (e.currentTarget.parentNode.open) abiertas.delete(k); else abiertas.add(k); } },
            foto(g.foto, ''), h('span', {}, tc(g.categoria))),
          h('section', { class: 'tarjeta' }, g.bebidas.map(ficha), suplementos(notasDeCategoria(datos, seccion.id + '|' + g.categoria))))))]
      : h('p', { class: 'tarjeta centrada' }, t('Muy pronto'))
  ];
}
