import { h } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { campo, desplegable } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

export function vistaNovedades(...argumentos) {
  return vistaColeccion({
    tipo: 'novedad', lista: 'novedades', titulo: 'Novedades', singular: 'publicación', nuevo: 'Nueva publicación', anadir: 'Añadir novedad, evento o promoción',
    ayuda: 'Aparecen en el inicio de la app. No se envía ningún mensaje a los clientes.',
    nombre: n => n.titulo,
    detalle: n => [n.tipo, n.fecha && fechaLarga(n.fecha), n.hasta && `visible hasta el ${fechaLarga(n.hasta)}`].filter(Boolean).join(' · '),
    campos: n => [
      desplegable('Tipo', 'tipo', ['Novedad', 'Evento', 'Promoción'], n.tipo),
      campo('Título', { name: 'titulo', value: n.titulo, required: true, maxlength: '80' }),
      campo('Texto', { name: 'texto', type: 'textarea', rows: '5', value: n.texto, maxlength: '500' }),
      campo('Fecha del evento (opcional)', { name: 'fecha', type: 'date', value: n.fecha }),
      campo('Mostrar hasta (opcional; después se oculta sola)', { name: 'hasta', type: 'date', value: n.hasta }),
      h('p', { class: 'nota' }, 'La foto es opcional.')
    ]
  }, ...argumentos);
}
