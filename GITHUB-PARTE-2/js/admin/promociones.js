/** Promociones de la tarjeta de fidelidad: sellos, premio y fechas opcionales. */
import { h } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { campo } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

export function vistaPromociones(datos, token, alFallar, repintar) {
  if (!datos.promociones) {
    return [h('h2', {}, 'Promociones'), h('p', { class: 'tarjeta' }, 'Para usarlas hay que actualizar antes Apps Script.')];
  }
  return vistaColeccion({
    tipo: 'promocion', lista: 'promociones', titulo: 'Promociones de la tarjeta', singular: 'promoción', nuevo: 'Nueva promoción', anadir: 'Crear promoción',
    ayuda: 'Cada promoción tiene sus sellos y su premio. Ejemplo: «Vermut»: cada combo de vermut da un sello; con 3 sellos, el cuarto gratis. El cliente lleva todas en la misma tarjeta.',
    noFoto: true,
    nombre: x => x.nombre,
    detalle: x => [`${x.sellos} sellos → ${x.premio}`, x.desde && `desde el ${fechaLarga(x.desde)}`, x.hasta && `hasta el ${fechaLarga(x.hasta)}`].filter(Boolean).join(' · '),
    campos: x => [
      campo('Nombre de la promoción', { name: 'nombre', value: x.nombre, required: true, maxlength: '60', placeholder: 'Ejemplo: Combos de vermut' }),
      campo('¿Cuándo se da un sello?', { name: 'condicion', value: x.condicion, required: true, maxlength: '120', placeholder: 'Ejemplo: por cada combo de vermut' }),
      campo('Sellos para conseguir el premio (de 2 a 20)', { name: 'sellos', type: 'number', value: x.sellos || '3', min: '2', max: '20', required: true }),
      campo('Premio', { name: 'premio', value: x.premio, required: true, maxlength: '120', placeholder: 'Ejemplo: el cuarto combo gratis' }),
      campo('Empieza el (opcional)', { name: 'desde', type: 'date', value: x.desde }),
      campo('Termina el (opcional)', { name: 'hasta', type: 'date', value: x.hasta }),
      campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: x.orden || '100', min: '1', max: '999' })
    ]
  }, datos, token, alFallar, repintar);
}
