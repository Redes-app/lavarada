/** Pantallas a las que llevan los iconos de Inicio: novedades, promociones y menús especiales. */
import { t, tc } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { titulo, tarjetaMenu, tarjetaNovedad } from './componentes.js';
import { bloqueCompartir } from './compartir.js';
import { marca } from '../shared/marca.js';

const vacio = texto => h('p', { class: 'tarjeta centrada' }, texto);

export function vistaNovedades(datos) {
  const lista = (datos.novedades || []).filter(n => n.tipo !== 'Promoción');
  return [titulo(t('Novedades y eventos'), t('Lo último en {0}', marca.nombre)),
    ...(lista.length ? lista.map(tarjetaNovedad) : [vacio(t('Muy pronto tendremos novedades.'))])];
}

export function vistaPromociones(datos) {
  const lista = (datos.novedades || []).filter(n => n.tipo === 'Promoción');
  return [titulo(t('Promociones'), t('Ofertas para disfrutar')),
    ...(lista.length ? lista.map(tarjetaNovedad) : [vacio(t('Ahora mismo no hay promociones.'))])];
}

export function vistaEspeciales(datos) {
  const lista = datos.especiales || [];
  return [titulo(t('Menús especiales'), t('Para ocasiones y grupos')),
    ...(lista.length ? lista.map(m => tarjetaMenu(m, false, true)) : [vacio(t('Ahora mismo no hay menús especiales.'))])];
}

/** Un menú especial concreto, el que abre su propio icono. */
export function vistaEspecial(datos, repintar, id) {
  const menu = (datos.especiales || []).find(m => m.id === id);
  if (!menu) return vistaEspeciales(datos);
  return [titulo(tc(menu.nombre), t('Menú especial')), tarjetaMenu(menu, true),
    ...bloqueCompartir(t('Compartir este menú'), tc(menu.nombre), '#esp-' + id)];
}
