/** Solicitud de mesa: el cliente elige los datos y envía el mensaje desde su WhatsApp. */
import { contar } from '../shared/estadisticas.js';
import { t, idioma, IDIOMAS } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { ahoraEnRoda, fechaLarga } from '../shared/fechas.js';
import { enlaceWhatsApp, telefono } from '../shared/formato.js';
import { diaSemana } from '../shared/menu.js';
import { titulo, boton } from './componentes.js';
import { marca } from '../shared/marca.js';
import { api } from '../api/api.js';
import { botonCalendario, guardarMiReserva, tarjetaMiReserva } from './miReserva.js';

/** Lo escrito se conserva aunque la pantalla se actualice. */
const borrador = { fecha: '', hora: '', personas: '2', nombre: '', telefono: '', notas: '' };
const INTERVALO = 30;

const minutos = hora => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
const reloj = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

/** Horas disponibles para pedir mesa según el horario de ese día. */
export function horasDe(horarios, fecha, ahora = ahoraEnRoda()) {
  const dia = horarios.find(x => Number(x.dia) === diaSemana(fecha));
  if (!dia || dia.abierto !== 'si' || fecha < ahora.iso) return [];
  const horas = [];
  for (let m = minutos(dia.apertura); m < minutos(dia.cierre); m += INTERVALO) horas.push(reloj(m));
  return fecha === ahora.iso ? horas.filter(x => x > ahora.hora) : horas;
}

export function mensajeReserva(r) {
  return [`Hola, quisiera reservar una mesa en ${marca.nombre}.`,
    `Día: ${fechaLarga(r.fecha)}`, `Hora: ${r.hora}`, `Personas: ${r.personas}`, `Nombre: ${r.nombre.trim()}`, r.telefono?.trim() && `Teléfono: ${r.telefono.trim()}`,
    r.notas.trim() && `Observaciones: ${r.notas.trim()}`,
    // El mensaje llega en castellano al equipo, que así sabe en qué idioma contestar.
    idioma() !== 'es' && `Idioma del cliente: ${IDIOMAS[idioma()]}`].filter(Boolean).join('\n');
}

