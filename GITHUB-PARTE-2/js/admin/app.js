/** Arranque y navegación de la zona privada. */
import { VERSION } from '../shared/version.js';
import { botonSubir } from '../shared/subir.js';
import { api } from '../api/api.js';
import { h, $ } from '../shared/dom.js';
import { registrarServicio } from '../shared/pwa.js';
import { vistaAcceso, vistaClave } from './acceso.js';
import { vistaHorarios } from './horarios.js';
import { vistaAjustes } from './ajustes.js';
import { vistaMenuDia } from './menuDia.js';
import { vistaPrecios } from './precios.js';
import { vistaCarta } from './carta.js';
import { vistaEspeciales } from './especiales.js';
import { vistaPortadasCarta } from './portadasCarta.js';
import { vistaPreguntas } from './preguntas.js';
import { vistaFijos } from './fijos.js';
import { vistaInicioAdmin } from './inicio.js';
import { vistaMesas } from './mesas.js';
import { vistaRedes } from './redes.js';
import { vistaPrepararAvisos } from './avisos.js';
import { vistaClientes } from './clientes.js';
import { vistaCartasAdmin } from './cartas.js';
import { vistaReservas } from './reservas.js';
import { vistaSugerencias } from './sugerencias.js';
import { vistaNovedades } from './novedades.js';
import { vistaGaleria } from './galeria.js';
import { vistaTarjetas } from './tarjetas.js';
import { vistaQR } from './qr.js';
import { vistaEstadisticas } from './estadisticas.js';
import { vistaTraducciones } from './traducciones.js';
import { vistaPromociones } from './promociones.js';
import { cerrarFichas } from './coleccion.js';
import { vistaMarca } from './marca.js';
import { vistaPortada } from './portada.js';
import { vistaFunciones } from './funciones.js';
import { vistaUsuarios } from './usuarios.js';
import { vistaCopias } from './copias.js';
import { vistaComprobar } from './comprobar.js';
import { activarAyudaBloques, botonAyuda } from './ayuda.js';
import { aplicarMarca } from '../shared/marca.js';
import * as sesion from './sesion.js';

