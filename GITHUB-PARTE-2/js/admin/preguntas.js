/** Preguntas frecuentes que ven los clientes en Información. */
import { h } from '../shared/dom.js';
import { campo } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

export function vistaPreguntas(datos, token, alFallar, repintar) {
  if (!datos.preguntas) {
    return [h('h2', {}, 'Preguntas frecuentes'), h('p', { class: 'tarjeta' }, 'Para usarlas hay que actualizar antes Apps Script.')];
  }
  return vistaColeccion({
    tipo: 'pregunta', lista: 'preguntas', titulo: 'Preguntas frecuentes', singular: 'pregunta', nuevo: 'Nueva pregunta', anadir: 'Añadir pregunta',
    ayuda: 'Aparecen en Información, para que el cliente resuelva sus dudas.',
    noFoto: true,
    nombre: q => q.pregunta,
    detalle: q => q.respuesta,
    campos: q => [
      campo('Pregunta', { name: 'pregunta', value: q.pregunta, required: true, maxlength: '120' }),
      campo('Respuesta', { name: 'respuesta', type: 'textarea', rows: '4', value: q.respuesta, required: true, maxlength: '500' }),
      campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: q.orden || '100', min: '1', max: '999' })
    ]
  }, datos, token, alFallar, repintar);
}
