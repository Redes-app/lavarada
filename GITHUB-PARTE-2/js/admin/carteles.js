/** Carteles con el código QR: pequeño para las mesas (A7) y grande para el cristal (A4). */
import { h } from '../shared/dom.js';
import { dibujarQR } from '../shared/qr.js';
import { A4, A7, pdfPagina } from '../shared/pdf.js';
import { logo } from '../shared/marca.js';

/** Medidas de diseño: todo se dibuja en 1240 × 1754 y se escala al tamaño final. */
const BASE = { ancho: 1240, alto: 1754 };

/** Textos y aspecto de partida; lo que guarde Luisa en Ajustes los sustituye. */
export const CARTEL_DEFECTO = {
  titulo: 'Carta, menús y reservas',
  subtitulo: 'Escanea el código con tu móvil',
  lineas: ['Escaneja per veure la carta i reservar', 'Scan to see the menu and book', 'Scannez pour voir la carte et réserver', 'Scanne für Speisekarte und Reservierung'],
  color: 'turquesa',
  logo: true
};

export const CARTEL_COLORES = {
  turquesa: { nombre: 'Turquesa', banda: '#1f7a8c' },
  burdeos: { nombre: 'Burdeos', banda: '#5a1030' },
  azul: { nombre: 'Azul marino', banda: '#0b2a4a' },
  dorado: { nombre: 'Dorado', banda: '#b8892b' }
};

/** Lo guardado en Ajustes → opciones del cartel; lo que falte se completa con lo de partida. */
export function opcionesCartel(ajustes = {}) {
  const guardadas = String(ajustes.cartelLineas ?? '').split('\n').map(x => x.trim()).filter(Boolean);
  return {
    titulo: ajustes.cartelTitulo || CARTEL_DEFECTO.titulo,
    subtitulo: ajustes.cartelTitulo ? (ajustes.cartelSubtitulo || '') : CARTEL_DEFECTO.subtitulo,
    lineas: ajustes.cartelTitulo ? guardadas : CARTEL_DEFECTO.lineas,
    color: CARTEL_COLORES[ajustes.cartelColor] ? ajustes.cartelColor : CARTEL_DEFECTO.color,
    logo: ajustes.cartelLogo !== 'no'
  };
}

/** Escribe el texto en una línea, reduciendo la letra si no cabe en `ancho`. */
function linea(c, texto, y, tamano, peso, ancho) {
  let t = tamano;
  c.font = `${peso} ${t}px Georgia, serif`;
  while (c.measureText(texto).width > ancho && t > 20) { t -= 2; c.font = `${peso} ${t}px Georgia, serif`; }
  c.fillText(texto, BASE.ancho / 2, y);
}

const cargar = url => new Promise((ok, mal) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => mal(new Error('No se pudo cargar el logotipo.'));
  img.src = url;
});

/** Cartel en un lienzo de `anchoPx` de ancho (la altura sale por la proporción A). */
export async function dibujarCartel(anchoPx, enlace, opciones = CARTEL_DEFECTO) {
  const escala = anchoPx / BASE.ancho;
  const lienzo = h('canvas', {});
  lienzo.width = anchoPx; lienzo.height = Math.round(BASE.alto * escala);
  const c = lienzo.getContext('2d');
  c.scale(escala, escala);
  c.fillStyle = '#fffaf0';
  c.fillRect(0, 0, BASE.ancho, BASE.alto);
  c.fillStyle = CARTEL_COLORES[opciones.color].banda;
  c.fillRect(0, 0, BASE.ancho, 36);
  c.fillRect(0, BASE.alto - 36, BASE.ancho, 36);
  c.textAlign = 'center';

  let logoImg = null;
  try { if (opciones.logo) logoImg = await cargar(logo()); } catch { /* sin logotipo se escribe el nombre */ }
  if (logoImg) {
    const alto = 290, ancho = Math.min(900, alto * logoImg.width / logoImg.height);
    c.drawImage(logoImg, (BASE.ancho - ancho) / 2, 100, ancho, alto);
  }
  c.fillStyle = '#b8892b';
  c.fillRect(520, 430, 200, 6);

  c.fillStyle = '#0b2a4a';
  linea(c, opciones.titulo, 550, 96, 700, 1100);
  if (opciones.subtitulo) linea(c, opciones.subtitulo, 625, 54, 500, 1100);

  // Marco blanco alrededor del QR para que se lea bien aunque el papel no sea blanco.
  c.fillStyle = '#ffffff';
  c.fillRect(235, 665, 770, 770);
  c.strokeStyle = '#b8892b';
  c.lineWidth = 6;
  c.strokeRect(235, 665, 770, 770);
  c.drawImage(dibujarQR(h('canvas', {}), enlace, 770), 235, 665);

  c.fillStyle = '#0b2a4a';
  const paso = Math.min(56, 220 / Math.max(opciones.lineas.length, 1));
  opciones.lineas.forEach((texto, i) => linea(c, texto, 1510 + i * paso, 44, 500, 1100));
  return lienzo;
}

/** PDF listo para imprimir: `pagina` es A7 (mesas) o A4 (cristal). */
export async function pdfCartel(tamano, enlace, opciones) {
  const pagina = tamano === 'A7' ? A7 : A4;
  const lienzo = await dibujarCartel(tamano === 'A7' ? 874 : 1240, enlace, opciones);
  const blob = await new Promise(ok => lienzo.toBlob(ok, 'image/jpeg', 0.95));
  return pdfPagina(new Uint8Array(await blob.arrayBuffer()), lienzo.width, lienzo.height, pagina);
}
