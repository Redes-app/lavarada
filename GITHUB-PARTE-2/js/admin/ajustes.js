import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { fechaLarga } from '../shared/fechas.js';
import { campo, formulario } from './formulario.js';

function editorFestivos(inicial) {
  let lista = inicial.split(',').filter(Boolean);
  const ul = h('ul', { class: 'festivos' });
  const fecha = h('input', { type: 'date', 'aria-label': 'Nueva fecha festiva' });
  const pintar = () => ul.replaceChildren(...lista.map(f => h('li', {}, fechaLarga(f),
    h('button', { type: 'button', class: 'quitar', onclick: () => { lista = lista.filter(x => x !== f); pintar(); } }, 'Quitar'))));
  pintar();
  const nodo = h('fieldset', {}, h('legend', {}, 'Festivos (menú de fin de semana)'), ul,
    h('div', { class: 'anadir' }, fecha, h('button', {
      type: 'button', class: 'boton linea',
      onclick: () => { if (fecha.value && !lista.includes(fecha.value)) { lista = [...lista, fecha.value].sort(); pintar(); } fecha.value = ''; }
    }, 'Añadir fecha')),
    h('p', { class: 'nota' }, 'Pulsa «Guardar cambios» para aplicarlos.'));
  return { nodo, valor: () => lista.join(',') };
}

export function vistaAjustes(datos, token, alFallar) {
  const a = datos.ajustes;
  const festivos = editorFestivos(a.festivos);
  const texto = (nombre, etiqueta, extra = {}) => campo(etiqueta, { name: nombre, value: a[nombre], ...extra });
  return [h('h2', {}, 'Contacto y redes'), formulario({
    boton: 'Guardar cambios',
    alFallar,
    enviar: async f => {
      const nuevos = Object.fromEntries(new FormData(f));
      datos.ajustes = await api.guardarAjustes(token, { ...nuevos, festivos: festivos.valor() });
      for (const nombre of ['instagram', 'facebook', 'telefono', 'whatsapp']) f.elements[nombre].value = datos.ajustes[nombre];
      return 'Cambios guardados.';
    }
  },
  texto('instagram', 'Instagram (usuario o dirección del perfil)', { maxlength: '120', autocapitalize: 'none' }),
  texto('facebook', 'Facebook (nombre de usuario o dirección de la página)', { maxlength: '120', autocapitalize: 'none' }),
  texto('resenas', 'Enlace para valorar en Google (opcional; pégalo tal cual)', { type: 'url', maxlength: '800', autocapitalize: 'none', placeholder: 'https://g.page/…' }),
  texto('resenasDestacadas', 'Reseñas de Google que quieres enseñar (una por línea: Nombre | lo que escribió). Copia solo reseñas reales, tal cual', { type: 'textarea', maxlength: '2400', placeholder: 'María | Un sitio precioso y un trato excelente' }),
  texto('aviso', 'Aviso breve en el inicio (déjalo vacío para ocultarlo)', { type: 'textarea', maxlength: '240' }),
  texto('whatsapp', 'WhatsApp que ven los clientes', { type: 'tel', required: true }),
  texto('telefono', 'Teléfono para llamadas', { type: 'tel', required: true }),
  texto('direccion', 'Dirección', { required: true, maxlength: '150' }),
  texto('urlApp', 'Dirección de la app (la que abren los clientes; sirve para el enlace de cancelar reservas)', { type: 'url', maxlength: '300', autocapitalize: 'none', placeholder: 'https://…', value: a.urlApp || (location.protocol === 'https:' ? location.origin + '/' : '') }),
  texto('correoAvisos', 'Correo para los avisos de reservas', { type: 'email', required: true }),
  festivos.nodo)];
}
