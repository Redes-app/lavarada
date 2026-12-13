/** Dibujos propios de los alérgenos: un color y un trazo sencillo para cada uno. */
import { tc } from './idiomas.js';
import { h } from './dom.js';

const ICONOS = {
  'Gluten': ['#b9791a', 'M12 21V8M12 8c-2-1-2.5-3-2.5-4 2 .5 2.5 2 2.5 4zm0 0c2-1 2.5-3 2.5-4-2 .5-2.5 2-2.5 4zM12 13c-3 0-4.5-2-4.5-3.5 2.5 0 4.5 1 4.5 3.5zm0 0c3 0 4.5-2 4.5-3.5-2.5 0-4.5 1-4.5 3.5zM12 18c-3 0-4.5-2-4.5-3.5 2.5 0 4.5 1 4.5 3.5zm0 0c3 0 4.5-2 4.5-3.5-2.5 0-4.5 1-4.5 3.5z'],
  'Crustáceos': ['#c8472b', 'M17 7c-6-2-11 1-11 6 0 3 2 5 5 5M17 7c1 4-1 7-5 7-2 0-3 1-3 2M17 7l3-3M17 7l4 1M10 10l1 3M13.5 9l.5 4.5M11 18l-1 2.5M11 18l2.5 1.5'],
  'Huevos': ['#c99700', 'M12 4c-3.5 0-6 6-6 9.5a6 6 0 0 0 12 0C18 10 15.5 4 12 4z'],
  'Pescado': ['#1f6fb2', 'M3 12c2.5-4 5-5.5 8-5.5s5 2 6 3.5l4-3v10l-4-3c-1 1.5-3 3.5-6 3.5S5.5 16 3 12zM7.5 10.5v.1'],
  'Cacahuetes': ['#9a5b2c', 'M9 4a4 4 0 0 1 4 6c-.5 1 0 1.5 1.5 2a4.5 4.5 0 1 1-6 5.5c-.5-1.5-1-2-2-2.5A5 5 0 0 1 9 4zM9 8v.1M14 16v.1'],
  'Soja': ['#4f8a10', 'M5 19C3 12 10 4 20 4c0 9-8 17-15 15zM9 15v.1M12 12v.1M15 9v.1'],
  'Leche': ['#2b87a8', 'M9 3h6M10 3v3.5L7.5 10v10a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V10L14 6.5V3M7.5 13h9'],
  'Frutos de cáscara': ['#7a4a1d', 'M6 10c0-3 3-4.5 6-4.5s6 1.5 6 4.5zM7 10c0 5 2.5 8.5 5 10.5 2.5-2 5-5.5 5-10.5M12 5.5V3'],
  'Apio': ['#2f7d32', 'M10 21l-1-10M14 21l1-10M12 21V10M9 11c-3 0-4-2-3-4 2 0 2.5 1 3 1.5C8.5 5 10 3 12 3s3.5 2 3 5.5c.5-.5 1-1.5 3-1.5 1 2 0 4-3 4'],
  'Mostaza': ['#a08300', 'M9 8h6l1.5 3v9a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-9zM10 8V5h4v3M12 5V3M10 15h4'],
  'Sésamo': ['#8a6d4b', 'M8 5c2 2 2.5 4 0 5.5C5.5 9 6 7 8 5zM16 7c2 2 2.5 4 0 5.5-2.5-1.5-2-3.5 0-5.5zM11 13c2 2 2.5 4 0 5.5-2.5-1.5-2-3.5 0-5.5z'],
  'Sulfitos': ['#7b2d5b', 'M7 3h10c.5 6-1.5 9.5-5 9.5S6.5 9 7 3zM12 12.5V20M8.5 21h7M7.3 7h9.4'],
  'Altramuces': ['#b35f00', 'M8 9a3.5 3.5 0 1 0 .1 0M16 7a3.5 3.5 0 1 0 .1 0M13 15a3.5 3.5 0 1 0 .1 0'],
  'Moluscos': ['#5a5fb0', 'M12 20L3.5 10C5 6 8 4 12 4s7 2 8.5 6zM12 20V4M12 20L7 6M12 20l5-14M9.5 20h5']
};

const NS = 'http://www.w3.org/2000/svg';

/** Icono redondo. Los alérgenos añadidos a mano muestran su inicial. */
export function iconoAlergeno(nombre, decorativo = false) {
  const datos = Object.hasOwn(ICONOS, nombre) ? ICONOS[nombre] : null;
  const etiqueta = tc(nombre);
  const nodo = h('span', { class: 'icono-alergeno', title: etiqueta });
  if (decorativo) nodo.setAttribute('aria-hidden', 'true');
  else { nodo.setAttribute('role', 'img'); nodo.setAttribute('aria-label', etiqueta); }
  nodo.style.background = datos ? datos[0] : '#52606d';
  if (!datos) { nodo.textContent = nombre.charAt(0).toUpperCase(); return nodo; }
  const dibujo = document.createElementNS(NS, 'svg');
  dibujo.setAttribute('viewBox', '0 0 24 24');
  const trazo = document.createElementNS(NS, 'path');
  trazo.setAttribute('d', datos[1]);
  dibujo.append(trazo);
  nodo.append(dibujo);
  return nodo;
}

/** Dibuja el mismo icono en una imagen (para el menú imprimible). */
export function pintarIcono(c, nombre, x, y, lado) {
  const datos = Object.hasOwn(ICONOS, nombre) ? ICONOS[nombre] : null;
  c.save();
  c.fillStyle = datos ? datos[0] : '#52606d';
  c.beginPath();
  c.arc(x + lado / 2, y + lado / 2, lado / 2, 0, Math.PI * 2);
  c.fill();
  if (datos) {
    c.translate(x + lado * .12, y + lado * .12);
    c.scale(lado * .76 / 24, lado * .76 / 24);
    c.strokeStyle = '#fff';
    c.lineWidth = 1.6;
    c.lineCap = c.lineJoin = 'round';
    c.stroke(new Path2D(datos[1]));
  } else {
    c.fillStyle = '#fff';
    c.font = `bold ${lado * .6}px sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(nombre.charAt(0).toUpperCase(), x + lado / 2, y + lado / 2);
  }
  c.restore();
}
