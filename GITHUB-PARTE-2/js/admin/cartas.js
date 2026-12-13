/** «Cartas y bebidas»: las cartas de la app (secciones) y los productos de cada una, con fotos y Excel. */
import { h } from '../shared/dom.js';
import { GRUPOS, deSeccion, grupoDe } from '../shared/bebidas.js';
import { vistaColeccion } from './coleccion.js';
import { campo } from './formulario.js';
import { vistaBarraAdmin } from './bebidas.js';
import { botonAyuda } from './ayuda.js';
import { panelImprimirCarta } from './imprimirCarta.js';
import { excelDeSeccion, excelDeTodo, descargar } from '../shared/exportarCartas.js';

let pestana = 'tarjetas';

const botonDescarga = (texto, hacer, clase = 'boton linea') => h('button', { type: 'button', class: clase, onclick: hacer }, texto);

function tarjetas(datos, token, alFallar, repintar) {
  const cuantos = s => (s.tipo === 'comida' ? (datos.platos || []).length : deSeccion(datos.bebidas, s.id).length);
  return vistaColeccion({
    tipo: 'seccion', lista: 'secciones', titulo: 'Mis cartas', singular: 'carta', nuevo: 'Nueva carta', anadir: 'Crear una carta nueva',
    ayuda: 'Cada una es una carta que ve el cliente (Bebidas, Bocadillos, Desayunos…), con su foto de portada y su horario. Elige en qué icono de Inicio sale. Si ocultas una carta, el cliente no la ve.',
    nombre: s => s.nombre,
    acciones: s => s.tipo !== 'comida' && h('button', { type: 'button', class: 'boton oro', onclick: () => { pestana = s.id; repintar(); scrollTo(0, 0); } }, 'Ver las categorías de ' + s.nombre + ' y sus suplementos'),
    detalle: s => [GRUPOS[grupoDe(s)]?.titulo, s.horario, s.notas && 'con suplementos', s.tipo === 'comida' ? `${cuantos(s)} platos (se editan en «Carta»)` : `${cuantos(s)} productos`].filter(Boolean).join(' · '),
    campos: s => [
      campo('Nombre de la carta', { name: 'nombre', value: s.nombre, required: true, maxlength: '30' }),
      s.tipo === 'comida'
        ? h('p', { class: 'nota' }, 'Esta es la carta de comida: siempre sale en el icono «Carta y menús».')
        : h('label', { class: 'campo' }, 'Sale dentro del icono', h('select', { name: 'grupo' },
          Object.entries(GRUPOS).map(([id, g]) => h('option', { value: id, selected: id === (s.grupo || 'bebidas') }, g.titulo)))),
      campo('Horario (opcional, por ejemplo «De 8:00 a 12:00»)', { name: 'horario', value: s.horario || '', maxlength: '60' }),
      campo('Suplementos y notas de TODA la carta (una por línea). Los de cada categoría se ponen dentro de ella', { name: 'notas', type: 'textarea', value: s.notas || '', maxlength: '800' }),
      campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: s.orden || '50', min: '1', max: '999' })
    ]
  }, datos, token, alFallar, repintar);
}

export function vistaCartasAdmin(datos, token, alFallar, repintar) {
  if (!datos.secciones) return [h('h2', {}, 'Bebidas, cafetería y bocadillos'), h('p', { class: 'tarjeta' }, 'Para usarlo hay que actualizar antes Apps Script y ejecutar instalar.')];
  const lista = datos.secciones;
  if (pestana !== 'tarjetas' && !lista.some(s => s.id === pestana)) pestana = 'tarjetas';
  const actual = lista.find(s => s.id === pestana);
  const pestanas = h('div', { class: 'pestanas', role: 'tablist' },
    [{ id: 'tarjetas', nombre: 'Mis cartas' }, ...lista].map(s => h('button', {
      type: 'button', role: 'tab', class: 'boton ' + (s.id === pestana ? 'oro' : 'linea'), 'aria-selected': String(s.id === pestana),
      onclick: () => { pestana = s.id; repintar(); }
    }, s.nombre + (s.visible === 'no' ? ' (oculta)' : ''))));
  const cabeza = [
    h('h2', {}, 'Bebidas, cafetería y bocadillos'),
    h('p', { class: 'nota' }, 'Pulsa una pestaña (Mis cartas, Bebidas, Bocadillos…) para ver sus categorías, productos y suplementos. Aquí se organiza lo que ve el cliente en «Carta», «Bocadillos y desayunos» y «Bebidas y cafetería». El Excel lleva una hoja por carta.'),
    botonDescarga('Descargar todo en Excel', () => descargar(excelDeTodo(datos), 'La Varada - cartas'), 'boton oro'),
    panelImprimirCarta(datos),
    pestanas,
    botonAyuda(!actual ? 'cartas.tarjetas' : actual.tipo === 'comida' ? 'cartas.comida' : 'cartas.seccion')
  ];
  if (!actual) return [...cabeza, ...tarjetas(datos, token, alFallar, repintar)];
  if (actual.tipo === 'comida') {
    return [...cabeza, h('section', { class: 'tarjeta' },
      h('h3', {}, actual.nombre),
      h('p', {}, 'Los platos de la carta (con sus alérgenos, fotos y recomendaciones) se editan en «Carta», en el menú de administración. La foto de portada y el horario de esta carta se cambian en la pestaña «Mis cartas».'),
      botonDescarga(`Descargar «${actual.nombre}» en Excel`, () => descargar(excelDeSeccion(datos, actual), actual.nombre)))];
  }
  return [...cabeza, ...vistaBarraAdmin(actual, datos, token, alFallar, repintar)];
}
