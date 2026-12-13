/** Convierte las filas de la hoja de bebidas en bebidas listas para importar, avisando de lo que falle. */
const quitarTildes = x => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const COLUMNAS = {
  categoria: ['categoria', 'seccion'], nombre: ['bebida', 'vino', 'nombre', 'producto', 'bocadillo'], descripcion: ['descripcion'],
  precio: ['precio', 'precio botella', 'botella'], copa: ['precio copa', 'copa'], tipo: ['tipo'],
  origen: ['d.o.', 'do', 'origen', 'denominacion de origen'], agotado: ['agotado'], visible: ['visible']
};
const TIPOS = ['Tinto', 'Blanco', 'Rosado', 'Espumoso', 'Dulce'];
const afirmativo = x => ['si', 's', 'x', '1', 'yes'].includes(quitarTildes(x));
const negativo = x => ['no', 'n', '0'].includes(quitarTildes(x));

/** Precio como «10,5», «10.5» o «10,50 €» → «10.50». Devuelve '' si no es un precio. */
function precio(texto) {
  const numero = Number(String(texto).replace(/[€\s]/g, '').replace(',', '.'));
  return Number.isFinite(numero) && numero > 0 && numero < 1000 ? numero.toFixed(2) : '';
}

/** → { bebidas, errores }. La primera fila trae los títulos de las columnas. */
export function bebidasDeFilas(filas) {
  const cabecera = (filas[0] || []).map(quitarTildes);
  const sitio = Object.fromEntries(Object.entries(COLUMNAS).map(([clave, nombres]) =>
    [clave, cabecera.findIndex(c => nombres.includes(c))]));
  const falta = ['categoria', 'nombre'].filter(c => sitio[c] === -1);
  if (falta.length || (sitio.precio === -1 && sitio.copa === -1)) {
    return { bebidas: [], errores: ['La primera fila debe tener los títulos «Categoría», «Bebida» y «Precio» (usa la plantilla).'] };
  }
  const dato = (fila, clave) => (sitio[clave] === -1 ? '' : String(fila[sitio[clave]] || '').trim());
  const bebidas = [];
  const errores = [];
  filas.slice(1).forEach((fila, i) => {
    if (!fila.some(Boolean)) return;
    const n = i + 2;
    const categoria = dato(fila, 'categoria');
    const nombre = dato(fila, 'nombre');
    const botella = dato(fila, 'precio');
    const copa = dato(fila, 'copa');
    const tipoLeido = dato(fila, 'tipo');
    const tipo = TIPOS.find(x => quitarTildes(x) === quitarTildes(tipoLeido)) || '';
    if (!categoria) errores.push(`Fila ${n}: falta la categoría.`);
    else if (!nombre) errores.push(`Fila ${n}: falta el nombre.`);
    else if (!botella && !copa) errores.push(`Fila ${n} («${nombre}»): falta el precio.`);
    else if ((botella && !precio(botella)) || (copa && !precio(copa))) errores.push(`Fila ${n} («${nombre}»): el precio no es válido.`);
    else if (tipoLeido && !tipo) errores.push(`Fila ${n} («${nombre}»): el tipo debe ser ${TIPOS.join(', ')} o quedar vacío.`);
    else {
      bebidas.push({
        categoria, nombre, descripcion: dato(fila, 'descripcion'), precio: precio(botella), precioCopa: precio(copa), tipo,
        origen: dato(fila, 'origen'), agotado: afirmativo(dato(fila, 'agotado')) ? 'si' : 'no',
        visible: negativo(dato(fila, 'visible')) ? 'no' : 'si'
      });
    }
  });
  return { bebidas, errores };
}
