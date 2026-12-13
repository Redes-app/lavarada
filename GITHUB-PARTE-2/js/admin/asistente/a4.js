/** Menú para imprimir en A4, con los iconos de alérgenos y su leyenda. */
import { euros, telefono } from '../../shared/formato.js';
import { bloques, todosLosPlatos } from '../../shared/menu.js';
import { delMenu, separar } from '../../shared/alergenos.js';
import { pintarIcono } from '../../shared/iconosAlergenos.js';
import { pdfA4 } from '../../shared/pdf.js';
import { logo as rutaLogo, tonos } from '../../shared/marca.js';
import { fechaCorta } from './textos.js';

import { titular, letra, cargar, cargarFuentes, partir, alergenosConfirmados, avisoImpreso } from './lienzo.js';

const W = 1240, H = 1754, MARGEN = 90;

/** Filas del menú para un tamaño de letra; cada plato reserva sitio para sus iconos. */
function componer(c, menu, px) {
  const alergenos = alergenosConfirmados(menu);
  const filas = [];
  let seccion = '';
  for (const b of bloques(menu)) {
    if (b.seccion !== seccion) filas.push({ rotulo: b.seccion.toUpperCase(), alto: px * 1.9 });
    seccion = b.seccion;
    if (b.grupo) filas.push({ subrotulo: b.grupo, alto: px * 1.4 });
    for (const plato of b.platos) {
      c.font = letra(px);
      const lineas = partir(c, plato, W - 2 * MARGEN);
      lineas.forEach(texto => filas.push({ texto, alto: px * 1.2 }));
      const iconos = separar(alergenos[plato]);
      if (iconos.length) filas.push({ iconos, alto: px * 1.05 });
    }
  }
  return { filas, alto: filas.reduce((s, f) => s + f.alto, 0) };
}

export async function menuImprimible(menu, ajustes) {
  await cargarFuentes();
  const logo = await cargar(rutaLogo());
  const t = tonos();
  const lienzo = document.createElement('canvas');
  lienzo.width = W;
  lienzo.height = H;
  const c = lienzo.getContext('2d');
  const centrar = (texto, y, fuente, color) => {
    c.font = fuente;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.fillText(texto, W / 2, y, W - 2 * MARGEN);
  };
  c.fillStyle = '#fff';
  c.fillRect(0, 0, W, H);
  c.fillStyle = t.noche;
  c.fillRect(0, 0, W, 300);
  c.fillStyle = t.oro;
  c.fillRect(0, 300, W, 6);
  const escala = Math.min(230 / logo.height, 700 / logo.width);
  c.drawImage(logo, (W - logo.width * escala) / 2, (300 - logo.height * escala) / 2, logo.width * escala, logo.height * escala);
  centrar(menu.nombre, 390, titular(60), t.azul);
  centrar((menu.fecha ? fechaCorta(menu.fecha) : menu.cuando || '').toUpperCase(), 440, letra(26, 600), t.oroTexto);

  const usados = menu.alergenosRevisados === 'si'
    ? [...new Set(todosLosPlatos(menu).flatMap(p => separar(delMenu(menu)[p])))] : [];
  const columnas = 4, filasLeyenda = Math.ceil(usados.length / columnas);
  const pie = 1695, inicioLeyenda = pie - 60 - filasLeyenda * 40;
  const inicioPrecio = inicioLeyenda - 195;

  const y0 = 460, disponible = inicioPrecio - y0 - 20;
  let px = 48, bloque = componer(c, menu, px);
  while (bloque.alto > disponible && px > 12) bloque = componer(c, menu, --px);
  if (bloque.alto > disponible) throw new Error('Hay demasiados platos para una hoja A4.');
  let y = y0 + Math.max(0, (disponible - bloque.alto) / 2);
  for (const f of bloque.filas) {
    if (f.rotulo) centrar(f.rotulo, y + f.alto * .72, letra(px * .75, 600), t.turquesaTexto);
    else if (f.subrotulo) centrar(f.subrotulo, y + f.alto * .75, `italic ${letra(px * .9, 600)}`, t.azul);
    else if (f.texto) centrar(f.texto, y + f.alto * .78, letra(px), '#17324a');
    else {
      const lado = px * .85, paso = lado + 8;
      f.iconos.forEach((nombre, i) => pintarIcono(c, nombre, W / 2 - (f.iconos.length * paso - 8) / 2 + i * paso, y + 2, lado));
    }
    y += f.alto;
  }

  if (menu.precio) centrar(euros(menu.precio), inicioPrecio + 70, titular(72, 400), t.azul);
  if (menu.condiciones) {
    c.font = letra(26);
    partir(c, menu.condiciones, W - 2 * MARGEN).slice(0, 3)
      .forEach((linea, i) => centrar(linea, inicioPrecio + 108 + i * 30, letra(26), '#17324a'));
  }
  const anchoColumna = (W - 2 * MARGEN) / columnas;
  const izquierda = (W - Math.min(columnas, usados.length) * anchoColumna) / 2;
  usados.forEach((nombre, i) => {
    const x = izquierda + (i % columnas) * anchoColumna, alto = inicioLeyenda + Math.floor(i / columnas) * 40;
    pintarIcono(c, nombre, x, alto, 30);
    c.font = letra(21);
    c.fillStyle = '#17324a';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillText(nombre, x + 40, alto + 22, anchoColumna - 48);
  });
  centrar(menu.alergenosRevisados === 'si' ? 'Si tienes alguna alergia o intolerancia, avisa al personal.' : 'Alérgenos: consulta al personal.',
    pie - 28, letra(22), '#17324a');
  centrar(`${ajustes.direccion} · ${telefono(ajustes.telefono)}`, pie + 18, letra(22), '#52606d');

  const jpeg = await new Promise(bien => lienzo.toBlob(bien, 'image/jpeg', .94));
  return pdfA4(new Uint8Array(await jpeg.arrayBuffer()), W, H);
}

/** Descarga el PDF en el dispositivo. */
export async function descargarA4(menu, ajustes, archivo) {
  const url = URL.createObjectURL(await menuImprimible(menu, ajustes));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = archivo;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