const SECCIONES = {
  inicio: ['Pantalla de inicio', 'Ordenar y ocultar bloques', vistaInicioAdmin],
  menu: ['Menú del día', 'Platos y publicación para redes', vistaMenuDia],
  categorias: ['Imagen de cada categoría', 'La foto de cada categoría de la carta', vistaPortadasCarta],
  especiales: ['Menús especiales', 'Grupos, Navidad, Sant Joan', vistaEspeciales],
  tarjetas: ['Tarjeta de sellos', 'Poner sellos y canjear premios', vistaTarjetas],
  promociones: ['Promociones de sellos', 'Vermut, menús… cada una con su premio', vistaPromociones],
  reservas: ['Reservas', 'Libro de reservas con el plano de mesas', vistaReservas],
  clientes: ['Clientes', 'Perfiles, promociones y cumpleaños', vistaClientes],
  mesas: ['Plano de mesas', 'Zonas y mesas del local', vistaMesas],
  fijos: ['Platos fijos', 'Siempre en el menú: primeros, segundos…', vistaFijos],
  sugerencias: ['Sugerencias del chef', 'Escribe las tuyas', vistaSugerencias],
  carta: ['Carta', 'Platos, precios y fotos', vistaCarta],
  cartas: ['Bebidas, cafetería y bocadillos', 'Categorías, productos, suplementos y Excel', vistaCartasAdmin],
  novedades: ['Novedades', 'Eventos y promociones', vistaNovedades],
  preguntas: ['Preguntas frecuentes', 'Aparcamiento, mascotas…', vistaPreguntas],
  fotos: ['Fotos', 'Galería del bar', vistaGaleria],
  precios: ['Precios de menús', 'Entre semana y fin de semana', vistaPrecios],
  horarios: ['Horarios', 'Apertura y cocina', vistaHorarios],
  traducciones: ['Traducciones', 'Todos los textos en 4 idiomas', vistaTraducciones],
  estadisticas: ['Estadísticas', 'Visitas, instalaciones, reservas', vistaEstadisticas],
  qr: ['Código QR', 'Descargar en PNG y PDF', vistaQR],
  ajustes: ['Contacto y redes', 'Teléfono, correo, Instagram, Facebook y más redes', (d, t, alFallar, repintar) => [vistaAjustes(d, t, alFallar, repintar), vistaRedes(d, t, alFallar, repintar)]],
  comprobar: ['Comprobar que todo funciona', 'Revisa en un toque que todo esté en marcha', vistaComprobar],
  clave: ['Contraseña', 'Cambiar la tuya', (d, t, alFallar) => vistaClave(iniciar, alFallar)]
};
/** Solo visibles para la propietaria. El servidor comprueba además el permiso. */
const PROPIETARIA = {
  marca: ['Marca', 'Nombre, logotipo y colores', vistaMarca],
  portada: ['Textos y portada', 'Foto, frases y hashtags', vistaPortada],
  funciones: ['Funciones', 'Activar o desactivar apartados', vistaFunciones],
  usuarios: ['Usuarios', 'Accesos y contraseñas', vistaUsuarios],
  avisos: ['Notificaciones', 'Preparar los avisos en el móvil (una vez)', vistaPrepararAvisos],
  copias: ['Copias de seguridad', 'Copiar ahora y recuperar datos', vistaCopias]
};
/** Apartados que dependen de una función activada. */
const REQUIERE = { menu: 'verMenus', precios: 'verMenus', especiales: 'verMenus', carta: 'verCarta', cartas: 'verCarta', categorias: 'verCarta', tarjetas: 'verTarjeta', promociones: 'verTarjeta' };
/** El panel se ordena como la app de los clientes: un bloque por cada icono. Un bloque con un solo apartado abre directo. */
const GRUPOS_ADMIN = {
  carta: ['Carta y menús', 'Platos, suplementos, menú del día, menús especiales', ['carta', 'categorias', 'menu', 'precios', 'especiales', 'fijos', 'sugerencias']],
  bebidas: ['Bebidas, cafetería y bocadillos', 'Categorías, productos, suplementos y Excel', ['cartas']],
  reservas: ['Reservas', 'Libro de reservas y plano de mesas', ['reservas', 'mesas']],
  clientes: ['Clientes y fidelidad', 'Perfiles, enviar promociones, tarjeta de sellos', ['clientes', 'tarjetas', 'promociones']],
  info: ['Información y redes', 'Horarios, contacto y redes, novedades, fotos, QR', ['horarios', 'ajustes', 'novedades', 'fotos', 'preguntas', 'qr']],
  config: ['Ajustes', 'Pantalla de inicio, comprobar todo, traducciones, estadísticas, contraseña', ['inicio', 'comprobar', 'traducciones', 'estadisticas', 'clave']]
};
const DIARIO = ['menu', 'reservas'];
/** Palabras que la gente usa para buscar cada apartado, además de su título. */
const PALABRAS = {
  carta: 'platos suplementos notas categoria burger carnes tapas alergenos precios traducir',
  categorias: 'foto portada categoria seccion',
  menu: 'menu dia hoy primeros segundos postres redes publicar',
  precios: 'precio menu fin de semana entre semana',
  especiales: 'menu especial navidad grupos san juan',
  fijos: 'platos fijos siempre',
  sugerencias: 'recomendaciones estrella chef sugerencias foto',
  cartas: 'bebidas cafeteria bocadillos desayunos vinos cervezas aperitivos cocteles suplementos hielo notas excel categoria',
  reservas: 'reservas mesas llegan whatsapp',
  mesas: 'plano mesas zonas terraza',
  clientes: 'clientes perfiles cumpleanos obsequio promociones enviar correo whatsapp cartel',
  tarjetas: 'tarjeta sellos fidelidad premio canjear',
  promociones: 'promociones sellos vermut premio',
  horarios: 'horario apertura cocina cierre',
  ajustes: 'contacto redes correo telefono instagram facebook direccion resenas google',
  novedades: 'novedades eventos promociones',
  fotos: 'fotos galeria',
  preguntas: 'preguntas frecuentes aparcamiento mascotas',
  qr: 'qr cartel mesa cristal',
  inicio: 'inicio pantalla iconos ordenar bloques',
  traducciones: 'traducciones idiomas catalan ingles frances aleman',
  estadisticas: 'estadisticas visitas instalaciones',
  clave: 'contrasena clave password',
  marca: 'marca logotipo colores nombre',
  portada: 'portada textos frases hashtags',
  funciones: 'funciones activar desactivar',
  usuarios: 'usuarios accesos david ivan',
  avisos: 'notificaciones avisos movil cloudflare worker',
  comprobar: 'comprobar revisar funciona error problema diagnostico ayuda',
  copias: 'copia seguridad backup restaurar recuperar perdido borrado'
};
const RECIENTES = 'laVarada.adminRecientes';
const leerRecientes = () => { try { return JSON.parse(localStorage.getItem(RECIENTES) || '[]').filter(x => typeof x === 'string'); } catch { return []; } };
const anotarReciente = id => { try { localStorage.setItem(RECIENTES, JSON.stringify([id, ...leerRecientes().filter(x => x !== id)].slice(0, 5))); } catch { /* sin almacenamiento: no pasa nada */ } };
const sinTildes = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Bloque al que pertenece un apartado, salvo que sea el único de su bloque (entonces se abre directo). */
const grupoDe = id => Object.entries(GRUPOS_ADMIN).find(([, g]) => g[2].includes(id) && g[2].length > 1)?.[0] || '';
let datos = null;
let seccion = '';
let grupo = '';

