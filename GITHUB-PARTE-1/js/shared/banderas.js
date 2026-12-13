/** Banderas de los idiomas de la app, dibujadas para que se vean igual en todos los dispositivos. */
const franjas = (colores, vertical) => colores.map((c, i) => vertical
  ? `<rect x="${i * 10}" width="10" height="20" fill="${c}"/>`
  : `<rect y="${(i * 20 / colores.length).toFixed(2)}" width="30" height="${(20 / colores.length + .05).toFixed(2)}" fill="${c}"/>`).join('');

const DIBUJOS = {
  es: '<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>',
  ca: franjas(['#fcdd09', '#da121a', '#fcdd09', '#da121a', '#fcdd09', '#da121a', '#fcdd09', '#da121a', '#fcdd09']),
  en: '<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/>'
    + '<path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6.6"/>'
    + '<path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="4"/>',
  fr: franjas(['#0055a4', '#ffffff', '#ef4135'], true),
  de: franjas(['#000000', '#dd0000', '#ffce00'])
};

export function bandera(codigo) {
  const plantilla = document.createElement('template');
  plantilla.innerHTML = `<svg class="bandera" viewBox="0 0 30 20" aria-hidden="true" focusable="false">${DIBUJOS[codigo]}</svg>`;
  return plantilla.content.firstChild;
}