export function vistaReservar(datos) {
  const { whatsapp, telefono: fijo } = datos.ajustes;
  const hoy = ahoraEnRoda().iso;
  if (borrador.fecha < hoy) borrador.fecha = hoy;

  const aviso = h('p', { class: 'nota', role: 'status' });
  const resultado = h('div', { role: 'status' });
  const hora = h('select', { name: 'hora', required: true });
  const enviar = h('button', { class: 'boton oro', type: 'submit' }, t('Enviar solicitud'));

  /** Lo que el servidor sabe de ese día: si está cerrado y qué horas ya están completas para ese número de personas. */
  let disp = { fecha: '', completas: [] };
  const cierre = () => {
    let lista = [];
    try { lista = JSON.parse(datos.ajustes.diasCerrados || '[]'); } catch (e) { lista = []; }
    return lista.find(x => borrador.fecha >= x.desde && borrador.fecha <= x.hasta) || null;
  };
  const horasLibres = () => cierre() ? [] : horasDe(datos.horarios, borrador.fecha).filter(x => !(disp.fecha === borrador.fecha && disp.completas.includes(x)));

  function actualizarHoras() {
    const horas = horasLibres();
    const cerrado = cierre();
    const hayHoras = horasDe(datos.horarios, borrador.fecha).length > 0;
    if (!horas.includes(borrador.hora)) borrador.hora = '';
    hora.replaceChildren(h('option', { value: '' }, t('Elige la hora')), ...horas.map(x => h('option', { value: x }, x)));
    hora.value = borrador.hora;
    hora.disabled = enviar.disabled = !horas.length;
    aviso.textContent = cerrado ? t('Ese día no admitimos reservas.') + (cerrado.motivo ? ' ' + cerrado.motivo + '.' : '')
      : horas.length ? '' : hayHoras ? t('A esa hora no queda sitio para tantas personas. Elige otra hora.') : t('Ese día no quedan horas para reservar. Elige otra fecha.');
  }

  let espera = 0;
  const consultarDisponibilidad = () => {
    clearTimeout(espera);
    if (!borrador.fecha) return;
    espera = setTimeout(async () => {
      const [fecha, personas] = [borrador.fecha, borrador.personas];
      try {
        const r = await api.disponibilidadReserva(fecha, personas);
        if (fecha !== borrador.fecha || personas !== borrador.personas) return;
        disp = { fecha, completas: r.completas || [] };
        actualizarHoras();
      } catch (e) { /* con un Apps Script antiguo o sin conexión se reserva como siempre */ }
    }, 400);
  };

  /** Los días sin reservas se ven antes de elegir fecha. */
  const avisoCierres = () => {
    let lista = [];
    try { lista = JSON.parse(datos.ajustes.diasCerrados || '[]'); } catch (e) { lista = []; }
    lista = lista.filter(x => x.hasta >= hoy).sort((a, b) => a.desde.localeCompare(b.desde));
    if (!lista.length) return null;
    const corta = f => fechaLarga(f).replace(/^\S+,?\s/, '');
    return h('div', { class: 'tarjeta aviso-cierres' }, h('h3', {}, t('Días sin reservas')),
      lista.map(x => h('p', {}, x.desde === x.hasta ? corta(x.desde) : `${corta(x.desde)} – ${corta(x.hasta)}`, x.motivo ? ` · ${x.motivo}` : '')));
  };

  const control = (etiqueta, elemento) => h('label', { class: 'campo' }, etiqueta, elemento);
  const entrada = (name, atributos) => h('input', { name, value: borrador[name], ...atributos });

  const formulario = h('form', {
    class: 'tarjeta',
    oninput: e => {
      borrador[e.target.name] = e.target.value;
      resultado.replaceChildren();
      if (e.target.name === 'fecha') actualizarHoras();
      if (e.target.name === 'fecha' || e.target.name === 'personas') consultarDisponibilidad();
    },
    onsubmit: async e => {
      e.preventDefault();
      if (!borrador.nombre.trim()) { aviso.textContent = t('Escribe tu nombre.'); return; }
      if (!borrador.telefono.trim()) { aviso.textContent = t('Escribe un teléfono para confirmarte.'); return; }
      if (!horasLibres().includes(borrador.hora)) { actualizarHoras(); aviso.textContent = t('Elige una hora disponible.'); return; }
      aviso.textContent = '';
      enviar.disabled = true;
      // La solicitud se guarda sola en el libro de reservas; el WhatsApp es un aviso extra.
      let guardada = true, clave = '', fallo = '';
      try { clave = (await api.solicitarReserva({ ...borrador })).clave || ''; } catch (error) {
        // Con un Apps Script antiguo o sin conexión se sigue como antes: solo por WhatsApp.
        guardada = false;
        fallo = error.codigo || error.message || 'sin conexión';
        if (error.codigo === 'DATOS') { aviso.textContent = t(error.message); enviar.disabled = false; return; }
      }
      enviar.disabled = false;
      const enlace = enlaceWhatsApp(whatsapp, mensajeReserva(borrador));
      contar('reserva');
      resultado.replaceChildren(
        h('p', { class: 'pendiente' }, guardada
          ? t('Hemos recibido tu solicitud. Te la confirmaremos por WhatsApp o por teléfono.')
          : t('No hemos podido guardar tu reserva en nuestro sistema. Pulsa «Enviar» en WhatsApp o llámanos: así nos llega seguro.')),
        !guardada && h('p', { class: 'nota' }, t('Motivo') + ': ' + fallo),
        guardada && h('p', { class: 'nota' }, t('Si quieres, avísanos también por WhatsApp.')),
        guardada && botonCalendario({ ...borrador }, datos.ajustes.direccion),
        boton(guardada ? t('Abrir WhatsApp') : t('Abrir WhatsApp de nuevo'), enlace, 'linea'));
      if (guardada) guardarMiReserva({ fecha: borrador.fecha, hora: borrador.hora, personas: borrador.personas, nombre: borrador.nombre.trim(), clave });
      if (!guardada) window.open(enlace, '_blank', 'noopener');
    }
  },
  control(t('Día'), entrada('fecha', { type: 'date', min: hoy, required: true })),
  control(t('Hora'), hora),
  control(t('Personas'), entrada('personas', { type: 'number', min: '1', max: '100', required: true, inputmode: 'numeric' })),
  control(t('Nombre'), entrada('nombre', { required: true, maxlength: '60', autocomplete: 'name' })),
  control(t('Tu teléfono (para confirmarte la reserva)'), entrada('telefono', { type: 'tel', required: true, maxlength: '25', autocomplete: 'tel', inputmode: 'tel' })),
  control(t('Observaciones (opcional)'), h('textarea', { name: 'notas', rows: '3', maxlength: '300' }, borrador.notas)),
  h('p', { class: 'nota' }, t('Usamos estos datos solo para tu reserva.'), ' ', h('a', { href: '#privacidad' }, t('Privacidad'))),
  aviso, enviar, resultado);

  actualizarHoras();
  consultarDisponibilidad();
  return [titulo(t('Reserva tu mesa'), t('Te esperamos')), tarjetaMiReserva(datos.ajustes.direccion), avisoCierres(), formulario,
    boton(t('Llamar al {0}', telefono(fijo)), 'tel:+34' + fijo, 'linea')];
}
