/** Código QR de La Varada: siempre el mismo enlace, para descargar en PNG y en PDF. */
import { h } from '../shared/dom.js';
import { dibujarQR } from '../shared/qr.js';
import { pdfA4 } from '../shared/pdf.js';
import { marca } from '../shared/marca.js';
import { editorCarteles } from './editorCarteles.js';

/** El QR apunta a la portada de la app; «o=qr» solo sirve para contar cuántos entran por el QR. */
export const enlaceQR = () => `${location.origin}/?o=qr`;

const descargar = (blob, nombre) => {
  const a = h('a', { href: URL.createObjectURL(blob), download: nombre });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
};
const aBlob = (canvas, tipo, calidad) => new Promise(ok => canvas.toBlob(ok, tipo, calidad));

/** Hoja A4 a 150 puntos por pulgada, lista para imprimir y poner en las mesas. */
function hoja(nombre) {
  const lienzo = h('canvas', {});
  lienzo.width = 1240; lienzo.height = 1754;
  const c = lienzo.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 1240, 1754);
  c.textAlign = 'center';
  c.fillStyle = '#0b2a4a';
  c.font = '700 110px Georgia, serif';
  c.fillText(nombre, 620, 330);
  c.fillStyle = '#b8892b';
  c.fillRect(520, 380, 200, 6);
  c.drawImage(dibujarQR(h('canvas', {}), enlaceQR(), 880), 180, 480);
  c.fillStyle = '#0b2a4a';
  c.font = '500 54px Georgia, serif';
  c.fillText('Escanea para ver la carta,', 620, 1480);
  c.fillText('los menús y reservar', 620, 1550);
  return lienzo;
}

export function vistaQR(datos, token, alFallar) {
  const vista = h('canvas', { class: 'qr-vista', role: 'img', 'aria-label': 'Código QR de la app' });
  dibujarQR(vista, enlaceQR(), 640);
  const estado = h('p', { class: 'mensaje', role: 'status' });
  return [
    h('h2', {}, 'Código QR'),
    h('p', { class: 'nota' }, 'Pon este QR en las mesas, el escaparate o los folletos. Siempre lleva el mismo enlace: aunque cambies menús, carta o fotos, el QR seguirá valiendo y no hace falta imprimirlo otra vez.'),
    h('div', { class: 'tarjeta centrada' }, vista,
      h('p', { class: 'nota' }, 'Enlace: ' + enlaceQR()),
      h('button', { type: 'button', class: 'boton oro', onclick: async () => {
        const lienzo = dibujarQR(h('canvas', {}), enlaceQR(), 1200);
        descargar(await aBlob(lienzo, 'image/png'), 'qr-la-varada.png');
        estado.textContent = 'Descargado el PNG.';
      } }, 'Descargar PNG'),
      h('button', { type: 'button', class: 'boton linea', onclick: async () => {
        const lienzo = hoja(marca.nombre);
        const jpeg = new Uint8Array(await (await aBlob(lienzo, 'image/jpeg', 0.95)).arrayBuffer());
        descargar(pdfA4(jpeg, lienzo.width, lienzo.height), 'qr-la-varada.pdf');
        estado.textContent = 'Descargado el PDF (hoja A4 lista para imprimir).';
      } }, 'Descargar PDF'),
      estado),
    editorCarteles(datos, token, alFallar, enlaceQR(), descargar)
  ];
}
