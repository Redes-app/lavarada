/** Sacar las reservas del día del admin: imprimir, enviar por WhatsApp o compartir como imagen. */
import { h } from '../shared/dom.js';

/** Imprime solo el bloque que se le pasa (el resto de la pantalla se oculta al imprimir). */
export function imprimir(bloque) {
  const zona = h('div', { id: 'impresion' }, bloque);
  document.body.append(zona);
  document.documentElement.classList.add('imprimiendo');
  const limpiar = () => { document.documentElement.classList.remove('imprimiendo'); zona.remove(); window.removeEventListener('afterprint', limpiar); };
  window.addEventListener('afterprint', limpiar);
  try { window.print(); } finally { if (!window.matchMedia('print').matches) setTimeout(limpiar, 1500); }
}

export const enviarPorWhatsApp = texto => window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');

const ANCHO = 900;

/** Dibuja el día: título, un plano por zona con las mesas coloreadas y la lista de reservas. */
export function dibujarDia(modelo) {
  const lineas = modelo.lineas;
  const planos = modelo.zonas;
  const altoPlano = 420;
  const alto = 90 + planos.length * (altoPlano + 60) + 40 + lineas.length * 34 + 30;
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO; lienzo.height = alto;
  const c = lienzo.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, ANCHO, alto);
  c.fillStyle = '#12303a'; c.font = 'bold 30px sans-serif'; c.fillText(modelo.titulo, 30, 52);
  let y = 90;
  planos.forEach(z => {
    c.fillStyle = '#12303a'; c.font = 'bold 20px sans-serif'; c.fillText(z.nombre, 30, y + 8);
    const x0 = 30, y0 = y + 20, w = ANCHO - 60, hh = altoPlano;
    c.fillStyle = '#f1f8fb'; c.fillRect(x0, y0, w, hh);
    c.strokeStyle = '#9cc3cf'; c.setLineDash([8, 6]); c.strokeRect(x0, y0, w, hh); c.setLineDash([]);
    const pos = m => [x0 + w * m.x / 100, y0 + hh * m.y / 100];
    z.uniones.forEach(u => {
      c.strokeStyle = u.color; c.globalAlpha = .55; c.lineWidth = 10; c.lineCap = 'round';
      c.beginPath(); u.ids.map(id => z.mesas.find(m => m.id === id)).filter(Boolean).forEach((m, i) => { const [px, py] = pos(m); i ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.stroke(); c.globalAlpha = 1;
    });
    z.mesas.forEach(m => {
      const [px, py] = pos(m);
      const bw = 78, bh = 52;
      const partes = m.mitades ? [m.mitades.a, m.mitades.b] : [m.color];
      partes.forEach((col, i) => {
        const pw = bw / partes.length;
        c.fillStyle = col || '#fff'; c.fillRect(px - bw / 2 + i * pw, py - bh / 2, pw, bh);
      });
      c.strokeStyle = '#1f7a8c'; c.lineWidth = 2; c.strokeRect(px - bw / 2, py - bh / 2, bw, bh);
      c.fillStyle = (m.mitades ? m.mitades.a || m.mitades.b : m.color) ? '#fff' : '#12303a';
      c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText(m.nombre, px, py - 2);
      c.font = '12px sans-serif'; c.fillText(m.texto || `${m.plazas} pl.`, px, py + 15); c.textAlign = 'left';
    });
    y += altoPlano + 60;
  });
  c.fillStyle = '#12303a'; c.font = '20px sans-serif';
  lineas.forEach((l, i) => {
    const fy = y + 20 + i * 34;
    c.fillStyle = l.color || '#ccc'; c.fillRect(30, fy - 16, 14, 22);
    c.fillStyle = '#12303a'; c.fillText(l.texto, 56, fy);
  });
  return lienzo;
}

/** Comparte la imagen del día; si el aparato no sabe compartir archivos, la descarga. */
export async function compartirImagen(modelo, nombre = 'reservas.png') {
  const lienzo = dibujarDia(modelo);
  const blob = await new Promise(ok => lienzo.toBlob(ok, 'image/png'));
  const archivo = new File([blob], nombre, { type: 'image/png' });
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: modelo.titulo }); return 'Imagen compartida.'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  const enlace = h('a', { href: URL.createObjectURL(blob), download: nombre });
  document.body.append(enlace); enlace.click(); enlace.remove();
  return 'Imagen descargada.';
}
