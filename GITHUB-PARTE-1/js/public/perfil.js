/** Perfil del cliente, opcional: se crea desde la app y se guarda en su móvil (la foto solo vive allí). */
import { t, tc, locale } from '../shared/idiomas.js';
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { titulo } from './componentes.js';
import { marca } from '../shared/marca.js';

const CLAVE = 'laVarada.perfil';
let memoria = null;
let mensajePendiente = ''; // el aviso de "guardado" sobrevive al repintado de la vista

export function leerPerfil() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || memoria; } catch { return memoria; }
}
function guardarPerfil(perfil) {
  memoria = perfil;
  try { perfil ? localStorage.setItem(CLAVE, JSON.stringify(perfil)) : localStorage.removeItem(CLAVE); } catch { /* solo en memoria */ }
}

/** Países más habituales; el valor guardado es siempre el nombre en castellano, que es lo que lee el equipo. */
const PAISES = ['ES', 'FR', 'DE', 'GB', 'NL', 'BE', 'IT', 'PT', 'CH', 'AT', 'IE', 'SE', 'NO', 'DK', 'PL', 'US'];
const nombrePais = (codigo, idioma) => new Intl.DisplayNames([idioma], { type: 'region' }).of(codigo);

/** Tarjeta del obsequio de cumpleaños. */
export function tarjetaObsequio(estado) {
  const o = estado?.obsequio;
  if (!o) return null;
  if (!o.vigente && !o.canjeado && estado.cumpleHoy) return h('div', { class: 'tarjeta centrada obsequio' },
    h('h3', {}, t('¡Feliz cumpleaños!')), h('p', { class: 'nota' }, t('Todo el equipo te desea un gran día.')));
  if (o.vigente) return h('div', { class: 'tarjeta centrada obsequio' },
    h('h3', {}, t('¡Feliz cumpleaños!')),
    h('p', { class: 'premio' }, tc(o.texto)),
    h('p', { class: 'nota' }, t('Válido hasta el {0}. Enseña esta pantalla al equipo.', fechaLarga(o.hasta, locale()))));
  if (o.canjeado) return h('div', { class: 'tarjeta centrada' }, h('p', { class: 'nota' }, t('Ya has disfrutado tu obsequio de este cumpleaños. ¡Gracias!')));
  return null;
}

/** Contenedor que se rellena solo con el obsequio si la persona tiene perfil y está vigente. */
export function zonaObsequio() {
  const zona = h('div', {});
  const p = leerPerfil();
  if (p?.id) api.estadoPerfil(p.id, p.clave).then(e => { if (typeof e.promos === 'boolean' && e.promos !== p.promos) guardarPerfil({ ...p, promos: e.promos }); const c = tarjetaObsequio(e); if (c) zona.replaceChildren(c); }).catch(() => {});
  return zona;
}

/** Reduce la foto a un cuadrado pequeño para que ocupe poco en el móvil. */
function reducir(archivo) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const lado = Math.min(img.width, img.height), L = 160;
      const lienzo = Object.assign(document.createElement('canvas'), { width: L, height: L });
      lienzo.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, L, L);
      URL.revokeObjectURL(url);
      ok(lienzo.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('La foto no es válida.')); };
    img.src = url;
  });
}

