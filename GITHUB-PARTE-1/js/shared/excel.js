/**
 * Lector mínimo de archivos Excel (.xlsx): devuelve la primera hoja como filas de texto.
 * Un .xlsx es un zip con XML; el navegador sabe descomprimirlo, así que no hace falta ninguna librería.
 */
const decodificar = new TextDecoder();

async function descomprimir(bytes) {
  const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

/** Entradas del zip: nombre → {metodo, tamano, inicio}. Lee el índice que hay al final del archivo. */
function indice(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let fin = bytes.length - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error('Este archivo no es un Excel (.xlsx).');
  const total = v.getUint16(fin + 10, true);
  let p = v.getUint32(fin + 16, true);
  const entradas = new Map();
  for (let i = 0; i < total && v.getUint32(p, true) === 0x02014b50; i++) {
    const largoNombre = v.getUint16(p + 28, true);
    const extra = v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    const nombre = decodificar.decode(bytes.subarray(p + 46, p + 46 + largoNombre));
    entradas.set(nombre, { metodo: v.getUint16(p + 10, true), tamano: v.getUint32(p + 20, true), cabecera: v.getUint32(p + 42, true) });
    p += 46 + largoNombre + extra;
  }
  return entradas;
}

async function leerEntrada(bytes, entradas, nombre) {
  const e = entradas.get(nombre);
  if (!e) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const inicio = e.cabecera + 30 + v.getUint16(e.cabecera + 26, true) + v.getUint16(e.cabecera + 28, true);
  const datos = bytes.subarray(inicio, inicio + e.tamano);
  const crudo = e.metodo === 0 ? datos : await descomprimir(datos);
  return new DOMParser().parseFromString(decodificar.decode(crudo), 'application/xml');
}

/** «C5» → columna 2 (empezando en 0). */
const columna = ref => [...ref.replace(/\d+/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const textoDe = nodo => [...nodo.getElementsByTagName('t')].map(t => t.textContent).join('');

/** `nombreHoja`: si el libro trae varias hojas, usa la que se llame así; si no, la primera. */
export async function leerExcel(archivo, nombreHoja) {
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const entradas = indice(bytes);
  const libro = await leerEntrada(bytes, entradas, 'xl/workbook.xml');
  if (!libro) throw new Error('Este archivo no es un Excel (.xlsx).');
  const relaciones = await leerEntrada(bytes, entradas, 'xl/_rels/workbook.xml.rels');
  const hojas = [...libro.getElementsByTagName('sheet')];
  const quitar = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const hoja = (nombreHoja && hojas.find(x => quitar(x.getAttribute('name')) === quitar(nombreHoja))) || hojas[0];
  const destino = [...relaciones.getElementsByTagName('Relationship')]
    .find(r => r.getAttribute('Id') === hoja?.getAttribute('r:id'))?.getAttribute('Target');
  const ruta = destino ? 'xl/' + destino.replace(/^\/?(xl\/)?/, '') : 'xl/worksheets/sheet1.xml';
  const doc = await leerEntrada(bytes, entradas, ruta);
  if (!doc) throw new Error('No se ha podido leer la primera hoja.');
  const compartidos = await leerEntrada(bytes, entradas, 'xl/sharedStrings.xml');
  const textos = compartidos ? [...compartidos.getElementsByTagName('si')].map(textoDe) : [];

  return [...doc.getElementsByTagName('row')].map(fila => {
    const celdas = [];
    for (const c of fila.getElementsByTagName('c')) {
      const tipo = c.getAttribute('t');
      const valor = c.getElementsByTagName('v')[0]?.textContent ?? '';
      celdas[columna(c.getAttribute('r'))] = tipo === 's' ? textos[Number(valor)] ?? ''
        : tipo === 'inlineStr' ? textoDe(c) : valor;
    }
    return Array.from(celdas, x => String(x ?? '').trim());
  });
}
