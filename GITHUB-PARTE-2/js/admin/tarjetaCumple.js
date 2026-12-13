/** Tarjeta de cumpleaños como imagen: colores y logotipo del local, con el texto que escribe el equipo. */
import { h } from '../shared/dom.js';
import { marca, logo, oscurecer } from '../shared/marca.js';

const ANCHO = 1080, ALTO = 1350;

/** Parte un texto en líneas que caben en `max` píxeles. */
function lineas(c, texto, max) {
  const salida = [];
  String(texto).split('\n').forEach(parrafo => {
    let actual = '';
    parrafo.split(/\s+/).filter(Boolean).forEach(palabra => {
      const prueba = actual ? actual + ' ' + palabra : palabra;
      if (c.measureText(prueba).width > max && actual) { salida.push(actual); actual = palabra; } else actual = prueba;
    });
    salida.push(actual);
  });
  return salida;
}

const cargar = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** → canvas. `texto` es el mensaje ya sin llaves; `obsequio` es opcional. */
export async function dibujarTarjeta({ nombre, texto, obsequio }) {
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const c = lienzo.getContext('2d');
  const fondo = c.createLinearGradient(0, 0, 0, ALTO);
  fondo.addColorStop(0, oscurecer(marca.colorPrincipal, 0.35)); fondo.addColorStop(1, marca.colorPrincipal);
  c.fillStyle = fondo; c.fillRect(0, 0, ANCHO, ALTO);
  // confeti
  const colores = [marca.colorDestacado, marca.colorSecundario, '#ffffff'];
  for (let i = 0; i < 70; i++) {
    const x = (i * 197) % ANCHO, y = (i * 331) % ALTO, r = 6 + (i % 5) * 3;
    c.globalAlpha = 0.35; c.fillStyle = colores[i % 3];
    if (i % 2) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); } else { c.save(); c.translate(x, y); c.rotate(i); c.fillRect(-r, -r / 2, r * 2.4, r); c.restore(); }
  }
  c.globalAlpha = 1;
  // marco
  c.strokeStyle = marca.colorDestacado; c.lineWidth = 6; c.strokeRect(50, 50, ANCHO - 100, ALTO - 100);
  const imagen = await cargar(logo());
  let y = 130;
  if (imagen) { const alto = 190, ancho = alto * imagen.width / imagen.height; c.drawImage(imagen, (ANCHO - Math.min(ancho, 520)) / 2, y, Math.min(ancho, 520), Math.min(ancho, 520) * imagen.height / imagen.width); y += Math.min(alto, 520 * imagen.height / imagen.width) + 70; }
  c.textAlign = 'center'; c.fillStyle = marca.colorDestacado; c.font = 'bold 96px Georgia, serif';
  c.fillText('¡Feliz cumpleaños!', ANCHO / 2, y + 90);
  c.fillStyle = '#fff'; c.font = 'bold 84px Georgia, serif';
  lineas(c, nombre, 860).forEach((l, i) => c.fillText(l, ANCHO / 2, y + 220 + i * 96));
  c.font = '44px Georgia, serif'; c.fillStyle = '#fff';
  const cuerpo = lineas(c, texto, 820);
  const inicio = y + 360;
  cuerpo.slice(0, 7).forEach((l, i) => c.fillText(l, ANCHO / 2, inicio + i * 62));
  if (obsequio) {
    const caja = inicio + Math.min(cuerpo.length, 7) * 62 + 30;
    c.fillStyle = marca.colorDestacado; c.beginPath(); c.roundRect(110, caja, ANCHO - 220, 150, 28); c.fill();
    c.fillStyle = '#12303a'; c.font = 'bold 40px Georgia, serif';
    lineas(c, 'Te regalamos: ' + obsequio, ANCHO - 300).slice(0, 2).forEach((l, i) => c.fillText(l, ANCHO / 2, caja + 62 + i * 52));
  }
  c.fillStyle = '#fff'; c.font = 'italic 40px Georgia, serif'; c.fillText(marca.nombre, ANCHO / 2, ALTO - 110);
  return lienzo;
}

/** Comparte la tarjeta (el móvil deja elegir WhatsApp); si no puede, la descarga. */
export async function compartirTarjeta(datos) {
  const lienzo = await dibujarTarjeta(datos);
  const blob = await new Promise(ok => lienzo.toBlob(ok, 'image/png'));
  const nombre = 'tarjeta-cumpleanos.png';
  const archivo = new File([blob], nombre, { type: 'image/png' });
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: '¡Feliz cumpleaños!' }); return 'Tarjeta compartida.'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  const enlace = h('a', { href: URL.createObjectURL(blob), download: nombre });
  document.body.append(enlace); enlace.click(); enlace.remove();
  return 'Tarjeta descargada: ya puedes enviarla por WhatsApp.';
}

/** Vista previa para el editor. */
export async function vistaPrevia(datos) {
  const lienzo = await dibujarTarjeta(datos);
  lienzo.style.cssText = 'width:100%;max-width:340px;height:auto;border-radius:12px;display:block;margin:.5rem auto';
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', 'Vista previa de la tarjeta de cumpleaños');
  return lienzo;
}
