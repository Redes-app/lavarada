/** Convierte las filas de la hoja de la carta en platos listos para importar, avisando de lo que falle. */
import { unir } from './carta.js';
import { sugerir, ALERGENOS } from './alergenos.js';

const quitarTildes = x => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const COLUMNAS = {
  seccion: ['seccion'], grupo: ['subgrupo', 'grupo'], nombre: ['plato', 'nombre'], descripcion: ['descripcion'],
  precio: ['precio'], recomendado: ['recomendado', 'recomendacion del chef'], agotado: ['agotado'], alergenos: ['alergenos', 'alergeno']
};
const afirmativo = x => ['si', 's', 'x', '1', 'yes'].includes(quitarTildes(x));

/** Alérgenos escritos en la hoja («Gluten, Leche»): se reconocen sin tildes ni mayúsculas; el resto se conserva tal cual. */
function leerAlergenos(texto) {
  return String(texto).split(/[,;/|]/).map(x => x.trim()).filter(Boolean)
    .map(x => ALERGENOS.find(a => quitarTildes(a) === quitarTildes(x)) || x);
}

/** Precio como «10,5», «10.5» o «10,50 €» → «10.50». Devuelve '' si no es un precio. */
function precio(texto) {
  const numero = Number(String(texto).replace(/[€\s]/g, '').replace(',', '.'));
  return Number.isFinite(numero) && numero > 0 && numero < 1000 ? numero.toFixed(2) : '';
}

/** → { platos, errores }. La primera fila trae los títulos de las columnas. */
export function platosDeFilas(filas) {
  const cabecera = (filas[0] || []).map(quitarTildes);
  const sitio = Object.fromEntries(Object.entries(COLUMNAS).map(([clave, nombres]) =>
    [clave, cabecera.findIndex(c => nombres.includes(c))]));
  const falta = ['seccion', 'nombre', 'precio'].filter(c => sitio[c] === -1);
  if (falta.length) {
    return { platos: [], errores: ['La primera fila debe tener los títulos «Sección», «Plato» y «Precio» (usa la plantilla).'] };
  }
  const dato = (fila, clave) => (sitio[clave] === -1 ? '' : fila[sitio[clave]] || '');
  const platos = [];
  const errores = [];
  filas.slice(1).forEach((fila, i) => {
    if (!fila.some(Boolean)) return;
    const n = i + 2;
    const seccion = dato(fila, 'seccion');
    const nombre = dato(fila, 'nombre');
    const euros = precio(dato(fila, 'precio'));
    if (!seccion) errores.push(`Fila ${n}: falta la sección.`);
    else if (!nombre) errores.push(`Fila ${n}: falta el nombre del plato.`);
    else if (!euros) errores.push(`Fila ${n} («${nombre}»): el precio no es válido.`);
    else {
      const categoria = unir(seccion, dato(fila, 'grupo'));
      const descripcion = dato(fila, 'descripcion');
      const escritos = leerAlergenos(dato(fila, 'alergenos'));
      platos.push({
        categoria, nombre, descripcion, precio: euros, visible: 'si',
        alergenos: escritos.length ? escritos.join(',') : sugerir(`${nombre} ${descripcion}`).join(','), alergenosRevisados: escritos.length ? 'si' : 'no',
        agotado: afirmativo(dato(fila, 'agotado')) ? 'si' : 'no',
        recomendado: afirmativo(dato(fila, 'recomendado')) ? 'si' : 'no'
      });
    }
  });
  return { platos, errores };
}
