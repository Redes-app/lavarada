/** Dibuja la imagen vertical (1080 × 1350) para Instagram y Facebook. */
import { euros, telefono } from '../../shared/formato.js';
import { bloques } from '../../shared/menu.js';
import { separar } from '../../shared/alergenos.js';
import { fechaCorta } from './textos.js';
import { logo as rutaLogo, tonos } from '../../shared/marca.js';

import { titular, letra as texto, cargar, cargarFuentes, partir, alergenosConfirmados, filaIconos, leyenda } from './lienzo.js';

const W = 1080, H = 1350;

/** Lista de líneas del menú para un tamaño de letra; permite comprobar si cabe. */
function componer(c, menu, px) {
  const t = tonos();
  const alergenos = alergenosConfirmados(menu);
  const filas = [];
  let seccion = '';
  for (const b of bloques(menu)) {
    if (b.seccion !== seccion) filas.push({ t: b.seccion.toUpperCase(), fuente: texto(px * .75, 600), color: t.turquesaTexto, alto: px * 1.65 });
    seccion = b.seccion;
    if (b.grupo) filas.push({ t: b.grupo, fuente: `italic ${texto(px * .85, 600)}`, color: t.azul, alto: px * 1.3 });
    for (const plato of b.platos) {
      c.font = texto(px);
      partir(c, plato, W - 120).forEach(linea => filas.push({ t: linea, fuente: texto(px), color: '#17324a', alto: px * 1.22 }));
      const iconos = separar(alergenos[plato]);
      if (iconos.length) filas.push({ iconos, alto: px * .95 });
    }
  }
  return { filas, alto: filas.reduce((s, f) => s + f.alto, 0) };
}

function centrar(c, t, y, fuente, color, ancho = W - 120) {
  c.font = fuente;
  c.fillStyle = color;
  c.fillText(t, W / 2, y, ancho);
}

export async function dibujar(lienzo, menu, ajustes) {
  await cargarFuentes();
  const logo = await cargar(rutaLogo());
  const t = tonos();
  lienzo.width = W;
  lienzo.height = H;
  const c = lienzo.getContext('2d');
  c.textAlign = 'center';

  // Cabecera compacta con el logotipo, para dejar el máximo sitio a los platos
  const cielo = c.createLinearGradient(0, 0, 0, 250);
  cielo.addColorStop(0, t.noche);
  cielo.addColorStop(1, t.azul);
  c.fillStyle = cielo;
  c.fillRect(0, 0, W, 260);
  const escala = Math.min(190 / logo.height, (W - 120) / logo.width);
  const anchoLogo = logo.width * escala, altoLogo = logo.height * escala;
  c.drawImage(logo, (W - anchoLogo) / 2, 24 + (190 - altoLogo) / 2, anchoLogo, altoLogo);

  // Fondo arena con una ola de separación
  c.fillStyle = '#fbf7ef';
  c.beginPath();
  c.moveTo(0, 240);
  for (let x = 0; x < W; x += 180) c.quadraticCurveTo(x + 45, 222, x + 90, 240), c.quadraticCurveTo(x + 135, 258, x + 180, 240);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();

  centrar(c, menu.nombre, 305, titular(50), t.azul);
  centrar(c, fechaCorta(menu.fecha).toUpperCase(), 345, texto(24, 600), t.oroTexto);

  // Platos: la letra más grande con la que caben todos
  const guia = leyenda(menu, { columnas: 4, lado: 24, alto: 32, px: 19 });
  const y0 = 358, disponible = 800 - (guia.alto ? guia.alto + 14 : 0);
  let px = 38, bloque = componer(c, menu, px);
  while (bloque.alto > disponible && px > 14) bloque = componer(c, menu, --px);
  let y = y0 + (disponible - bloque.alto) / 2;
  for (const f of bloque.filas) {
    y += f.alto;
    if (f.iconos) filaIconos(c, f.iconos, W / 2, y - f.alto + 2, f.alto * .85);
    else centrar(c, f.t, y - f.alto * .22, f.fuente, f.color);
  }
  if (guia.alto) guia.pintar(c, W, 60, 1170 - guia.alto - 14);

  // Precio, condiciones y contacto
  c.fillStyle = t.azul;
  c.fillRect(0, 1170, W, H - 1170);
  c.fillStyle = t.oro;
  c.fillRect(0, 1170, W, 5);
  centrar(c, euros(menu.precio), 1237, titular(62, 400), t.oro);
  if (menu.condiciones) centrar(c, menu.condiciones, 1278, texto(27), '#ffffff');
  centrar(c, `${ajustes.direccion} · WhatsApp ${telefono(ajustes.whatsapp)}`, 1323, texto(24), '#c8d9e8');
}
