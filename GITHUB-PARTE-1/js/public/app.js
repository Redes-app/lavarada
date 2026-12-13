/** Arranque de la app del cliente: datos y navegación. */
import { api } from '../api/api.js';
import { h, $, foto } from '../shared/dom.js';
import { registrarServicio, alCambiarInstalacion } from '../shared/pwa.js';
import { vistaInicio } from './inicio.js';
import { vistaMenus } from './menus.js';
import { vistaReservar } from './reservar.js';
import { vistaInfo } from './info.js';
import { vistaTarjeta } from './tarjeta.js';
import { vistaPrivacidad } from './privacidad.js';
import { vistaPerfil } from './perfil.js';
import { vistaGrupo, vistaComida, vistaSeccion, vistaCartaMenus } from './cartas.js';
import { vistaArea } from './area.js';
import { aplicarMarca, marca } from '../shared/marca.js';
import { IDIOMAS, idioma, ponerIdioma, t } from '../shared/idiomas.js';
import { idiomaInicial, recordarIdioma, traducir } from './traductor.js';
import { vistaHorarios } from './horarios.js';
import { vistaPreguntas } from './preguntas.js';
import { vistaNovedades, vistaPromociones, vistaEspeciales, vistaEspecial } from './secciones.js';
import { bandera } from '../shared/banderas.js';
import { botonSubir } from '../shared/subir.js';
import { preguntarAvisos } from './avisos.js';
import { vistaBaja } from './baja.js';
import { vistaCancelar } from './cancelar.js';
import { ponerPlantilla, ponerFijos } from './componentes.js';
import { iniciarEstadisticas } from '../shared/estadisticas.js';

const VISTAS = { horarios: vistaHorarios, preguntas: vistaPreguntas, inicio: vistaInicio, menus: vistaMenus, cartamenus: vistaCartaMenus, carta: d => vistaGrupo('carta', d, pintar), bocadillos: d => vistaGrupo('bocadillos', d, pintar), bebidas: d => vistaGrupo('bebidas', d, pintar), comida: vistaComida, area: vistaArea, reservar: vistaReservar, info: vistaInfo, tarjeta: vistaTarjeta, perfil: vistaPerfil, privacidad: vistaPrivacidad, novedades: vistaNovedades, promociones: vistaPromociones, especiales: vistaEspeciales };
const COPIA = 'laVarada.publico';
let datos = leerCopia();
let problema = '';

function leerCopia() {
  try { return JSON.parse(localStorage.getItem(COPIA)); } catch { return null; }
}

/** Pantallas que la propietaria puede ocultar. */
const OPCIONALES = { especiales: 'verMenus', menus: 'verMenus', cartamenus: 'verCarta', carta: 'verCarta', bocadillos: 'verCarta', bebidas: 'verCarta', comida: 'verCarta', reservar: 'verReservas', tarjeta: 'verTarjeta' };
const disponible = ruta => !OPCIONALES[ruta] || marca[OPCIONALES[ruta]] === 'si';
const actual = () => {
  const ruta = location.hash.slice(1);
  if (/^esp-[a-z0-9]{1,12}$/i.test(ruta) && disponible('menus')) return ruta;
  if (/^sec-[a-z0-9]{1,12}$/i.test(ruta) && disponible('carta')) return ruta;
  if (/^cancelar-[a-z0-9]{20,60}$/i.test(ruta)) return ruta;
  if (/^baja-[a-z0-9]{6,24}-[a-z0-9]{6,40}$/i.test(ruta)) return ruta;
  return ruta in VISTAS && disponible(ruta) ? ruta : 'inicio';
};

const TEMAS = ['mediterraneo', 'clasico', 'arena', 'coral', 'oliva', 'blanco'];
const subir = botonSubir();

function pintarMarca() {
  aplicarMarca(datos?.marca);
  ponerPlantilla(datos?.ajustes?.plantillaMenu);
  ponerFijos(datos?.fijos);
  document.body.dataset.tema = TEMAS.includes(datos?.ajustes?.tema) ? datos.ajustes.tema : 'mediterraneo';
  document.body.dataset.paisaje = datos?.ajustes?.paisaje === 'no' ? 'no' : 'si';
  document.title = marca.nombre;
  const barra = $('.barra');
  barra.querySelectorAll('a').forEach(a => {
    const ruta = a.hash.slice(1);
    a.querySelector('span').textContent = t(a.dataset.texto ||= a.querySelector('span').textContent);
    a.hidden = !disponible(ruta);
  });
  barra.style.gridTemplateColumns = `repeat(${barra.querySelectorAll('a:not([hidden])').length}, 1fr)`;
  barra.setAttribute('aria-label', t('Principal'));
  subir.setAttribute('aria-label', t('Volver arriba'));
  const portada = $('.portada');
  pintarIdiomas(portada);
  portada.querySelector('.portada-foto')?.remove();
  portada.classList.toggle('con-foto', Boolean(marca.portada));
  if (marca.portada) portada.append(foto(marca.portada, '', 'portada-foto'));
}

