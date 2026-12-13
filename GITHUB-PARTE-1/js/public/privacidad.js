/** Política de privacidad: describe exactamente lo que hace esta app. */
import { t, tc, locale } from '../shared/idiomas.js';
import { fechaLarga } from '../shared/fechas.js';
import { h } from '../shared/dom.js';
import { titulo } from './componentes.js';
import { marca } from '../shared/marca.js';
import { RESPONSABLE, FECHA_PRIVACIDAD } from '../shared/legal.js';

const apartado = (nombre, ...contenido) => h('div', { class: 'tarjeta legal' }, h('h3', {}, nombre), ...contenido);
const parrafo = texto => h('p', {}, texto);

export function vistaPrivacidad(datos) {
  const direccion = datos?.ajustes.direccion;
  return [
    titulo(t('Privacidad'), marca.nombre),
    apartado(t('Quién es el responsable'),
      h('ul', {}, [`${RESPONSABLE.nombre} (${marca.nombre})`,
        RESPONSABLE.nif && t('NIF: {0}', RESPONSABLE.nif),
        direccion && t('Dirección: {0}', tc(direccion)),
        t('Correo: {0}', RESPONSABLE.correo)].filter(Boolean).map(x => h('li', {}, x)))),
    apartado(t('Reservas'),
      parrafo(t('Al pedir una mesa guardamos tu solicitud (día, hora, personas, nombre, teléfono y las observaciones que escribas) y se la enviamos al restaurante por correo; además puedes avisarnos por WhatsApp. Sin esos datos no podemos gestionar la reserva.')),
      parrafo(t('Los usamos solo para gestionar tu reserva y responderte, porque tú nos la pides, y durante el tiempo necesario para ello. Si en las observaciones indicas una alergia u otro dato de salud, lo haces voluntariamente y solo lo usaremos para atenderte.'))),
    apartado(t('Perfil de cliente (opcional)'),
      parrafo(t('Si decides crear tu perfil guardamos tu nombre, fecha de nacimiento, WhatsApp y/o correo, país y municipio. La foto, si la subes, se queda solo en tu móvil y no la recibimos.')),
      parrafo(t('Los usamos para felicitarte en tu cumpleaños, darte el obsequio y saber de dónde nos visitan. La base es tu consentimiento, que das al marcar la casilla y puedes retirar cuando quieras borrando tu perfil desde la app o escribiéndonos. Los conservamos hasta que lo borres o nos pidas que lo hagamos.')),
      parrafo(t('Tu móvil guarda un identificador y una clave para que solo tú puedas editar o borrar tu perfil.'))),
    apartado(t('Promociones y avisos (opcional)'),
      parrafo(t('Solo si lo aceptas expresamente, te enviamos por notificación en el móvil, correo o WhatsApp avisos sobre promociones, eventos, menús especiales y novedades de {0}. No te enviamos nada más ni publicidad de otras empresas.', marca.nombre)),
      parrafo(t('Para las notificaciones guardamos el identificador técnico que genera tu navegador (no tu nombre) y tu idioma. Para el correo y WhatsApp usamos los datos de tu perfil. La base es tu consentimiento, que das con un toque en la pregunta de la app o marcando la casilla de tu perfil, que nunca viene marcada de antemano. Puedes retirarlo cuando quieras en Mi área › Avisos en este móvil, en tu perfil, con el enlace «Darme de baja» de cada correo o escribiéndonos. Lo conservamos hasta que lo retires o borres tu perfil; las notificaciones que ya no funcionan se eliminan solas.')),
      parrafo(t('Las notificaciones llegan a través del servicio de avisos de tu navegador o sistema (Google, Apple o Mozilla) y de un programa de envío alojado en Cloudflare, que no guarda los mensajes ni tus datos.'))),
    apartado(t('Tarjeta de fidelidad'),
      parrafo(t('No pide nombre, teléfono ni correo. Se identifica con un código. Cuando el equipo pone un sello, se guardan el código, los sellos, los premios canjeados, la fecha y quién del equipo lo ha anotado. Se usa solo para darte tu premio, porque tú pides la tarjeta, y se conserva mientras la uses. Puedes pedir que se borre indicando tu código.'))),
    apartado(t('En tu móvil'),
      parrafo(t('La app guarda en tu dispositivo una copia de la carta, menús y horarios, el código de tu tarjeta y tu perfil si lo has creado, para que funcione. Puedes borrarlo desde los ajustes del navegador. No usamos publicidad ni herramientas de seguimiento de terceros.')),
      parrafo(t('Para saber qué interesa más, contamos de forma anónima hechos como las visitas, las secciones o platos vistos, las instalaciones y las reservas enviadas. No usamos cookies, no guardamos quién eres ni tu dirección, y no se pueden relacionar con una persona.'))),
    apartado(t('Cookies y almacenamiento'),
      parrafo(t('Esta app no usa cookies, ni propias ni de terceros: no hay publicidad, ni analítica de terceros, ni seguimiento.')),
      parrafo(t('Sí usa el almacenamiento local de tu dispositivo, imprescindible para que funcione o que tú has pedido: el idioma elegido, la copia de la carta y los menús para verlos sin conexión, el código de tu tarjeta, tu perfil si lo creaste, tu elección sobre los avisos y, en la administración, la sesión del equipo. Por eso no te pedimos aceptarlo. Puedes borrarlo en los ajustes de tu navegador.'))),
    apartado(t('Quién más interviene'),
      parrafo(t('No vendemos tus datos y solo te escribimos si lo has aceptado. Para funcionar usamos Cloudflare (alojamiento de la app y programa de avisos), Google (datos, fotografías y correo) y, si reservas, WhatsApp (Meta). Reciben datos técnicos como la dirección IP y pueden tratarlos fuera de la Unión Europea, según las garantías de sus propias políticas. Los enlaces a mapas y redes sociales te llevan a servicios con su propia política.'))),
    apartado(t('Tus derechos'),
      parrafo(t('Puedes pedir el acceso, la rectificación, la supresión, la limitación, la oposición o la portabilidad de tus datos, y retirar tu consentimiento, escribiendo a {0}. No tomamos decisiones automatizadas ni elaboramos perfiles.', RESPONSABLE.correo)),
      h('p', {}, t('Si crees que no te hemos atendido bien, puedes reclamar ante la '),
        h('a', { href: 'https://www.aepd.es', target: '_blank', rel: 'noopener' }, t('Agencia Española de Protección de Datos')), '.')),
    h('p', { class: 'nota' }, t('Actualizada el {0}.', fechaLarga(FECHA_PRIVACIDAD, locale()).replace(/^[^,]+,\s*/, '')), ' ', t('En caso de duda prevalece la versión en castellano.'))
  ];
}