export function vistaPerfil(datos, repintar) {
  const actual = leerPerfil() || {};
  const a = datos?.ajustes || {};
  const aviso = h('p', { class: 'mensaje' + (mensajePendiente ? ' bien' : ''), role: 'status' }, mensajePendiente);
  mensajePendiente = '';
  const idiomaApp = document.documentElement.lang || 'es';
  const otroPais = h('input', { name: 'otroPais', maxlength: '40', placeholder: t('Escribe tu país'), value: actual.pais && !PAISES.some(c => nombrePais(c, 'es') === actual.pais) ? actual.pais : '' });
  const pais = h('select', {
    name: 'pais', required: true, onchange: e => { otroPais.hidden = e.target.value !== '__otro'; }
  }, h('option', { value: '' }, t('Elige tu país')),
    PAISES.map(c => h('option', { value: nombrePais(c, 'es'), selected: nombrePais(c, 'es') === actual.pais }, nombrePais(c, idiomaApp))),
    h('option', { value: '__otro', selected: Boolean(otroPais.value) }, t('Otro país')));
  otroPais.hidden = pais.value !== '__otro';
  const foto = h('img', { class: 'avatar', alt: '', hidden: !actual.foto, src: actual.foto || '' });
  let fotoNueva = actual.foto || '';
  const entradaFoto = h('input', {
    type: 'file', accept: 'image/*', 'aria-label': t('Foto (opcional)'),
    onchange: async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      try { fotoNueva = await reducir(f); foto.src = fotoNueva; foto.hidden = false; } catch { aviso.className = 'mensaje mal'; aviso.textContent = t('La foto no es válida.'); }
    }
  });
  const control = (texto, entrada) => h('label', { class: 'campo' }, texto, entrada);
  const acepto = h('input', { type: 'checkbox', name: 'acepto', required: true, checked: Boolean(actual.id) });
  const promos = h('input', { type: 'checkbox', name: 'promos', checked: actual.promos === true });
  const enviar = h('button', { class: 'boton oro', type: 'submit' }, actual.id ? t('Guardar cambios') : t('Crear mi perfil'));
  const regalo = zonaObsequio();

  const formulario = h('form', {
    class: 'tarjeta',
    onsubmit: async e => {
      e.preventDefault();
      const f = e.target.elements;
      const paisFinal = f.pais.value === '__otro' ? f.otroPais.value.trim() : f.pais.value;
      aviso.className = 'mensaje';
      aviso.textContent = t('Un momento…');
      enviar.disabled = true;
      try {
        const r = await api.guardarPerfil({
          id: actual.id, clave: actual.clave, nombre: f.nombre.value, nacimiento: f.nacimiento.value, whatsapp: f.whatsapp.value, correo: f.correo.value,
          pais: paisFinal, municipio: f.municipio.value, acepto: f.acepto.checked, promos: f.promos.checked
        });
        guardarPerfil({
          id: r.id, clave: r.clave || actual.clave, nombre: f.nombre.value.trim(), nacimiento: f.nacimiento.value, whatsapp: f.whatsapp.value, correo: f.correo.value,
          pais: paisFinal, municipio: f.municipio.value, foto: fotoNueva, promos: f.promos.checked
        });
        aviso.className = 'mensaje bien';
        aviso.textContent = t('Perfil guardado. ¡Gracias!');
        mensajePendiente = aviso.textContent;
        repintar?.();
      } catch (x) { aviso.className = 'mensaje mal'; aviso.textContent = t(x.message); }
      enviar.disabled = false;
    }
  },
  h('div', { class: 'foto-perfil' }, foto, control(t('Foto (opcional, se queda en tu móvil)'), entradaFoto)),
  control(t('Nombre'), h('input', { name: 'nombre', required: true, maxlength: '40', autocomplete: 'given-name', value: actual.nombre || '' })),
  control(t('Fecha de nacimiento'), h('input', { name: 'nacimiento', type: 'date', required: true, max: new Date().toISOString().slice(0, 10), value: actual.nacimiento || '', autocomplete: 'bday' })),
  control(t('WhatsApp'), h('input', { name: 'whatsapp', type: 'tel', maxlength: '25', autocomplete: 'tel', inputmode: 'tel', value: actual.whatsapp || '', placeholder: '+34 600 000 000' })),
  control(t('Correo'), h('input', { name: 'correo', type: 'email', maxlength: '120', autocomplete: 'email', value: actual.correo || '' })),
  control(t('País'), pais), otroPais,
  control(t('Municipio'), h('input', { name: 'municipio', maxlength: '60', autocomplete: 'address-level2', value: actual.municipio || '' })),
  h('label', { class: 'casilla consentimiento' }, acepto, ' ',
    t('Acepto que {0} guarde estos datos para felicitarme en mi cumpleaños y darme mi obsequio. Puedo borrar mi perfil cuando quiera.', marca.nombre), ' ',
    h('a', { href: '#privacidad' }, t('Política de privacidad'))),
  h('label', { class: 'casilla consentimiento' }, promos, ' ',
    t('Acepto recibir promociones, eventos y menús especiales de {0} por WhatsApp y correo. Es opcional, no hace falta para crear el perfil y puedo darme de baja cuando quiera.', marca.nombre)),
  enviar, aviso);

  const borrar = actual.id && h('button', {
    type: 'button', class: 'boton linea',
    onclick: async () => {
      if (!window.confirm(t('¿Borrar tu perfil? Se eliminan tus datos de nuestra lista.'))) return;
      try { await api.borrarPerfil(actual.id, actual.clave); } catch (x) { if (x.codigo !== 'NO_ENCONTRADO') { aviso.className = 'mensaje mal'; aviso.textContent = t(x.message); return; } }
      guardarPerfil(null);
      repintar?.();
    }
  }, t('Borrar mi perfil'));

  const premio = a.obsequioActivo !== 'no' && a.obsequioTexto
    ? t('Si lo creas, el día de tu cumpleaños te felicitamos y tienes un obsequio: {0}. Válido {1} días.', tc(a.obsequioTexto), a.obsequioDias || 15)
    : t('Si lo creas, el día de tu cumpleaños te felicitamos.');
  return [
    titulo(t('Mi perfil'), marca.nombre),
    h('p', { class: 'nota' }, t('Es opcional: puedes usar toda la app sin crear un perfil.'), ' ', premio),
    actual.nombre && h('p', { class: 'saludo' }, t('Hola, {0}', actual.nombre)),
    regalo, formulario, borrar
  ];
}
