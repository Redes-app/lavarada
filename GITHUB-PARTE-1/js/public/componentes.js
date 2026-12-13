import { t, tc, locale } from '../shared/idiomas.js';
import { h, foto } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { euros } from '../shared/formato.js';
import { bloques, todosLosPlatos, APARTADOS, platos } from '../shared/menu.js';
import { delMenu, separar } from '../shared/alergenos.js';
import { iconoAlergeno } from '../shared/iconosAlergenos.js';
import { CONFIG } from '../config.js';
import { icono, REDES } from '../shared/iconos.js';
import { contar, contarAlVer } from '../shared/estadisticas.js';

/** Aspecto elegido por el equipo para los menús: clasica, pizarra, elegante o minimal. */
let plantilla = 'clasica';
export const ponerPlantilla = nombre => { plantilla = ['pizarra', 'elegante', 'minimal'].includes(nombre) ? nombre : 'clasica'; };

/** A partir de aquí el texto de una novedad se despliega al tocar. */
const LARGO = 90;

export const titulo = (texto, sobre) => h('header', { class: 'titulo' },
  sobre && h('p', { class: 'sobre' }, sobre), h('h2', { tabindex: '-1' }, texto), h('span', { class: 'ola', 'aria-hidden': 'true' }));

/** Iconos junto al plato. Solo se muestran alérgenos que el equipo ha confirmado. */
export const iconosPlato = (revisados, texto, conNombre = false) => revisados === 'si' && separar(texto).length
  ? h('span', { class: 'contiene' }, separar(texto).map(x => conNombre
    ? h('span', { class: 'chip-alergeno' }, iconoAlergeno(x, true), tc(x)) : iconoAlergeno(x))) : null;

/** Foto pequeña que se amplía al tocarla. */
export function fotoAmpliable(direccion, descripcion) {
  if (!direccion) return null;
  const imagen = foto(direccion, descripcion, 'miniatura-plato');
  const boton = h('button', { type: 'button', class: 'ampliar', 'aria-label': t('Ver foto grande') }, imagen);
  boton.addEventListener('click', () => {
    const cuadro = h('dialog', { class: 'foto-grande', onclick: () => cuadro.close(), onclose: () => cuadro.remove() },
      h('img', { src: direccion, alt: descripcion, referrerpolicy: 'no-referrer' }), h('p', {}, descripcion));
    document.body.append(cuadro);
    if (cuadro.showModal) cuadro.showModal(); else cuadro.setAttribute('open', '');
  });
  return boton;
}

/** Explica los iconos que aparecen en una carta o un menú. */
export function leyendaAlergenos(textos) {
  const nombres = [...new Set(textos.flatMap(separar))];
  return nombres.length ? h('ul', { class: 'leyenda', 'aria-label': t('Leyenda de alérgenos') },
    nombres.map(x => h('li', {}, iconoAlergeno(x, true), tc(x)))) : null;
}

export const avisoAlergenos = revisados => h('p', { class: 'nota' }, revisados === 'si'
  ? t('Si tienes alguna alergia o intolerancia, avisa al personal.') : t('Alérgenos: consulta al personal.'));

export const marcaAgotado = () => h('span', { class: 'sello-agotado' }, t('Agotado'));

/** Platos fijos del menú (siempre presentes): se guardan al recibir los datos. */
let fijos = [];
export const ponerFijos = lista => { fijos = Array.isArray(lista) ? lista : []; };

/** Mezcla los platos fijos con los del día: los de «arriba» antes y los de «abajo» después, en su apartado. */
function conFijos(menu) {
  if (!fijos.length || menu.apartados !== undefined || menu.sinFijos === 'si') return menu;
  // «sinFijos» puede traer la lista de los fijos que se quitan ese día.
  const quitados = String(menu.sinFijos || '').split('|');
  const activos = fijos.filter(f => !quitados.includes(f.id));
  if (!activos.length) return menu;
  // Sin platos del día no hay menú: los fijos solos no se enseñan.
  const nombresFijos = fijos.map(f => f.nombre);
  if (!APARTADOS.some(([k]) => platos(menu[k]).some(x => !nombresFijos.includes(x)))) return menu;
  const copia = { ...menu };
  for (const [clave] of APARTADOS) {
    const propios = activos.filter(f => f.apartado === clave);
    if (!propios.length) continue;
    const nombres = f => platos(f).filter(x => !propios.some(p => p.nombre === x));
    copia[clave] = [...propios.filter(f => f.posicion !== 'abajo').map(f => f.nombre), ...nombres(menu[clave]),
      ...propios.filter(f => f.posicion === 'abajo').map(f => f.nombre)].join('\n');
  }
  return copia;
}

