/** Dibuja un código QR en un canvas. El enlace que contiene es el que se le pasa, sin nada más. */
import qrcode from '../vendor/qrcode.js';

/** Margen blanco obligatorio alrededor del QR, en módulos. */
const SILENCIO = 4;

/** Pinta el QR ocupando `lado` píxeles (con su margen) y devuelve el canvas. */
export function dibujarQR(canvas, texto, lado, { fondo = '#ffffff', tinta = '#0b2a4a' } = {}) {
  const qr = qrcode(0, 'Q');
  qr.addData(texto, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const modulo = Math.floor(lado / (n + SILENCIO * 2));
  const total = modulo * (n + SILENCIO * 2);
  canvas.width = canvas.height = total;
  const c = canvas.getContext('2d');
  c.fillStyle = fondo;
  c.fillRect(0, 0, total, total);
  c.fillStyle = tinta;
  for (let f = 0; f < n; f++) {
    for (let col = 0; col < n; col++) {
      if (qr.isDark(f, col)) c.fillRect((col + SILENCIO) * modulo, (f + SILENCIO) * modulo, modulo, modulo);
    }
  }
  return canvas;
}
