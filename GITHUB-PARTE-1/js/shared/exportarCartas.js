/** Excel de las cartas: una hoja por sección, con las mismas columnas que acepta la importación. */
import { crearXlsx } from './excelEscribir.js';
import { dividir } from './carta.js';
import { deSeccion } from './bebidas.js';

const numero = x => (x === '' || x == null || Number.isNaN(Number(x)) ? '' : Number(x));
const si = x => (x === 'si' ? 'si' : '');

const COLUMNAS_COMIDA = ['Sección', 'Subgrupo', 'Plato', 'Descripción', 'Precio', 'Recomendado', 'Agotado', 'Alérgenos'];
const COLUMNAS_BARRA = ['Categoría', 'Bebida', 'Descripción', 'Precio', 'Precio copa', 'Tipo', 'D.O.', 'Agotado', 'Visible'];

export function filasComida(platos) {
  const orden = [...platos].sort((a, b) => Number(a.orden) - Number(b.orden));
  return [COLUMNAS_COMIDA, ...orden.map(p => {
    const { seccion, grupo } = dividir(p.categoria);
    return [seccion, grupo, p.nombre, p.descripcion || '', numero(p.precio), si(p.recomendado), si(p.agotado), String(p.alergenos || '').split(',').filter(Boolean).join(', ')];
  })];
}

export function filasBarra(bebidas) {
  const orden = [...bebidas].sort((a, b) => Number(a.orden) - Number(b.orden));
  return [COLUMNAS_BARRA, ...orden.map(b => [b.categoria, b.nombre, b.descripcion || '', numero(b.precio), numero(b.precioCopa),
    b.tipo || '', b.origen || '', si(b.agotado), b.visible === 'si' ? 'si' : 'no'])];
}

/** Las secciones en el orden de la app: la de comida con los platos y el resto con sus productos. */
function hojasDe(datos, secciones) {
  return secciones.map(s => ({
    nombre: s.nombre,
    filas: s.tipo === 'comida' ? filasComida(datos.platos || []) : filasBarra(deSeccion(datos.bebidas, s.id))
  }));
}

export const excelDeSeccion = (datos, seccion) => crearXlsx(hojasDe(datos, [seccion]));
export const excelDeTodo = datos => crearXlsx(hojasDe(datos, datos.secciones || []));

/** Descarga el archivo en el móvil o el ordenador. */
export function descargar(blob, nombre) {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombre.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.xlsx';
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 4000);
}
