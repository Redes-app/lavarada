/** Imprimir (o guardar en PDF) las cartas, con o sin fotos. */
import { h } from '../shared/dom.js';
import { agrupar } from '../shared/carta.js';
import { agruparBebidas, deSeccion } from '../shared/bebidas.js';
import { euros } from '../shared/formato.js';
import { marca } from '../shared/marca.js';
import { imprimir } from './compartir.js';

const precio = x => (x === '' || x == null || Number.isNaN(Number(x)) ? '' : euros(x));
const lista = x => String(x || '').split(',').map(a => a.trim()).filter(Boolean);

const linea = (nombre, descripcion, importe, alergenos, foto, conFotos) => h('div', { class: 'cp-linea' },
  conFotos && foto && h('img', { src: foto, alt: '', class: 'cp-foto' }),
  h('div', { class: 'cp-texto' },
    h('div', { class: 'cp-fila' }, h('strong', {}, nombre), h('span', { class: 'cp-precio' }, importe)),
    descripcion && h('p', { class: 'cp-desc' }, descripcion),
    alergenos.length > 0 && h('p', { class: 'cp-alerg' }, 'Alérgenos: ' + alergenos.join(', '))));

function seccionComida(datos, s, conFotos) {
  const platos = (datos.platos || []).filter(p => p.visible !== 'no');
  return agrupar(platos).map(({ seccion, grupos }) => h('section', { class: 'cp-seccion' },
    h('h2', {}, seccion),
    grupos.map(({ grupo, platos: ps }) => h('div', { class: 'cp-grupo' },
      grupo && h('h3', {}, grupo),
      ps.map(p => linea(p.nombre, p.descripcion, precio(p.precio), lista(p.alergenos), p.foto, conFotos))))));
}

function seccionBarra(datos, s, conFotos) {
  const items = deSeccion(datos.bebidas, s.id).filter(b => b.visible !== 'no');
  return h('section', { class: 'cp-seccion' }, h('h2', {}, s.nombre),
    agruparBebidas(items).map(({ categoria, bebidas }) => h('div', { class: 'cp-grupo' }, h('h3', {}, categoria),
      bebidas.map(b => linea(b.nombre, b.descripcion, [precio(b.precioCopa) && `copa ${precio(b.precioCopa)}`, precio(b.precio)].filter(Boolean).join(' · '), lista(b.alergenos), b.foto, conFotos)))));
}

/** Bloque con la casilla de fotos y el botón de imprimir. */
export function panelImprimirCarta(datos) {
  const fotos = h('input', { type: 'checkbox', name: 'conFotos' });
  const boton = h('button', {
    type: 'button', class: 'boton linea',
    onclick: () => {
      const secciones = (datos.secciones || []).filter(s => s.visible !== 'no');
      const cuerpo = secciones.flatMap(s => (s.tipo === 'comida' ? seccionComida(datos, s, fotos.checked) : [seccionBarra(datos, s, fotos.checked)]));
      imprimir(h('article', { class: 'carta-impresa' }, h('h1', {}, marca.nombre || ''), cuerpo));
    }
  }, 'Imprimir la carta o guardarla en PDF');
  return h('div', { class: 'tarjeta' }, h('h3', {}, 'Imprimir la carta'),
    h('p', { class: 'nota' }, 'Saca todas las cartas visibles (comida, bebidas, bocadillos…) listas para imprimir o guardar como PDF. Lo que no esté visible para los clientes no sale.'),
    h('label', { class: 'casilla' }, fotos, ' Incluir las fotos'), boton);
}