const mostrar = (...nodos) => $('#contenido').replaceChildren(...nodos.flat(Infinity).filter(Boolean));

function fallo(error) {
  if (error.codigo === 'SESION') cerrar(error.message);
}

function cerrar(aviso) {
  sesion.borrar();
  datos = null;
  seccion = '';
  grupo = '';
  $('#menu').replaceChildren();
  mostrar(vistaAcceso(iniciar, aviso));
}

/** Se muestra en el panel para saber qué versión está publicada. Subirla en cada entrega. */

async function salir() {
  try { await api.salir(sesion.leer().token); } catch (e) { console.warn(e.message); }
  cerrar();
}

function ir(id) {
  cerrarFichas();
  if (id) { grupo = grupoDe(id); anotarReciente(id); } else if (!seccion) grupo = '';
  seccion = id;
  pintar();
  scrollTo(0, 0);
}

const visible = id => !REQUIERE[id] || datos.marca[REQUIERE[id]] === 'si';

function botones(secciones, ids, etiqueta) {
  return h('nav', { class: 'panel', 'aria-label': etiqueta }, ids.filter(id => secciones[id] && visible(id)).map(id => {
    const [titulo, ayuda] = secciones[id];
    return h('button', { type: 'button', class: id, onclick: () => ir(id) }, h('strong', {}, titulo), h('span', {}, ayuda));
  }));
}

const todosLosApartados = () => ({ ...SECCIONES, ...(datos.propietaria ? PROPIETARIA : {}) });

/** Buscador del panel: escribes lo que quieres cambiar y te lleva directo. */
function buscador() {
  const resultados = h('div', { class: 'resultados-panel' });
  const campo = h('input', {
    type: 'search', placeholder: 'Escribe: suplementos, correo, vinos, horario…', autocomplete: 'off',
    oninput: () => {
      const q = sinTildes(campo.value.trim());
      const lista = todosLosApartados();
      const hallados = q ? Object.keys(lista).filter(id => visible(id) && q.split(/\s+/).every(w => sinTildes(`${lista[id][0]} ${lista[id][1]} ${PALABRAS[id] || ''}`).includes(w))) : [];
      resultados.replaceChildren(...(q && !hallados.length ? [h('p', { class: 'nota' }, 'No encuentro nada con esas palabras. Prueba con otra.')] : hallados.length ? [h('nav', { class: 'panel', 'aria-label': 'Resultados' }, hallados.map(id => {
        const bloque = Object.values(GRUPOS_ADMIN).find(g => g[2].includes(id));
        return h('button', { type: 'button', onclick: () => ir(id) }, h('strong', {}, lista[id][0]), h('span', {}, bloque ? `En «${bloque[0]}»` : lista[id][1]));
      }))] : []));
      document.querySelector('.cuerpo-panel').hidden = !!q;
    }
  });
  return h('div', { class: 'buscador-panel' }, h('label', { class: 'campo' }, '¿Qué quieres cambiar?', campo), resultados);
}

