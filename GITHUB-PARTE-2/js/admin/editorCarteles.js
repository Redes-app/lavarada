/** Editor de los carteles con QR: textos, color y logotipo, con vista previa y descarga en PDF. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { CARTEL_COLORES, CARTEL_DEFECTO, dibujarCartel, opcionesCartel, pdfCartel } from './carteles.js';

/** `enlace` es el enlace del QR; `descargar(blob, nombre)` lo da la pantalla del QR. */
export function editorCarteles(datos, token, alFallar, enlace, descargar) {
  const ahora = opcionesCartel(datos.ajustes);
  const titulo = h('input', { name: 'cartelTitulo', value: ahora.titulo, maxlength: '40', required: true });
  const subtitulo = h('input', { name: 'cartelSubtitulo', value: ahora.subtitulo, maxlength: '50' });
  const lineas = h('textarea', { name: 'cartelLineas', rows: '5', 'aria-label': 'Frases en otros idiomas' }, ahora.lineas.join('\n'));
  const color = h('select', { name: 'cartelColor' },
    Object.entries(CARTEL_COLORES).map(([id, c]) => h('option', { value: id, selected: id === ahora.color }, c.nombre)));
  const logo = h('input', { type: 'checkbox', name: 'cartelLogo', checked: ahora.logo });
  const vista = h('div', { class: 'vista-cartel' });
  const estado = h('p', { class: 'mensaje', role: 'status' });
  const avisar = (texto, clase = '') => { estado.textContent = texto; estado.className = 'mensaje ' + clase; };

  const actuales = () => ({
    titulo: titulo.value.trim() || CARTEL_DEFECTO.titulo,
    subtitulo: subtitulo.value.trim(),
    lineas: lineas.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 6),
    color: color.value,
    logo: logo.checked
  });

  let pintando = 0;
  const pintar = async () => {
    const vez = ++pintando;
    const lienzo = await dibujarCartel(420, enlace, actuales());
    if (vez !== pintando) return;
    lienzo.className = 'cartel-vista';
    lienzo.setAttribute('role', 'img');
    lienzo.setAttribute('aria-label', 'Vista previa del cartel');
    vista.replaceChildren(lienzo);
  };
  [titulo, subtitulo, lineas, color, logo].forEach(x => x.addEventListener('input', pintar));
  pintar();

  const bajar = (tamano, nombre) => async e => {
    e.target.disabled = true;
    try { descargar(await pdfCartel(tamano, enlace, actuales()), nombre); avisar(`Descargado ${nombre}.`, 'bien'); } catch (x) { avisar(x.message, 'mal'); }
    e.target.disabled = false;
  };

  const formulario = h('form', {
    class: 'formulario',
    onsubmit: async e => {
      e.preventDefault();
      const boton = e.submitter;
      boton.disabled = true;
      avisar('Guardando…');
      const o = actuales();
      try {
        datos.ajustes = await api.guardarCartel(token, { cartelTitulo: o.titulo, cartelSubtitulo: o.subtitulo, cartelLineas: o.lineas, cartelColor: o.color, cartelLogo: o.logo ? 'si' : 'no' });
        avisar('Guardado. Los carteles que descargues saldrán así.', 'bien');
      } catch (x) { avisar(x.message, 'mal'); alFallar?.(x); }
      boton.disabled = false;
    }
  },
  h('label', { class: 'campo' }, 'Titular', titulo),
  h('label', { class: 'campo' }, 'Subtítulo (opcional)', subtitulo),
  h('label', { class: 'campo' }, 'Frases en otros idiomas (una por línea, hasta 6)', lineas),
  h('label', { class: 'campo' }, 'Color de las bandas', color),
  h('label', { class: 'casilla' }, logo, 'Mostrar el logotipo'),
  h('div', { class: 'acciones' },
    h('button', { type: 'submit', class: 'boton oro' }, 'Guardar textos'),
    h('button', { type: 'button', class: 'boton linea', onclick: () => {
      titulo.value = CARTEL_DEFECTO.titulo; subtitulo.value = CARTEL_DEFECTO.subtitulo; lineas.value = CARTEL_DEFECTO.lineas.join('\n');
      color.value = CARTEL_DEFECTO.color; logo.checked = true; pintar(); avisar('Textos originales puestos. Pulsa «Guardar textos» si quieres quedarte con ellos.');
    } }, 'Volver a los textos originales')));

  return h('div', { class: 'tarjeta' },
    h('h3', {}, 'Carteles para imprimir'),
    h('p', { class: 'nota' }, 'Cambia los textos, el color o el logotipo y mira cómo queda. El pequeño (A7) es para las mesas y el grande (A4) para pegar en el cristal. Imprímelos en color sobre papel blanco.'),
    h('div', { class: 'editor-cartel' }, formulario, vista),
    h('div', { class: 'acciones' },
      h('button', { type: 'button', class: 'boton oro', onclick: bajar('A7', 'cartel-mesa-A7.pdf') }, 'Cartel de mesa (A7)'),
      h('button', { type: 'button', class: 'boton oro', onclick: bajar('A4', 'cartel-cristal-A4.pdf') }, 'Cartel para el cristal (A4)')),
    estado);
}
