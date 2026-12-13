/** Ajustes de las reservas: aforo por hora, días sin reservas y recordatorios para mañana. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { campo } from './formulario.js';

const DIA = 24 * 60 * 60 * 1000;
export const sumarDias = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * DIA).toISOString().slice(0, 10);

function leerCerrados(ajustes) {
  try { const l = JSON.parse(ajustes.diasCerrados || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
}

export function panelReservasAjustes(datos, token, alFallar, repintar) {
  const a = datos.ajustes;
  let cerrados = leerCerrados(a);
  const mensaje = h('p', { class: 'mensaje', role: 'status' });
  const lista = h('ul', { class: 'festivos' });
  const pintar = () => lista.replaceChildren(...cerrados.map(x => h('li', {},
    x.desde === x.hasta ? fechaLarga(x.desde) : `${fechaLarga(x.desde)} → ${fechaLarga(x.hasta)}`, x.motivo ? ` · ${x.motivo}` : '',
    h('button', { type: 'button', class: 'quitar', onclick: () => { cerrados = cerrados.filter(y => y !== x); pintar(); } }, 'Quitar'))));
  pintar();
  const aforo = h('input', { type: 'number', min: '1', max: '1000', name: 'aforoMax', value: a.aforoMax || '', inputmode: 'numeric', placeholder: 'Sin límite' });
  const desde = h('input', { type: 'date', 'aria-label': 'Desde' });
  const hasta = h('input', { type: 'date', 'aria-label': 'Hasta (déjalo vacío si es un solo día)' });
  const motivo = h('input', { type: 'text', maxlength: '60', placeholder: 'Motivo (opcional): vacaciones, evento privado…', 'aria-label': 'Motivo' });
  const anadir = () => {
    if (!desde.value) { mensaje.className = 'mensaje mal'; mensaje.textContent = 'Elige el primer día.'; return; }
    const fin = hasta.value || desde.value;
    if (fin < desde.value) { mensaje.className = 'mensaje mal'; mensaje.textContent = 'El último día no puede ser anterior al primero.'; return; }
    cerrados = [...cerrados, { desde: desde.value, hasta: fin, motivo: motivo.value.trim() }].sort((x, y) => x.desde < y.desde ? -1 : 1);
    desde.value = hasta.value = motivo.value = '';
    mensaje.textContent = 'Pulsa «Guardar aforo y días cerrados» para aplicarlo.';
    mensaje.className = 'mensaje';
    pintar();
  };
  const guardar = async () => {
    mensaje.className = 'mensaje'; mensaje.textContent = 'Un momento…';
    try {
      Object.assign(datos.ajustes, await api.guardarReservaDias(token, { aforoMax: aforo.value, diasCerrados: cerrados }));
      cerrados = leerCerrados(datos.ajustes); pintar();
      mensaje.className = 'mensaje bien'; mensaje.textContent = 'Guardado. Los clientes ya no podrán pedir esos días ni las horas completas.';
    } catch (e) { alFallar?.(e); mensaje.className = 'mensaje mal'; mensaje.textContent = e.message; }
  };
  return h('details', { class: 'tarjeta plegable ajustes-reservas' },
    h('summary', {}, 'Aforo y días sin reservas'),
    h('p', { class: 'nota' }, 'Así evitas pedir demasiadas mesas a la vez o recibir solicitudes de días en que no abres.'),
    h('label', { class: 'campo' }, 'Máximo de personas por hora (déjalo vacío si no quieres límite)', aforo),
    h('p', { class: 'nota' }, 'Se cuentan las personas que llegan en una franja de una hora, con las reservas pendientes y las confirmadas. Cuando se llena, esa hora deja de aparecer en la app. Las reservas que apuntas tú no tienen límite.'),
    h('fieldset', {}, h('legend', {}, 'Días sin reservas'), lista,
      h('div', { class: 'anadir' }, h('label', { class: 'campo' }, 'Desde', desde), h('label', { class: 'campo' }, 'Hasta', hasta), motivo,
        h('button', { type: 'button', class: 'boton linea', onclick: anadir }, 'Añadir días'))),
    !a.urlApp && h('p', { class: 'mensaje mal' }, 'Falta «Dirección de la app» en Contacto y redes: sin ella, el mensaje de confirmación no lleva el enlace para que el cliente cancele.'),
    h('button', { type: 'button', class: 'boton oro', onclick: guardar }, 'Guardar aforo y días cerrados'), mensaje);
}

/** Reservas confirmadas para mañana, con el WhatsApp de recordatorio ya escrito. */
export function recordatorios(datos, hoy) {
  const manana = sumarDias(hoy, 1);
  const lista = datos.reservas.filter(r => r.fecha === manana && r.estado === 'confirmada' && r.enlaces);
  if (!lista.length) return null;
  return h('details', { class: 'tarjeta plegable recordatorios' },
    h('summary', {}, `Recordar a los de mañana (${lista.length})`),
    h('p', { class: 'nota' }, `Mañana, ${fechaLarga(manana)}. Pulsa cada nombre: se abre WhatsApp con el recordatorio escrito; tú solo lo envías.`),
    lista.map(r => h('a', { class: 'boton linea', href: r.enlaces.recordar, target: '_blank', rel: 'noopener' }, `${r.hora} · ${r.nombre} · Recordar`)));
}

/** Reservas confirmadas de hoy y de ayer, con el WhatsApp «¿qué tal estuvo?» y tu enlace de reseñas ya escrito. */
export function pedirResenas(datos, hoy) {
  const ayer = sumarDias(hoy, -1);
  const lista = datos.reservas.filter(r => (r.fecha === hoy || r.fecha === ayer) && r.estado === 'confirmada' && r.enlaces);
  if (!lista.length) return null;
  const hayEnlace = Boolean(datos.ajustes.resenas);
  return h('details', { class: 'tarjeta plegable pedir-resenas' },
    h('summary', {}, `Pedir reseña a los de hoy y ayer (${lista.length})`),
    h('p', { class: 'nota' }, 'Las reseñas en Google traen clientes nuevos. Pulsa cada nombre: se abre WhatsApp con el mensaje escrito; tú solo lo envías. No se manda nada solo.'),
    hayEnlace ? lista.map(r => h('a', { class: 'boton linea', href: r.enlaces.resena, target: '_blank', rel: 'noopener' }, `${fechaLarga(r.fecha)} · ${r.nombre} · Pedir reseña`))
      : h('p', { class: 'mensaje mal' }, 'Falta tu enlace de reseñas. Pégalo en Ajustes › Contacto y redes › «Enlace para valorar en Google».'));
}
