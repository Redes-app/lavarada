import { t, tc, locale } from '../shared/idiomas.js';
import { h, foto } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { hoy } from './estado.js';
import { diaSemana } from '../shared/menu.js';
import { titulo, tarjetaMenu } from './componentes.js';
import { bloqueCompartir } from './compartir.js';
import { marca } from '../shared/marca.js';

/** Fecha elegida por el cliente; se conserva al cambiar de pantalla. */
let elegida = '';

/** Menús que se despliegan al tocarlos, como las categorías de la carta; siguen abiertos aunque la pantalla se actualice. */
const abiertos = new Set(['hoy']);

const azulejo = (clave, nombre, imagen, contenido) => h('details', { class: 'categoria', open: abiertos.has(clave) },
  h('summary', { onclick: e => { if (e.currentTarget.parentNode.open) abiertos.delete(clave); else abiertos.add(clave); } },
    foto(imagen, ''), h('span', {}, nombre)),
  h('div', { class: 'menu-dentro' }, contenido));

/** Menús de un apartado («Especial» o «Evento»). */
const delApartado = (datos, tipo) => (datos.especiales || []).filter(m => (m.apartado || 'Especial') === tipo);

/** Próximos menús de sábado y domingo ya preparados por el equipo, siempre a la vista. */
function finDeSemana(datos, base, mostrado) {
  return (datos.menusDia || []).filter(m => m.fecha >= base.iso && diaSemana(m.fecha) >= 6 && m.fecha !== mostrado)
    .filter(m => [m.primeros, m.segundos, m.postres].some(x => String(x || '').trim()))
    .sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 4);
}

export function vistaMenus(datos, repintar) {
  const base = hoy(datos);
  const fecha = elegida || base.iso;
  const d = hoy(datos, { iso: fecha, dia: diaSemana(fecha), hora: base.hora });
  const finde = finDeSemana(datos, base, fecha);
  // Un solo menú de fin de semana: el preparado para esas fechas, o si no hay, el habitual.
  const esDeFinde = m => /[67]/.test(m.dias || '');
  // Un menú fijo de temporada sustituye al habitual de los días para los que se haya elegido.
  const sustituido = m => (datos.especiales || []).some(e => e.usar && (esDeFinde(m) ? ['Fin de semana', 'Festivos'] : ['Entre semana']).includes(e.usar));
  const otros = datos.menus.filter(m => m.nombre !== d.menu?.nombre && !sustituido(m) && !(finde.length && esDeFinde(m)));
  const esHoy = fecha === base.iso;
  const tiles = [
    d.menu && azulejo('hoy', esHoy ? t('Menú de hoy') : tc(d.menu.nombre), d.menu.foto, tarjetaMenu(d.menu, esHoy)),
    ...finde.map(m => azulejo('fin' + m.fecha, `${t('Menú de fin de semana')} · ${new Date(m.fecha + 'T12:00:00Z').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}`, m.foto,
      tarjetaMenu({ ...m, nombre: `${tc(m.nombre)} · ${fechaLarga(m.fecha, locale())}` }, false))),
    ...otros.map(m => azulejo('otro' + m.nombre, tc(m.nombre), m.foto, tarjetaMenu(m, false))),
    ...delApartado(datos, 'Fijo').filter(m => m.nombre !== d.menu?.nombre).map(m => azulejo('fijo' + m.id, tc(m.nombre), m.foto, tarjetaMenu(m, false))),
    ...delApartado(datos, 'Especial').map(m => azulejo('esp' + m.id, tc(m.nombre), m.foto, tarjetaMenu(m, false))),
    ...delApartado(datos, 'Evento').map(m => azulejo('evt' + m.id, tc(m.nombre), m.foto, tarjetaMenu(m, false)))
  ].filter(Boolean);
  return [
    titulo(t('Nuestros menús'), t('Para cada día')),
    h('label', { class: 'campo' }, t('Consulta el menú de un día'),
      h('input', { type: 'date', value: fecha, min: base.iso, onchange: e => { elegida = e.target.value; repintar(); } })),
    h('p', { class: 'fecha' }, fechaLarga(fecha, locale()) + (d.festivo ? ' · ' + t('festivo') : '')),
    d.menu ? null : h('p', { class: 'tarjeta' }, t('Este día permanecemos cerrados.')),
    tiles.length > 0 && h('p', { class: 'nota' }, t('Toca un menú para verlo')),
    h('div', { class: 'categorias' }, tiles),
    h('p', { class: 'nota' }, t('Los festivos se sirve el menú de fin de semana.')),
    ...bloqueCompartir(t('Compartir los menús'), t('Los menús de {0}', marca.nombre), '#menus')
  ];
}
