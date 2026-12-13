/** «Mi reserva»: el móvil recuerda la última reserva para añadirla al calendario o cancelarla. Solo se guarda en este móvil. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { ahoraEnRoda, fechaLarga } from '../shared/fechas.js';
import { idioma, t } from '../shared/idiomas.js';
import { marca } from '../shared/marca.js';

const CLAVE = 'laVarada.miReserva';

export function leerMiReserva() {
  try {
    const r = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    return r && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) && r.fecha >= ahoraEnRoda().iso ? r : null;
  } catch (e) { return null; }
}

export function guardarMiReserva(r) { try { localStorage.setItem(CLAVE, JSON.stringify(r)); } catch (e) { /* sin almacenamiento no se recuerda */ } }
function olvidarMiReserva() { try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ } }

const sinSeparadores = iso => iso.replace(/-/g, '');
const escapar = s => String(s || '').replace(/[\;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');

/** Archivo .ics: lo abren el calendario de Android, de iPhone y de Google. */
export function textoCalendario(r, local, direccion) {
  const [hh, mm] = r.hora.split(':').map(Number);
  const fin = hh * 60 + mm + 90;
  const horaFin = String(Math.floor(fin / 60) % 24).padStart(2, '0') + String(fin % 60).padStart(2, '0');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//La Varada//App//ES', 'BEGIN:VEVENT',
    `UID:reserva-${sinSeparadores(r.fecha)}-${r.hora.replace(':', '')}@lavarada`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${sinSeparadores(r.fecha)}T${r.hora.replace(':', '')}00`,
    `DTEND:${sinSeparadores(r.fecha)}T${horaFin}00`,
    `SUMMARY:${escapar('Reserva en ' + local)}`,
    `LOCATION:${escapar(direccion)}`,
    `DESCRIPTION:${escapar(`${r.personas} personas. A nombre de ${r.nombre}.`)}`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

export function botonCalendario(r, direccion) {
  return h('button', {
    type: 'button', class: 'boton linea',
    onclick: () => {
      const url = URL.createObjectURL(new Blob([textoCalendario(r, marca.nombre, direccion)], { type: 'text/calendar;charset=utf-8' }));
      const a = h('a', { href: url, download: 'reserva-la-varada.ics' });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  }, t('Añadir a mi calendario'));
}

/** Tarjeta con la reserva guardada en este móvil. */
export function tarjetaMiReserva(direccion) {
  const caja = h('div', {});
  const pintar = (mensaje = '') => {
    const r = leerMiReserva();
    if (!r) { caja.replaceChildren(mensaje && h('p', { class: 'nota', role: 'status' }, mensaje)); return; }
    let seguro = false;
    const cancelar = h('button', {
      type: 'button', class: 'boton linea',
      onclick: async () => {
        if (!seguro) { seguro = true; cancelar.textContent = t('Pulsa otra vez para confirmar la cancelación'); return; }
        cancelar.disabled = true;
        try { await api.cancelarReserva(r.clave); olvidarMiReserva(); pintar(t('Tu reserva está cancelada. Gracias por avisarnos: así podemos dar la mesa a otras personas.')); } catch (e) {
          if (e.codigo === 'DATOS') { olvidarMiReserva(); pintar(t('Esa reserva ya no existe. Si tienes dudas, llámanos.')); } else { cancelar.disabled = false; seguro = false; cancelar.textContent = t('No se ha podido cancelar. Inténtalo de nuevo.'); }
        }
      }
    }, t('Cancelar mi reserva'));
    caja.replaceChildren(h('div', { class: 'tarjeta mi-reserva' },
      h('strong', {}, t('Tu reserva')),
      h('p', {}, `${fechaLarga(r.fecha, idioma())} · ${r.hora} · ${r.personas} ${t('personas')}`),
      botonCalendario(r, direccion), r.clave && cancelar));
  };
  pintar();
  return caja;
}
