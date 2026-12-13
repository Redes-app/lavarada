/** Pantalla a la que lleva el enlace «Darme de baja» de los correos de promociones. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { t } from '../shared/idiomas.js';
import { marca } from '../shared/marca.js';
import { titulo } from './componentes.js';

const hechas = new Map();

export function vistaBaja(ruta, repintar) {
  const [, id = '', clave = ''] = ruta.split('-');
  if (!hechas.has(ruta)) {
    hechas.set(ruta, 'espera');
    api.bajaPromos(id, clave).then(() => hechas.set(ruta, 'bien')).catch(() => hechas.set(ruta, 'mal')).finally(() => repintar());
  }
  const estado = hechas.get(ruta);
  return [titulo(t('Darme de baja'), marca.nombre),
    h('div', { class: 'tarjeta centrada', role: 'status' },
      h('p', {}, estado === 'bien' ? t('Listo: ya no recibirás promociones ni eventos por correo ni WhatsApp. Si cambias de idea, puedes volver a activarlos en Mi área › Mi perfil.')
        : estado === 'mal' ? t('Este enlace de baja no es válido o ya se usó. Si sigues recibiendo mensajes, escríbenos y te damos de baja.')
          : t('Un momento…')),
      h('a', { class: 'boton oro', href: '#inicio' }, t('Ir al inicio')))];
}