/** Platos, precio y avisos de un menú. */
const cuerpoMenu = (original, conPrecio) => {
  const menu = conFijos(original);
  const lista = bloques(menu);
  const nombres = todosLosPlatos(menu);
  const delFijo = x => fijos.find(f => f.nombre === x && f.alergenos);
  const agotados = JSON.parse(menu.agotados || '[]');
  return [
    lista.map((b, i) => h('section', { class: 'apartado' },
      b.seccion !== lista[i - 1]?.seccion && h('h4', {}, tc(b.seccion)),
      b.grupo && h('h5', {}, tc(b.grupo)),
      h('ul', {}, b.platos.map(x => h('li', { class: agotados.includes(x) ? 'agotado' : null },
        h('span', { class: 'nombre-plato' }, tc(x), agotados.includes(x) && marcaAgotado()),
        delFijo(x) ? iconosPlato('si', delFijo(x).alergenos) : iconosPlato(menu.alergenosRevisados, delMenu(menu)[x])))))),
    conPrecio && menu.precio && h('p', { class: 'precio' }, euros(menu.precio)),
    h('p', {}, tc(menu.condiciones)),
    menu.pdf && h('a', { class: 'boton linea', href: menu.pdf, target: '_blank', rel: 'noopener' }, t('Ver el menú en PDF')),
    leyendaAlergenos(nombres.map(x => delFijo(x)?.alergenos || (menu.alergenosRevisados === 'si' ? delMenu(menu)[x] : ''))),
    nombres.length > 0 && avisoAlergenos(menu.alergenosRevisados)
  ];
};

/**
 * El menú de hoy se ve entero. Los demás (otros días, especiales, eventos) son tarjetas pequeñas
 * con foto en miniatura, nombre y precio que se despliegan al tocarlas.
 */
export const tarjetaMenu = (menu, esHoy, plegable = false) => {
  if (plegable) {
    return h('details', { class: `tarjeta menu compacto plantilla-${plantilla}`, ontoggle: e => { if (e.target.open) contar('menu', menu.nombre, true); } },
      h('summary', {},
        menu.foto ? foto(menu.foto, '', 'mini') : h('span', { class: 'mini sin-foto', 'aria-hidden': 'true' }, '⚓'),
        h('span', { class: 'resumen' }, h('strong', {}, tc(menu.nombre)),
          menu.cuando && h('small', {}, tc(menu.cuando)), menu.precio && h('b', {}, euros(menu.precio)))),
      cuerpoMenu(menu, false));
  }
  return contarAlVer(h('article', { class: `tarjeta menu plantilla-${plantilla}` + (esHoy ? ' destacada' : '') },
    esHoy && h('p', { class: 'etiqueta' }, t('Hoy')),
    foto(menu.foto, tc(menu.nombre)),
    h('h3', {}, tc(menu.nombre)),
    menu.cuando && h('p', { class: 'cuando' }, tc(menu.cuando)),
    cuerpoMenu(menu, true)), 'menu', menu.nombre);
};

export const boton = (texto, href, clase = '') => h('a', {
  class: 'boton ' + clase, href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})
}, texto);

/** Dibujos genéricos que acompañan al nombre de cada red. */
const TRAZOS = {
  foto: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  charla: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  estrella: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.8-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8z'
};
function dibujo(nombre) {
  const plantilla = document.createElement('template');
  plantilla.innerHTML = `<svg class="icono-boton" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[nombre]}"/></svg>`;
  return plantilla.content.firstChild;
}

/** Redes: solo iconos. Instagram y Facebook vienen de Ajustes; el resto, de la lista de redes del equipo. */
export function redes({ instagram, facebook }, otras = []) {
  const lista = [
    instagram && { tipo: 'instagram', nombre: 'Instagram', url: 'https://www.instagram.com/' + instagram },
    facebook && { tipo: 'facebook', nombre: 'Facebook', url: 'https://www.facebook.com/' + facebook },
    ...otras
  ].filter(Boolean);
  if (!lista.length) return null;
  return h('div', { class: 'tarjeta centrada redes' }, h('h3', {}, t('Síguenos')),
    h('div', { class: 'iconos-redes' }, lista.map(r => {
      const a = h('a', { class: 'icono-red', href: r.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': r.nombre, title: r.nombre });
      a.append(icono(r.tipo in REDES ? r.tipo : 'otra'));
      return a;
    })));
}

/** Botón para dejar una reseña: usa el enlace del equipo o, si no hay, la ficha de Google Maps. */
export function valorar({ resenas, resenasDestacadas }) {
  const enlace = resenas || CONFIG.fichaGoogle;
  const opiniones = String(resenasDestacadas || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const i = l.indexOf('|');
    return i === -1 ? { texto: l, autor: '' } : { autor: l.slice(0, i).trim(), texto: l.slice(i + 1).trim() };
  });
  if (!enlace && !opiniones.length) return null;
  const a = enlace && boton(t('Valóranos en Google'), enlace, 'oro con-icono');
  if (a) a.prepend(dibujo('estrella'));
  return h('div', { class: 'tarjeta centrada' }, h('h3', {}, t('¿Qué te ha parecido?')),
    opiniones.map(o => h('blockquote', { class: 'opinion' }, h('p', { class: 'estrellas', 'aria-label': t('5 estrellas') }, '★★★★★'),
      h('p', {}, '«' + o.texto + '»'), o.autor && h('footer', {}, '— ' + o.autor + ' · Google'))), a);
}

export const tarjetaNovedad = n => h('article', { class: 'tarjeta novedad' },
  foto(n.foto, tc(n.titulo)),
  h('p', { class: 'sobre' }, tc(n.tipo)), h('h3', {}, tc(n.titulo)),
  n.fecha && h('p', { class: 'cuando' }, fechaLarga(n.fecha, locale())),
  n.texto && (n.texto.length > LARGO
    ? h('details', {}, h('summary', {}, t('Leer más')), h('p', {}, tc(n.texto)))
    : h('p', {}, tc(n.texto))));