function pintarIdiomas(portada) {
  portada.querySelector('.idiomas')?.remove();
  portada.append(h('div', { class: 'idiomas', role: 'group', 'aria-label': t('Idioma') }, Object.entries(IDIOMAS).map(([codigo, nombre]) =>
    h('button', {
      type: 'button', lang: codigo, title: nombre, 'aria-label': nombre, 'aria-pressed': String(codigo === idioma()),
      onclick: () => cambiarIdioma(codigo)
    }, bandera(codigo)))));
}

function cambiarIdioma(codigo) {
  ponerIdioma(codigo);
  recordarIdioma(codigo);
  document.documentElement.lang = codigo;
  pintar();
  traducir(pintar);
}

function pintar() {
  pintarMarca();
  const ruta = actual();
  document.body.dataset.vista = ruta;
  document.querySelectorAll('.barra a').forEach(a =>
    a.toggleAttribute('aria-current', a.hash === '#' + (['comida', 'bocadillos', 'bebidas', 'cartamenus'].includes(ruta) || ruta.startsWith('sec-') ? 'carta' : ruta)));
  const espera = h('div', { class: 'tarjeta centrada', role: 'status' },
    h('p', {}, problema ? t(problema) : t('Preparando la información…')),
    problema && h('button', { class: 'boton linea', onclick: cargar }, t('Volver a intentar')));
  const partes = datos || ruta === 'inicio' ? (ruta.startsWith('esp-') ? vistaEspecial(datos, pintar, ruta.slice(4)) : ruta.startsWith('sec-') ? vistaSeccion(datos, ruta.slice(4)) : ruta.startsWith('baja-') ? vistaBaja(ruta, pintar) : ruta.startsWith('cancelar-') ? vistaCancelar(ruta, pintar) : VISTAS[ruta](datos, pintar)) : [];
  const atras = ruta !== 'inicio' && h('button', {
    type: 'button', class: 'volver',
    onclick: () => { if (history.length > 1) history.back(); else location.hash = '#inicio'; }
  }, '‹ ' + t('Volver'));
  $('#contenido').replaceChildren(...[atras, partes, !datos && espera,
    datos && problema && h('p', { class: 'nota', role: 'status' }, t('Sin conexión: mostramos la última información guardada.'))].flat(Infinity).filter(Boolean));
}

async function cargar() {
  problema = '';
  pintar();
  try {
    datos = await api.obtenerPublico();
    try { localStorage.setItem(COPIA, JSON.stringify(datos)); } catch { /* almacenamiento no disponible */ }
  } catch (e) {
    problema = e.message;
  }
  pintar();
  if (!problema) { traducir(pintar); if (actual() === 'inicio') setTimeout(() => preguntarAvisos(datos), 3500); }
}

document.addEventListener('avisos-cambiados', () => pintar());
const escribiendo = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
let recargaPendiente = false;
const recargar = () => { if (escribiendo()) { recargaPendiente = true; return; } location.reload(); };

/** Mira en silencio si hay algo nuevo y solo redibuja si ha cambiado y la persona no está escribiendo. */
async function refrescar() {
  if (document.hidden || !datos) return;
  try {
    const nuevo = await api.obtenerPublico();
    if (JSON.stringify(nuevo) === JSON.stringify(datos)) return;
    datos = nuevo;
    try { localStorage.setItem(COPIA, JSON.stringify(datos)); } catch { /* almacenamiento no disponible */ }
    if (escribiendo()) { cambioPendiente = true; return; }
    pintar();
    traducir(pintar);
  } catch { /* sin conexión: se queda lo que ya se ve */ }
}
let cambioPendiente = false;
setInterval(refrescar, 60000);
addEventListener('online', refrescar);
addEventListener('focus', refrescar);
// Una versión nueva de la app se instala sola y se aplica en cuanto se puede, sin pedir nada.
if ('serviceWorker' in navigator) {
  const instalada = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (instalada) recargar(); });
  // Además de avisar al servicio, se compara la versión publicada con la cargada: si hay una nueva, la app se recarga sola.
  const versionPublicada = () => fetch('/sw.js', { cache: 'no-store' }).then(r => r.text()).then(x => x.match(/CACHE = '([^']+)'/)?.[1] || '').catch(() => '');
  let versionCargada = '';
  versionPublicada().then(v => { versionCargada = v; });
  const buscarVersion = async () => {
    navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {});
    const v = await versionPublicada();
    if (versionCargada && v && v !== versionCargada) recargar();
  };
  setInterval(buscarVersion, 120000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarVersion(); });
  addEventListener('focus', buscarVersion);
  addEventListener('online', buscarVersion);
}
addEventListener('focusout', () => setTimeout(() => {
  if (escribiendo()) return;
  if (recargaPendiente) location.reload();
  else if (cambioPendiente) { cambioPendiente = false; pintar(); traducir(pintar); }
}, 300));

addEventListener('hashchange', () => { pintar(); scrollTo(0, 0); $('#contenido h2')?.focus({ preventScroll: true }); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
alCambiarInstalacion(pintar);
registrarServicio();
iniciarEstadisticas();
ponerIdioma(idiomaInicial());
document.documentElement.lang = idioma();
traducir(pintar, { soloCopia: true });
cargar();