function panel(nombre) {
  if (grupo && GRUPOS_ADMIN[grupo]) {
    const [titulo, ayuda, ids] = GRUPOS_ADMIN[grupo];
    return [h('h2', {}, titulo), h('p', { class: 'nota' }, ayuda), botones(SECCIONES, ids, titulo)];
  }
  const todos = todosLosApartados();
  const recientes = leerRecientes().filter(id => todos[id] && visible(id)).slice(0, 4);
  const grandes = Object.entries(GRUPOS_ADMIN).map(([id, [titulo, ayuda, ids]]) => ids.some(visible) && h('button', {
    type: 'button', class: 'bloque-' + id,
    onclick: () => { const unico = ids.length === 1 ? ids[0] : ''; if (unico) ir(unico); else { grupo = id; pintar(); scrollTo(0, 0); } }
  }, h('strong', {}, titulo), h('span', {}, ayuda)));
  return [h('p', { class: 'saludo' }, `Hola, ${nombre}.`),
    buscador(),
    h('div', { class: 'cuerpo-panel' },
      h('h3', { class: 'apartado-admin' }, 'Cada día'),
      botones(SECCIONES, DIARIO, 'Cada día'),
      recientes.length > 0 && [h('h3', { class: 'apartado-admin' }, 'Lo último que has tocado'), botones(todos, recientes, 'Recientes')],
      h('h3', { class: 'apartado-admin' }, 'Todo, por apartados'),
      h('nav', { class: 'panel', 'aria-label': 'Apartados' }, grandes),
      datos.propietaria && [h('h3', { class: 'apartado-admin' }, 'Propietaria'), botones(PROPIETARIA, Object.keys(PROPIETARIA), 'Propietaria')],
      h('a', { class: 'boton linea', href: '/', target: '_blank', rel: 'noopener' }, 'Ver la app de clientes'),
      h('p', { class: 'nota centrada' }, `Versión instalada: ${VERSION}`))];
}

const subir = botonSubir();
/** «Volver» flotante: siempre a mano aunque estés abajo del todo. Sube un nivel: apartado → bloque → panel. */
const atras = h('button', {
  type: 'button', class: 'volver-flotante', hidden: true,
  onclick: () => { if (seccion && grupo) ir(''); else { grupo = ''; ir(''); } scrollTo(0, 0); }
}, '‹ Volver');
document.body.append(atras);

function pintar() {
  const s = sesion.leer();
  atras.hidden = !(seccion || grupo);
  $('#menu').replaceChildren(...[
    (seccion || grupo) && h('button', { type: 'button', onclick: () => { grupo = ''; ir(''); } }, '‹ Panel'),
    seccion && grupo && GRUPOS_ADMIN[grupo] && h('button', { type: 'button', onclick: () => ir('') }, '‹ ' + GRUPOS_ADMIN[grupo][0]),
    h('button', { type: 'button', onclick: salir }, 'Salir')].filter(Boolean));
  const vista = SECCIONES[seccion] || (datos.propietaria && PROPIETARIA[seccion]);
  mostrar(vista ? [botonAyuda(seccion), vista[2](datos, s.token, fallo, pintar)] : panel(s.nombre));
}

async function iniciar() {
  const s = sesion.leer();
  if (!s) return cerrar();
  if (s.cambiarClave) {
    $('#menu').replaceChildren(h('button', { onclick: salir }, 'Salir'));
    return mostrar(vistaClave(iniciar, fallo));
  }
  mostrar(h('p', { role: 'status', class: 'nota' }, 'Cargando…'));
  try {
    const recibidos = await api.obtenerAdmin(s.token);
    if (!recibidos.platos || !recibidos.marca) {
      throw new Error('El servidor está sin actualizar: en Apps Script publica una «Nueva versión» de la implementación.');
    }
    datos = recibidos;
    aplicarMarca(datos.marca);
    pintar();
  } catch (e) {
    if (e.codigo === 'SESION') return cerrar(e.message);
    mostrar(h('div', { class: 'tarjeta' }, h('p', {}, e.message),
      h('button', { class: 'boton linea', onclick: iniciar }, 'Volver a intentar'),
      h('button', { class: 'boton linea', onclick: () => cerrar() }, 'Salir')));
  }
}

/** Mira en silencio si hay reservas nuevas y solo repinta en el panel y en Reservas, si no se está escribiendo. */
const escribiendo = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
async function refrescar() {
  const s = sesion.leer();
  if (document.hidden || !s || s.cambiarClave || !datos || (seccion && seccion !== 'reservas') || escribiendo()) return;
  try {
    const nuevo = await api.obtenerAdmin(s.token);
    if (!nuevo.platos || JSON.stringify(nuevo.reservas) === JSON.stringify(datos.reservas)) return;
    if (escribiendo() || (seccion && seccion !== 'reservas')) return;
    datos = nuevo;
    pintar();
  } catch { /* sin conexión: se queda lo que ya se ve */ }
}
setInterval(refrescar, 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescar(); });
addEventListener('focus', refrescar);

registrarServicio();
activarAyudaBloques($('#contenido'));
iniciar();
