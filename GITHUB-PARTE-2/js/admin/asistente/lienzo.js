/** Utilidades de dibujo comunes a la imagen para redes y al menú A4. */
import { delMenu, separar } from '../../shared/alergenos.js';
import { pintarIcono } from '../../shared/iconosAlergenos.js';
import { todosLosPlatos } from '../../shared/menu.js';

export const titular = (px, peso = 600) => `${peso} ${px}px Bodoni, Georgia, serif`;
export const letra = (px, peso = 400) => `${peso} ${px}px Lora, Georgia, serif`;

export const cargarFuentes = () => Promise.all([titular(40), titular(40, 400), letra(30), letra(30, 600)].map(f => document.fonts.load(f)));

export const cargar = src => new Promise((bien, mal) => {
  const img = new Image();
  img.onload = () => bien(img);
  img.onerror = () => mal(new Error('No se ha podido cargar el logotipo.'));
  img.src = src;
});

export function partir(c, frase, ancho) {
  const lineas = [''];
  for (const palabra of frase.split(/\s+/)) {
    const prueba = (lineas.at(-1) + ' ' + palabra).trim();
    if (c.measureText(prueba).width <= ancho || !lineas.at(-1)) lineas[lineas.length - 1] = prueba;
    else lineas.push(palabra);
  }
  return lineas;
}

/** Alérgenos confirmados de cada plato; sin confirmar no se publica ninguno. */
export const alergenosConfirmados = menu => menu.alergenosRevisados === 'si' ? delMenu(menu) : {};

export const avisoImpreso = menu => menu.alergenosRevisados === 'si'
  ? 'Si tienes alguna alergia o intolerancia, avisa al personal.' : 'Alérgenos: consulta al personal.';

/** Fila de iconos centrada bajo un plato. */
export function filaIconos(c, nombres, centro, y, lado) {
  const paso = lado + 8;
  nombres.forEach((nombre, i) => pintarIcono(c, nombre, centro - (nombres.length * paso - 8) / 2 + i * paso, y, lado));
}

/** Leyenda de los alérgenos presentes, repartida en columnas. */
export function leyenda(menu, { columnas, lado, alto, px }) {
  const alergenos = alergenosConfirmados(menu);
  const usados = [...new Set(todosLosPlatos(menu).flatMap(p => separar(alergenos[p])))];
  return {
    alto: Math.ceil(usados.length / columnas) * alto,
    pintar(c, ancho, margen, y) {
      const columna = (ancho - 2 * margen) / columnas;
      const izquierda = (ancho - Math.min(columnas, usados.length) * columna) / 2;
      c.save();
      c.font = letra(px);
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      usados.forEach((nombre, i) => {
        const x = izquierda + (i % columnas) * columna, arriba = y + Math.floor(i / columnas) * alto;
        pintarIcono(c, nombre, x, arriba, lado);
        c.fillStyle = '#17324a';
        c.fillText(nombre, x + lado + 8, arriba + lado * .75, columna - lado - 16);
      });
      c.restore();
    }
  };
}
