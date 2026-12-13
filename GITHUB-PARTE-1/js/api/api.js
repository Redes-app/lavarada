/** Única puerta de acceso a los datos. Las pantallas solo usan estas funciones. */
import { CONFIG } from '../config.js';
import { enviar } from './adapters/appsScript.js';

const ADAPTADORES = { appsScript: enviar };

export class ErrorApi extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; }
}

async function llamar(accion, datos = {}, token) {
  if (!CONFIG.urlBackend) throw new ErrorApi('SIN_CONFIGURAR', 'La app todavía no está conectada.');
  const control = new AbortController();
  // Las peticiones con foto tardan más en subir.
  const reloj = setTimeout(() => control.abort(), datos.fotoNueva ? 90000 : 30000);
  let r;
  try {
    r = await ADAPTADORES[CONFIG.adaptador](CONFIG.urlBackend, { accion, datos, token }, control.signal);
  } catch {
    throw new ErrorApi('RED', 'No hay conexión con el servicio. Revisa Internet e inténtalo de nuevo.');
  } finally {
    clearTimeout(reloj);
  }
  if (!r.ok) throw new ErrorApi(r.error.codigo, r.error.mensaje);
  if (token && CAMBIA_TEXTOS.test(accion)) traducirEnSegundoPlano(token);
  return r.datos;
}

/** Acciones de administración que pueden añadir textos nuevos que los clientes verán. */
const CAMBIA_TEXTOS = /^(menuDia|menuHabitual|plato|especial|novedad|foto|pregunta|promocion|marca|portada|ajustes|carta)\.(guardar|importar)$|^categoria\.notas$/;

let traduciendo = false;
let repetir = false;
/** Después de guardar, la app traduce sola lo nuevo a catalán, inglés, francés y alemán. */
async function traducirEnSegundoPlano(token) {
  if (traduciendo) { repetir = true; return; }
  traduciendo = true;
  try {
    do {
      repetir = false;
      for (let i = 0; i < 40; i++) {
        const r = await llamar('traducciones.lote', {}, token).catch(() => null);
        if (!r || !r.hechas || !r.pendientes) break;
      }
    } while (repetir);
  } finally { traduciendo = false; }
}

