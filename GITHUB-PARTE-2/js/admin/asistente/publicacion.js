/** Panel del asistente: propone texto e imagen para revisarlos y compartirlos. */
import { h } from '../../shared/dom.js';
import { redactar, REDES } from './textos.js';
import { dibujar } from './imagen.js';
import { descargarA4 } from './a4.js';

export function panelPublicacion(menu, ajustes) {
  // Cada vez empieza por una redacción distinta.
  let variante = Math.floor(Math.random() * 120);
  const estado = h('p', { class: 'mensaje', role: 'status' });
  const avisar = (mensaje, mal = false) => { estado.textContent = mensaje; estado.className = 'mensaje ' + (mal ? 'mal' : 'bien'); };
  const lienzo = h('canvas', { class: 'vista-imagen', role: 'img', 'aria-label': 'Imagen del menú para publicar' });
  const copia = h('textarea', { rows: '14', 'aria-label': 'Texto de la publicación' });
  const destino = h('select', { onchange: () => escribir() }, REDES.map(([id, n]) => h('option', { value: id }, n)));
  const nota = h('input', {
    maxlength: '200', placeholder: 'Escribe lo que hace especial este día', oninput: () => escribir(),
    onkeydown: e => { if (e.key === 'Enter') e.preventDefault(); }
  });
  function escribir() { copia.value = redactar(menu, ajustes, destino.value, variante, nota.value); }

  let archivo = null;
  const acciones = h('div', {});
  const nombre = `la-varada-menu-${menu.fecha}.jpg`;

  const copiar = async () => {
    try { await navigator.clipboard.writeText(copia.value); avisar('Texto copiado.'); }
    catch { copia.select(); avisar('Selecciona el texto y cópialo a mano.', true); }
  };
  const descargar = () => {
    const url = URL.createObjectURL(archivo);
    h('a', { href: url, download: nombre }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    avisar('Imagen descargada.');
  };
  /** Abre el menú de compartir del teléfono. El texto se copia antes porque algunas redes no lo reciben. */
  const compartir = async () => {
    try {
      navigator.clipboard?.writeText(copia.value).catch(() => {});
      await navigator.share({ files: [archivo], text: copia.value });
      avisar('Si el texto no aparece en la publicación, pégalo: ya está copiado.');
    } catch (e) {
      if (e.name !== 'AbortError') avisar('No se ha podido compartir. Descarga la imagen y copia el texto.', true);
    }
  };

  const boton = (t, onclick, clase = 'linea') => h('button', { type: 'button', class: 'boton ' + clase, onclick }, t);
  const imprimir = async () => {
    try {
      await descargarA4(menu, ajustes, `la-varada-menu-${menu.fecha}-A4.pdf`);
      avisar('Menú A4 descargado en PDF.');
    } catch { avisar('No se ha podido crear el PDF.', true); }
  };
  const red = (usuario, base, t) => usuario && h('a', { class: 'boton linea', href: base + usuario, target: '_blank', rel: 'noopener' }, `${t} @${usuario}`);

  dibujar(lienzo, menu, ajustes).then(() => lienzo.toBlob(b => {
    archivo = new File([b], nombre, { type: 'image/jpeg' });
    const puede = navigator.canShare?.({ files: [archivo] });
    acciones.replaceChildren(...[puede && boton('Aprobar y compartir', compartir, 'oro'),
      boton('Descargar imagen', descargar), boton('Copiar texto', copiar)].filter(Boolean));
  }, 'image/jpeg', .92)).catch(e => avisar(e.message, true));

  escribir();
  return h('section', { class: 'tarjeta publicacion' },
    h('h3', { tabindex: '-1' }, 'Tu publicación'),
    lienzo,
    h('label', { class: 'campo' }, '¿Dónde lo vas a publicar?', destino),
    h('label', { class: 'campo' }, 'Nota del día (opcional)', nota),
    boton('Proponer otro texto', () => { variante += 1; escribir(); }),
    h('label', { class: 'campo separado' }, 'Revisa y retoca el texto', copia),
    acciones, boton('Descargar menú A4 (PDF)', imprimir), estado,
    h('p', { class: 'nota' }, 'Nada se publica solo: tú decides cuándo compartirlo.'),
    red(ajustes.instagram, 'https://www.instagram.com/', 'Instagram'),
    red(ajustes.facebook, 'https://www.facebook.com/', 'Facebook'));
}
