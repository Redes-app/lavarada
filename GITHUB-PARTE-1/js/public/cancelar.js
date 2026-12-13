/** Pantalla a la que lleva el enlace «Cancelar mi reserva» del mensaje de confirmación. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { t } from '../shared/idiomas.js';
import { marca } from '../shared/marca.js';
import { titulo } from './componentes.js';

const estados = new Map();

export function vistaCancelar(ruta, repintar) {
  const clave = ruta.slice('cancelar-'.length);
  const estado = estados.get(clave) || 'pregunta';
  const cancelar = async () => {
    estados.set(clave, 'espera');
    repintar();
    try { await api.cancelarReserva(clave); estados.set(clave, 'bien'); } catch (e) { estados.set(clave, 'mal'); }
    repintar();
  };
  return [titulo(t('Cancelar mi reserva'), marca.nombre),
    h('div', { class: 'tarjeta centrada', role: 'status' },
      h('p', {}, estado === 'bien' ? t('Tu reserva está cancelada. Gracias por avisarnos: así podemos dar la mesa a otras personas.')
        : estado === 'mal' ? t('Este enlace no es válido o la reserva ya estaba cancelada. Si tienes dudas, llámanos.')
          : estado === 'espera' ? t('Un momento…')
            : t('¿Quieres cancelar tu reserva? La mesa quedará libre.')),
      estado === 'pregunta' && h('button', { type: 'button', class: 'boton oro', onclick: cancelar }, t('Sí, cancelar mi reserva')),
      h('a', { class: 'boton linea', href: '#inicio' }, t('Ir al inicio')))];
}
