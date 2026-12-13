/** Platos fijos del menú: salen todos los días en su apartado, arriba o abajo de los del día. */
import { h } from '../shared/dom.js';
import { campo } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

const APARTADOS = { primeros: 'Primeros', segundos: 'Segundos', postres: 'Postres' };

export function vistaFijos(datos, token, alFallar, repintar) {
  if (!datos.fijos) return [h('h2', {}, 'Platos fijos'), h('p', { class: 'tarjeta' }, 'Para usarlos hay que actualizar antes Apps Script y ejecutar instalar.')];
  return vistaColeccion({
    tipo: 'fijo', lista: 'fijos', titulo: 'Platos fijos del menú', singular: 'plato fijo', nuevo: 'Nuevo plato fijo', anadir: 'Añadir plato fijo',
    ayuda: 'Platos que están todos los días en el menú, como la ensalada mixta o el flan. Salen junto a los del día, arriba o abajo del apartado que elijas.',
    noFoto: true,
    nombre: x => x.nombre,
    detalle: x => `${APARTADOS[x.apartado] || x.apartado} · ${x.posicion === 'abajo' ? 'abajo' : 'arriba'}`,
    campos: x => [
      campo('Nombre del plato', { name: 'nombre', value: x.nombre, required: true, maxlength: '80' }),
      h('label', { class: 'campo' }, 'Apartado del menú', h('select', { name: 'apartado' },
        Object.entries(APARTADOS).map(([v, n]) => h('option', { value: v, selected: v === (x.apartado || 'primeros') }, n)))),
      h('label', { class: 'campo' }, 'Posición dentro del apartado', h('select', { name: 'posicion' },
        [['arriba', 'Arriba (antes de los del día)'], ['abajo', 'Abajo (después de los del día)']].map(([v, n]) => h('option', { value: v, selected: v === (x.posicion || 'arriba') }, n)))),
      campo('Orden entre los fijos (los números bajos primero)', { name: 'orden', type: 'number', value: x.orden || '100', min: '1', max: '999' }),
      campo('Alérgenos (separados por comas, opcional)', { name: 'alergenos', value: x.alergenos || '', maxlength: '200' })
    ]
  }, datos, token, alFallar, repintar);
}
