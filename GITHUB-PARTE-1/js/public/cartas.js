/** Los tres iconos de cartas (Carta, Bocadillos y desayunos, Bebidas y cafetería): tarjetas de sección como «Nuestra carta». */
import { h, foto } from '../shared/dom.js';
import { t, tc } from '../shared/idiomas.js';
import { marca } from '../shared/marca.js';
import { GRUPOS, seccionesDeGrupo, grupoDe } from '../shared/bebidas.js';
import { nombresAccesos } from '../shared/modulosInicio.js';
import { titulo } from './componentes.js';
import { vistaCarta } from './carta.js';
import { contenidoSeccion } from './bebidas.js';
import { icono } from '../shared/iconos.js';
import { suplementos } from './suplementos.js';

/** Nombre del icono (el que haya puesto la propietaria o el de siempre). */
export const nombreGrupo = (datos, grupo) => {
  const propio = nombresAccesos(datos?.ajustes?.accesosNombres)[grupo];
  return propio ? tc(propio) : t(GRUPOS[grupo].titulo);
};

const ruta = s => (s.tipo === 'comida' ? '#comida' : '#sec-' + s.id);

/** Pestañas con las secciones del grupo (Bebidas | Cafetería…); no salen si solo hay una. */
const pestanas = (datos, grupo, actual) => {
  const lista = seccionesDeGrupo(datos.secciones, grupo);
  return lista.length > 1 && h('nav', { class: 'pestanas-seccion', 'aria-label': nombreGrupo(datos, grupo) },
    lista.map(s => h('a', { href: ruta(s), 'aria-current': s.id === actual ? 'page' : null }, tc(s.nombre))));
};

const suplementosSeccion = s => suplementos(s?.notas);

/** Portada de la sección, fina, si tiene foto. */
const portada = s => s.foto && foto(s.foto, tc(s.nombre), 'banda-seccion');

/** La comida, con las pestañas del grupo si hay más secciones. */
export function vistaComida(datos, repintar) {
  const seccion = (datos.secciones || []).find(s => s.tipo === 'comida');
  return [seccion && pestanas(datos, 'carta', seccion.id), ...vistaCarta(datos, repintar), suplementosSeccion(seccion)].filter(Boolean);
}

/** Una sección de productos. */
export function vistaSeccion(datos, id) {
  const seccion = (datos.secciones || []).find(s => s.id === id && s.tipo === 'barra');
  if (!seccion) return vistaGrupo('carta', datos);
  const varias = seccionesDeGrupo(datos.secciones, grupoDe(seccion)).length > 1;
  return [titulo(varias ? nombreGrupo(datos, grupoDe(seccion)) : tc(seccion.nombre), t(GRUPOS[grupoDe(seccion)].subtitulo, marca.nombre)),
    pestanas(datos, grupoDe(seccion), seccion.id), portada(seccion), ...contenidoSeccion(datos, seccion), suplementosSeccion(seccion)].filter(Boolean);
}

/** Pantalla de un grupo: se abre directamente la primera sección, con pestañas para pasar a las demás. */
export function vistaGrupo(grupo, datos, repintar) {
  const lista = seccionesDeGrupo(datos.secciones, grupo);
  // Sin secciones (datos de una versión anterior): la carta de siempre.
  if (!datos.secciones) return grupo === 'carta' ? vistaCarta(datos, repintar) : [titulo(nombreGrupo(datos, grupo), ''), h('p', { class: 'tarjeta centrada' }, t('Muy pronto'))];
  if (!lista.length) return [titulo(nombreGrupo(datos, grupo), t(GRUPOS[grupo].subtitulo, marca.nombre)), h('p', { class: 'tarjeta centrada' }, t('Muy pronto'))];
  return lista[0].tipo === 'comida' ? vistaComida(datos, repintar) : vistaSeccion(datos, lista[0].id);
}

/** Icono «Carta y menús»: dos botones grandes, uno para la carta y otro para los menús. */
export function vistaCartaMenus(datos) {
  const conCarta = marca.verCarta === 'si' && (!datos?.secciones || seccionesDeGrupo(datos.secciones, 'carta').length > 0);
  const boton = (nombre, texto, destino) => h('a', { class: 'acceso grande', href: destino }, icono(nombre), h('span', {}, texto));
  return [titulo(nombreMenus(datos), t('Lo que se come hoy y todo lo que sirve la casa.')),
    h('nav', { class: 'accesos dos', 'aria-label': t('Carta y menús') },
      conCarta && boton('carta', t('Nuestra carta'), '#carta'),
      marca.verMenus === 'si' && boton('menus', t('Menús'), '#menus'))];
}

const nombreMenus = datos => {
  const propio = nombresAccesos(datos?.ajustes?.accesosNombres).menus;
  return propio ? tc(propio) : t('Carta y menús');
};
