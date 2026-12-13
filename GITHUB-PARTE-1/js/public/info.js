import { t } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { telefono, enlaceWhatsApp, enlaceMapa } from '../shared/formato.js';
import { titulo, boton, redes, valorar } from './componentes.js';
import { tablaHorarios } from './horarios.js';
import { listaPreguntas } from './preguntas.js';
import { marca } from '../shared/marca.js';
import { VERSION } from '../shared/version.js';

export function vistaInfo(datos) {
  const a = datos.ajustes;
  return [
    titulo(t('Ven a vernos'), t('Información')),
    h('div', { class: 'tarjeta centrada' }, h('h3', {}, t('Dónde estamos')), h('p', {}, a.direccion),
      boton(t('Cómo llegar'), enlaceMapa(a.direccion), 'oro')),
    tablaHorarios(datos.horarios),
    datos.preguntas?.length > 0 && [h('h3', { class: 'seccion' }, t('Preguntas frecuentes')), listaPreguntas(datos.preguntas)],
    h('div', { class: 'tarjeta centrada' }, h('h3', {}, t('Hablemos')),
      boton(t('Llamar al {0}', telefono(a.telefono)), 'tel:+34' + a.telefono, 'linea'),
      boton(t('Abrir WhatsApp'), enlaceWhatsApp(a.whatsapp, t('Hola, {0}.', marca.nombre)))),
    valorar(a),
    redes(a, datos.redes),
    h('p', { class: 'nota' }, h('a', { href: '#privacidad' }, t('Política de privacidad'))),
    h('p', { class: 'nota centrada' }, `${t('Versión de la app')}: ${VERSION}`)
  ];
}
