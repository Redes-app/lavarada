/** Carta por categorías: se ve la foto de cada una y, al tocarla, se despliega lo que contiene. */
import { suplementos, notasDeCategoria } from './suplementos.js';
import { h, foto } from '../shared/dom.js';
import { euros } from '../shared/formato.js';
import { agrupar } from '../shared/carta.js';
import { t, tc } from '../shared/idiomas.js';
import { titulo, iconosPlato, fotoAmpliable, leyendaAlergenos, avisoAlergenos, marcaAgotado } from './componentes.js';
import { chef } from './chef.js';
import { bloqueCompartir } from './compartir.js';
import { marca } from '../shared/marca.js';
import { contar, contarAlVer } from '../shared/estadisticas.js';

/** Categorías desplegadas; siguen abiertas aunque la pantalla se actualice. */
const abiertas = new Set();

const ficha = p => contarAlVer(h('article', { class: 'plato' + (p.agotado === 'si' ? ' agotado' : '') + (p.foto ? ' con-foto' : '') },
  fotoAmpliable(p.foto, tc(p.nombre)), h('h4', {}, tc(p.nombre)), h('span', { class: 'importe' }, euros(p.precio)),
  (p.agotado === 'si' || p.recomendado === 'si' || p.estrella === 'si') && h('p', { class: 'sellos' },
    p.agotado === 'si' ? marcaAgotado()
      : p.estrella === 'si' ? h('span', { class: 'sello-estrella' }, '★ ' + t('Plato estrella'))
        : h('span', { class: 'sello-chef' }, '★ ' + t('Recomendado por el chef'))),
  p.descripcion && h('p', {}, tc(p.descripcion)),
  p.alergenos
    ? [iconosPlato('si', p.alergenos, true), p.alergenosRevisados !== 'si' && h('small', { class: 'contiene' }, t('Alérgenos orientativos: confirma con el personal'))]
    : h('small', { class: 'contiene' }, t('Alérgenos: consulta al personal'))), 'plato', p.nombre);

const igual = (a, b) => a.toLowerCase() === b.toLowerCase();

const sinTildes = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Un plato sale en su categoría y en las demás que se le hayan puesto. */
const expandir = platos => platos.flatMap(p => [p, ...String(p.tambien || '').split('|').map(c => c.trim()).filter(Boolean)
  .map(c => ({ ...p, categoria: c, id: `${p.id}@${c}` }))]);

/** Lo que escribe el cliente en el buscador: filtra por nombre, descripción o categoría. */
let busqueda = '';

/** Platos que coinciden con lo escrito: nombre, descripción o categoría. */
function encontrados(datos) {
  const q = sinTildes(busqueda).trim();
  if (!q) return [];
  return (datos.platos || []).filter(p =>
    sinTildes(`${p.nombre} ${p.descripcion} ${p.categoria} ${p.tambien} ${tc(p.nombre)} ${tc(p.descripcion)}`).includes(q));
}

/** Las secciones con platos y las que ya tienen foto pero todavía están vacías. */
function categorias(datos) {
  const secciones = agrupar(expandir(datos.platos || []));
  const vacias = (datos.categorias || []).filter(c => !secciones.some(s => igual(s.seccion, c.nombre)))
    .map(c => ({ seccion: c.nombre, grupos: [] }));
  return [...secciones, ...vacias];
}

function categoria(s, portadas, abrir, notas = '') {
  const platos = s.grupos.flatMap(g => g.platos);
  // La foto elegida para la categoría o, si no hay, la de su primer plato con foto.
  const imagen = portadas.find(x => igual(x.nombre, s.seccion))?.foto || platos.find(p => p.foto)?.foto;
  // Se anota al pulsar, antes de que una actualización pueda redibujar la pantalla.
  const anotar = e => {
    if (e.currentTarget.parentNode.open) abiertas.delete(s.seccion);
    else { abiertas.add(s.seccion); contar('seccion', s.seccion, true); }
  };
  return h('details', { class: 'categoria', open: abrir || abiertas.has(s.seccion) },
  h('summary', { onclick: anotar }, foto(imagen, ''), h('span', {}, tc(s.seccion))),
  h('section', { class: 'tarjeta' },
    platos.length
      ? [s.grupos.map(g => [g.grupo && h('h3', { class: 'grupo-carta' }, tc(g.grupo)), g.platos.map(ficha)]),
        leyendaAlergenos(platos.map(p => p.alergenos))]
      : h('p', {}, t('Muy pronto')),
    suplementos(notas)));
}

export function vistaCarta(datos, repintar) {
  const lista = categorias(datos);
  const buscador = h('input', {
    type: 'search', class: 'buscador', value: busqueda, placeholder: t('Busca un plato…'), 'aria-label': t('Buscar un plato'),
    oninput: e => {
      busqueda = e.target.value;
      const posicion = e.target.selectionStart;
      repintar();
      const nuevo = document.querySelector('input.buscador');
      if (nuevo) { nuevo.focus(); nuevo.setSelectionRange(posicion, posicion); }
    }
  });
  const buscando = busqueda.trim() !== '';
  const hallados = encontrados(datos);
  return [
    titulo(t('Nuestra carta'), t('Para compartir junto al mar')),
    avisoAlergenos('si'),
    buscador,
    buscando
      // Al buscar solo se ven los platos encontrados, justo debajo del buscador.
      ? [hallados.length
          ? h('section', { class: 'tarjeta resultados' }, hallados.map(ficha), leyendaAlergenos(hallados.map(p => p.alergenos)))
          : h('p', { class: 'tarjeta centrada' }, t('No hemos encontrado ningún plato.')),
        ]
      : lista.length
        ? [chef(datos.platos || [], datos.sugerencias || []), h('p', { class: 'nota' }, t('Toca una categoría para ver lo que hay')),
          h('div', { class: 'categorias' }, lista.map(s => categoria(s, datos.categorias || [], false, notasDeCategoria(datos, 'carta|' + s.seccion)))),
          bloqueCompartir(t('Compartir la carta'), t('La carta de {0}', marca.nombre), '#carta')]
        : h('p', { class: 'tarjeta centrada' }, t('Muy pronto publicaremos aquí nuestra carta.'))
  ];
}
