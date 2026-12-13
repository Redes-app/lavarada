/** Horarios del local, en tabla y con los días iguales agrupados. */
import { t } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { ahoraEnRoda } from '../shared/fechas.js';
import { enlaceMapa } from '../shared/formato.js';
import { agruparDias, nombreDias } from '../shared/horarios.js';
import { titulo, boton } from './componentes.js';

export function tablaHorarios(horarios) {
  const hoyDia = ahoraEnRoda().dia;
  return h('div', { class: 'tarjeta' }, h('h3', {}, t('Horarios')),
    h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}, t('Día')), h('th', {}, t('Abierto')), h('th', {}, t('Cocina')))),
      h('tbody', {}, agruparDias(horarios).map(({ horario: x, dias }) => h('tr', { class: dias.includes(hoyDia) ? 'hoy' : '' },
        h('th', { scope: 'row' }, nombreDias(dias)),
        x.abierto === 'si'
          ? [h('td', {}, `${x.apertura}–${x.cierre}`), h('td', {}, `${x.cocinaInicio}–${x.cocinaFin}`)]
          : h('td', { colspan: '2' }, t('Cerrado')))))));
}

export function vistaHorarios(datos) {
  return [titulo(t('Horarios'), t('Cuándo venir')), tablaHorarios(datos.horarios),
    boton(t('Cómo llegar'), enlaceMapa(datos.ajustes.direccion), 'oro')];
}
