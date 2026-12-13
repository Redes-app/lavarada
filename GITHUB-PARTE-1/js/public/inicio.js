import { t, tc } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { instalada, esIOS, puedeInstalar, instalar } from '../shared/pwa.js';
import { hoy } from './estado.js';
import { marca } from '../shared/marca.js';
import { redes, valorar } from './componentes.js';
import { bloqueCompartir } from './compartir.js';
import { chef } from './chef.js';
import { galeria } from './galeria.js';
import { icono } from '../shared/iconos.js';
import { seccionesDeGrupo } from '../shared/bebidas.js';
import { ordenAccesos, ordenInicio, nombresAccesos } from '../shared/modulosInicio.js';

const acceso = (nombre, texto, destino, extra = '') => h('a', { class: 'acceso' + extra, href: destino }, icono(nombre), h('span', {}, texto));

/** Un icono de acceso según su identificador; null si esa sección está desactivada. */
function botonAcceso(x, datos) {
  const nombre = nombresAccesos(datos?.ajustes.accesosNombres)[x.id];
  const etiqueta = por => (nombre ? tc(nombre) : t(por));
  const conSecciones = grupo => marca.verCarta === 'si' && (!datos?.secciones || seccionesDeGrupo(datos.secciones, grupo).length > 0);
  const caso = {
    menus: () => {
      const conMenus = marca.verMenus === 'si', conCarta = conSecciones('carta');
      if (conMenus && conCarta) return acceso('carta', etiqueta('Carta y menús'), '#cartamenus');
      if (conCarta) { const propio = nombresAccesos(datos?.ajustes.accesosNombres).carta; return acceso('carta', propio ? tc(propio) : t('Carta'), '#carta'); }
      return conMenus && acceso('menus', etiqueta('Menús'), '#menus');
    },
    bocadillos: () => conSecciones('bocadillos') && datos?.secciones && acceso('bocadillos', etiqueta('Bocadillos y desayunos'), '#bocadillos'),
    bebidas: () => conSecciones('bebidas') && datos?.secciones && acceso('bebidas', etiqueta('Bebidas y cafetería'), '#bebidas'),
    reservar: () => marca.verReservas === 'si' && acceso('reservar', etiqueta('Reservar mesa'), '#reservar'),
    area: () => acceso('perfil', etiqueta('Mi área'), '#area'),
    info: () => acceso('info', etiqueta('Información'), '#info')
  }[x.id];
  return caso ? caso() : null;
}

function bloqueInstalar() {
  if (instalada()) return null;
  if (puedeInstalar()) return h('aside', { class: 'instalar-banner' },
    h('p', {}, h('strong', {}, t('Lleva {0} en tu móvil', marca.nombre)), h('small', {}, t('Carta, menús y reservas a un toque'))),
    h('button', { class: 'boton oro', onclick: instalar }, t('Instalar la app')));
  if (esIOS()) return h('aside', { class: 'instalar-banner' },
    h('p', {}, h('strong', {}, t('Lleva {0} en tu iPhone', marca.nombre)),
      h('small', {}, t('En Safari, pulsa Compartir y después «Añadir a pantalla de inicio».'))));
  return null;
}

export function vistaInicio(datos) {
  const d = datos && hoy(datos);
  const bloques = {
    galeria: () => galeria(datos?.fotos),
    intro: () => h('section', { class: 'intro' }, h('h2', {}, tc(marca.titulo)), marca.descripcion && h('p', {}, tc(marca.descripcion))),
    redes: () => datos && [valorar(datos.ajustes), redes(datos.ajustes, datos.redes)]
  };
  return [
    d && h('p', { class: 'estado' + (d.estado.abierto ? ' abierto' : '') }, d.estado.texto),
    bloqueInstalar(),
    datos?.ajustes.aviso && h('aside', { class: 'tarjeta aviso' }, h('p', { class: 'sobre' }, t('Aviso')), h('p', {}, tc(datos.ajustes.aviso))),
    marca.verCarta === 'si' && chef(datos?.platos, datos?.sugerencias),
    h('div', { class: 'compartir-inicio' }, bloqueCompartir(t('Compartir {0}', marca.nombre), tc(marca.titulo))),
    h('nav', { class: 'accesos', 'aria-label': t('Accesos directos') }, ordenAccesos(datos?.ajustes.accesosOrden)
      .filter(x => x.visible).map(x => botonAcceso(x, datos)).filter(Boolean)),
    ordenInicio(datos?.ajustes.inicioModulos).filter(m => m.visible).map(m => bloques[m.id]())
  ];
}