export const api = {
  obtenerPublico: () => llamar('publico.obtener'),
  entrar: (usuario, clave) => llamar('auth.entrar', { usuario, clave }),
  recuperarClave: usuario => llamar('auth.recuperar', { usuario }),
  restablecerClave: (usuario, codigo, nueva) => llamar('auth.restablecer', { usuario, codigo, nueva }),
  guardarMiCorreo: (token, correo) => llamar('auth.correo', { correo }, token),
  correoUsuario: (token, usuario, correo) => llamar('usuarios.correo', { usuario, correo }, token),
  salir: token => llamar('auth.salir', {}, token),
  cambiarClave: (token, actual, nueva) => llamar('auth.cambiarClave', { actual, nueva }, token),
  obtenerAdmin: token => llamar('admin.obtener', {}, token),
  guardarMenuDia: (token, menu) => llamar('menuDia.guardar', menu, token),
  borrarMenuDia: (token, fecha) => llamar('menuDia.borrar', { fecha }, token),
  guardarNombresAccesos: (token, nombres) => llamar('app.nombresAccesos', { nombres }, token),
  guardarAccesos: (token, accesos) => llamar('app.accesos', { accesos }, token),
  guardarInicio: (token, modulos) => llamar('app.inicio', { modulos }, token),
  guardarAspecto: (token, tema, paisaje) => llamar('app.aspecto', { tema, paisaje }, token),
  guardarPlantillaMenu: (token, plantilla) => llamar('menu.plantilla', { plantilla }, token),
  guardarAjustes: (token, ajustes) => llamar('ajustes.guardar', ajustes, token),
  marcarAgotados: (token, fecha, agotados) => llamar('menuDia.agotados', { fecha, agotados }, token),
  guardarHorarios: (token, horarios) => llamar('horarios.guardar', { horarios }, token),
  guardarMenuHabitual: (token, menu) => llamar('menuHabitual.guardar', menu, token),
  /** `tipo` es 'plato', 'especial', 'novedad', 'foto', 'pregunta' o 'promocion'. Devuelven la lista actualizada. */
  guardarElemento: (token, tipo, elemento) => llamar(`${tipo}.guardar`, elemento, token),
  borrarElemento: (token, tipo, id) => llamar(`${tipo}.borrar`, { id }, token),
  vaciarCarta: (token, confirmar) => llamar('carta.vaciar', { confirmar }, token),
  guardarBloques: (token, clave, orden) => llamar('app.bloques', { clave, orden }, token),
  mesaLote: (token, lote) => llamar('mesa.lote', lote, token),
  borrarMesas: (token, ids) => llamar('mesa.borrarVarias', { ids }, token),
  visibilidadCarta: (token, ids, visible, seccion) => llamar('carta.visibilidad', { ids, visible, seccion }, token),
  revisarAlergenos: token => llamar('carta.revisar', {}, token),
  importarBebidas: (token, bebidas, seccion) => llamar('bebida.importar', { bebidas, seccion }, token),
  visibilidadBebidas: (token, ids, visible) => llamar('bebida.visibilidad', { ids, visible }, token),
  ordenarBebidas: (token, orden) => llamar('bebida.ordenar', { orden }, token),
  borrarVariosBebidas: (token, ids, seccion, categoria) => llamar('bebida.borrarVarios', { ids, seccion, categoria }, token),
  moverBebidas: (token, ids, hasta, categoria, desde) => llamar('bebida.mover', { ids, hasta, categoria, desde }, token),
  vaciarBebidas: (token, confirmar, seccion) => llamar('bebida.vaciar', { confirmar, seccion }, token),
  importarCarta: (token, platos) => llamar('carta.importar', { platos }, token),
  notasCategoria: (token, clave, texto) => llamar('categoria.notas', { clave, texto }, token),
  crearCategoriaCarta: (token, nombre, seccion = '') => llamar('carta.categoriaNueva', { nombre, seccion }, token),
  borrarCategoriaCarta: (token, categoria) => llamar('carta.categoriaBorrar', { categoria }, token),
  ordenarCarta: (token, orden) => llamar('carta.ordenar', { orden }, token),
  guardarMarca: (token, marca) => llamar('marca.guardar', marca, token),
  guardarPortada: (token, portada) => llamar('portada.guardar', portada, token),
  guardarFunciones: (token, funciones) => llamar('funciones.guardar', funciones, token),
  listarUsuarios: token => llamar('usuarios.listar', {}, token),
  /** `cambio` es 'crear', 'restablecer' o 'borrar'. */
  cambiarUsuario: (token, cambio, datos) => llamar(`usuarios.${cambio}`, datos, token),
  obtenerTraducciones: idioma => llamar('publico.traducciones', { idioma }),
  /** Estadística anónima: no espera respuesta y nunca molesta al cliente si falla. */
  contar: hechos => llamar('publico.contar', { hechos }).catch(() => {}),
  estadisticas: token => llamar('estadisticas.obtener', {}, token),
  textosPublicos: token => llamar('traducciones.textos', {}, token).then(r => r.textos),
  estadoTraducciones: token => llamar('traducciones.estado', {}, token),
  traducirAhora: token => llamar('traducciones.lote', {}, token),
  traduccionesAutomaticas: token => llamar('traducciones.automaticas', {}, token).then(r => r.filas),
  aprobarTraducciones: (token, idioma, textos) => llamar('traducciones.aprobar', { idioma, textos }, token),
  suscribirAvisos: s => llamar('push.suscribir', s),
  bajaAvisos: endpoint => llamar('push.baja', { endpoint }),
  bajaPromos: (id, baja) => llamar('promos.baja', { id, baja }),
  cambiarPromos: (id, clave, promos) => llamar('perfil.promos', { id, clave, promos }),
  quitarPromos: (token, id) => llamar('perfil.sinPromos', { id }, token),
  estadoAvisos: token => llamar('avisos.estado', {}, token),
  configurarAvisos: (token, datos) => llamar('avisos.configurar', datos, token),
  enviarAviso: (token, aviso) => llamar('avisos.enviar', aviso, token),
  subirFotoAviso: (token, fotoNueva) => llamar('avisos.foto', { fotoNueva }, token),
  quitarFotoAviso: token => llamar('avisos.quitarFoto', {}, token),
  guardarPerfil: perfil => llamar('perfil.guardar', perfil),
  estadoPerfil: (id, clave) => llamar('perfil.estado', { id, clave }),
  borrarPerfil: (id, clave) => llamar('perfil.borrar', { id, clave }),
  guardarCartel: (token, cartel) => llamar('cartel.guardar', cartel, token),
  guardarObsequio: (token, obsequio) => llamar('obsequio.guardar', obsequio, token),
  canjearObsequio: (token, id) => llamar('perfil.canjear', { id }, token),
  borrarPerfilEquipo: (token, id) => llamar('perfil.borrarEquipo', { id }, token),
  solicitarReserva: reserva => llamar('reserva.solicitar', reserva),
  disponibilidadReserva: (fecha, personas) => llamar('reserva.disponibilidad', { fecha, personas }),
  cancelarReserva: clave => llamar('reserva.cancelar', { clave }),
  guardarReservaDias: (token, datos) => llamar('reservaDias.guardar', datos, token),
  estadoCopias: token => llamar('copias.estado', {}, token),
  hacerCopia: token => llamar('copias.hacer', {}, token),
  restaurarCopia: (token, id) => llamar('copias.restaurar', { id }, token),
  comprobarTodo: token => llamar('comprobar.todo', {}, token),
  nuevaTarjeta: () => llamar('tarjeta.nueva'),
  consultarTarjeta: codigo => llamar('tarjeta.consultar', { codigo }),
  /** `cambio` es 'sellar', 'quitar' o 'canjear'. */
  cambiarTarjeta: (token, cambio, codigo, promo) => llamar(`tarjeta.${cambio}`, { codigo, promo }, token)
};
