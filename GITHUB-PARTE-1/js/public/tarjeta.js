/** Tarjeta de fidelidad del cliente. En el móvil solo se guarda el código. */
import { t, tc } from '../shared/idiomas.js';
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { casillas, codigoLegible } from '../shared/tarjeta.js';
import { titulo, tarjetaNovedad } from './componentes.js';
import { zonaObsequio } from './perfil.js';
import { marca } from '../shared/marca.js';
import { fechaLarga } from '../shared/fechas.js';
import { locale } from '../shared/idiomas.js';

const CLAVE = 'laVarada.tarjeta';
let memoria = '';
/** Último estado recibido, para mostrar algo mientras se actualiza o si no hay conexión. */
let ultimo = null;
/** Si la creación automática falla (sin conexión), no se repite sola: se ofrece reintentar. */
let fallido = false;

function leerCodigo() {
  try { return localStorage.getItem(CLAVE) || memoria; } catch { return memoria; }
}
function guardarCodigo(codigo) {
  memoria = codigo;
  try {
    if (codigo) localStorage.setItem(CLAVE, codigo);
    else localStorage.removeItem(CLAVE);
  } catch { /* solo en memoria */ }
}

function alta(promociones, repintar) {
  const mensaje = h('p', { class: 'mensaje', role: 'status' });
  const usar = async (boton, pedir) => {
    boton.disabled = true;
    mensaje.textContent = t('Un momento…');
    try {
      ultimo = await pedir();
      guardarCodigo(ultimo.codigo);
      repintar();
    } catch (e) {
      fallido = true;
      mensaje.textContent = t(e.message);
      boton.disabled = false;
      boton.hidden = false;
    }
  };
  // La tarjeta se crea sola al abrir esta pantalla: el cliente no tiene que hacer nada.
  const reintentar = h('button', { class: 'boton oro', type: 'button', hidden: !fallido, onclick: e => usar(e.target, api.nuevaTarjeta) }, t('Crear mi tarjeta'));
  if (!fallido) queueMicrotask(() => usar(reintentar, api.nuevaTarjeta));
  const entrada = h('input', { name: 'codigo', required: true, maxlength: '9', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABC-DEF' });
  const recuperar = h('button', { class: 'boton linea', type: 'submit' }, t('Usar este código'));
  return [
    h('div', { class: 'tarjeta centrada' },
      promociones.map(x => [h('h3', {}, tc(x.nombre)), casillas(0, Number(x.sellos))]),
      h('p', { class: 'aviso-tarjeta' }, t('La tarjeta es personal: cada sello es de la persona que consume. No se suman los de otras personas ni los de la mesa.')),
      reintentar,
      h('p', { class: 'nota' }, t('No te pedimos nombre, teléfono ni correo.'))),
    h('form', { class: 'tarjeta', onsubmit: e => { e.preventDefault(); usar(recuperar, () => api.consultarTarjeta(entrada.value)); } },
      h('label', { class: 'campo' }, t('Ya tengo un código'), entrada), recuperar),
    mensaje
  ];
}

function miTarjeta(promociones, codigo, repintar) {
  const zona = h('div', {});
  const mensaje = h('p', { class: 'nota', role: 'status' });
  const pintar = estado => zona.replaceChildren(h('p', { class: 'aviso-tarjeta' }, t('La tarjeta es personal: cada sello es de la persona que consume. No se suman los de otras personas ni los de la mesa.')), ...promociones.map(x => {
    const { sellos = 0 } = estado.promociones?.[x.id] || {}, meta = Number(x.sellos);
    return h('section', { class: 'promocion' },
      h('h3', {}, tc(x.nombre)),
      casillas(sellos, meta),
      sellos >= meta
        ? h('p', { class: 'premio' }, t('¡Premio conseguido! Enseña esta pantalla: {0}', tc(x.premio)))
        : h('p', {}, t('Llevas {0} de {1} sellos.', sellos, meta)),
      h('p', { class: 'nota' }, t('Cómo se consigue un sello: {0}. Completa {1} sellos y tu premio es: {2}.', tc(x.condicion), meta, tc(x.premio))),
      (x.desde || x.hasta) && h('p', { class: 'nota' }, [x.desde && fechaLarga(x.desde, locale()), x.hasta && fechaLarga(x.hasta, locale())].filter(Boolean).join(' – ')));
  }));
  const actualizar = async () => {
    mensaje.textContent = t('Actualizando…');
    try {
      ultimo = await api.consultarTarjeta(codigo);
      pintar(ultimo);
      mensaje.textContent = '';
    } catch (e) {
      mensaje.textContent = t(e.message);
    }
  };
  if (ultimo?.codigo === codigo) pintar(ultimo);
  actualizar();
  return [
    h('div', { class: 'tarjeta centrada fidelidad' },
      h('p', { class: 'sobre' }, t('Tu código')), h('p', { class: 'codigo' }, codigoLegible(codigo)),
      h('p', {}, t('Enséñalo al pedir la cuenta para recibir tu sello.')),
      zona, mensaje,
      h('button', { class: 'boton linea', type: 'button', onclick: actualizar }, t('Actualizar'))),
    h('p', { class: 'nota' }, t('Apunta tu código o haz una captura: lo necesitarás si cambias de móvil.')),
    h('button', {
      class: 'boton linea', type: 'button',
      onclick: () => { if (confirm(t('¿Quitar esta tarjeta del móvil? Anota antes el código para poder recuperarla.'))) { guardarCodigo(''); fallido = true; repintar(); } }
    }, t('Usar otro código'))
  ];
}

export function vistaTarjeta(datos, repintar) {
  const promociones = datos.promociones || [];
  const ofertas = (datos.novedades || []).filter(n => n.tipo === 'Promoción').slice(0, 3).map(tarjetaNovedad);
  if (!promociones.length || marca.verTarjeta !== 'si') return [titulo(t('Tarjeta de fidelidad')), ...ofertas, h('p', { class: 'tarjeta centrada' }, t('La tarjeta no está disponible en este momento.'))];
  const codigo = leerCodigo();
  return [
    titulo(t('Mi tarjeta'), t('Fidelidad {0}', marca.nombre)),
    zonaObsequio(),
    ...ofertas,
    ...(codigo ? miTarjeta(promociones, codigo, repintar) : alta(promociones, repintar))
  ];
}
