/** Foto que representa cada categoría principal de la carta. */
import { h } from '../shared/dom.js';
import { SECCIONES, dividir } from '../shared/carta.js';
import { campo, sugerencias } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

export function vistaPortadasCarta(datos, ...resto) {
  if (!datos.categorias) {
    return [h('h2', {}, 'Categorías con foto'),
      h('p', { class: 'tarjeta' }, 'Para poner fotos a las categorías hay que actualizar antes Apps Script.')];
  }
  const secciones = [...new Set(datos.platos.map(p => dividir(p.categoria).seccion))];
  return vistaColeccion({
    tipo: 'categoria', lista: 'categorias', titulo: 'Categorías con foto', singular: 'foto de categoría',
    nuevo: 'Nueva foto de categoría', anadir: 'Poner foto a una categoría', fotoObligatoria: true,
    ayuda: 'El nombre debe ser igual que la sección de la carta. Si no pones foto, se usa la de su primer plato.',
    nombre: x => x.nombre,
    detalle: x => secciones.some(s => s.toLowerCase() === x.nombre.toLowerCase()) ? 'En la carta' : 'Todavía no hay platos en esta sección',
    campos: x => [
      campo('Categoría', { name: 'nombre', value: x.nombre, required: true, maxlength: '28' }),
      sugerencias(secciones.length ? secciones : SECCIONES, (o, b) => { b.form.elements.nombre.value = o; })
    ]
  }, datos, ...resto);
}
