/**
 * Escritor mínimo de archivos Excel (.xlsx): varias hojas de texto y números.
 * Un .xlsx es un zip con XML; aquí se monta sin comprimir, así no hace falta ninguna librería.
 */
const codificar = new TextEncoder();

const TABLA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();

const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = TABLA[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

const xml = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const letra = i => { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

/** Nombre de hoja válido en Excel: sin \ / ? * [ ] :, hasta 31 letras y sin repetirse. */
export function nombresDeHoja(nombres) {
  const usados = new Set();
  return nombres.map(n => {
    const base = String(n).replace(/[\\/?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Hoja';
    let nombre = base;
    for (let i = 2; usados.has(nombre.toLowerCase()); i++) nombre = base.slice(0, 31 - String(i).length - 1) + ' ' + i;
    usados.add(nombre.toLowerCase());
    return nombre;
  });
}

const celda = (valor, f, c) => {
  const ref = letra(c) + (f + 1);
  if (valor === '' || valor == null) return '';
  if (typeof valor === 'number') return `<c r="${ref}"><v>${valor}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${f === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${xml(valor)}</t></is></c>`;
};

const hojaXml = filas => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  + `<cols>${(filas[0] || []).map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${i === 0 ? 24 : 20}" customWidth="1"/>`).join('')}</cols>`
  + `<sheetData>${filas.map((fila, f) => `<row r="${f + 1}">${fila.map((v, c) => celda(v, f, c)).join('')}</row>`).join('')}</sheetData></worksheet>`;

/** hojas: [{nombre, filas: [[...]]}] → Blob .xlsx. La primera fila de cada hoja son los títulos (en negrita). */
export function crearXlsx(hojas) {
  const nombres = nombresDeHoja(hojas.map(h => h.nombre));
  const E = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const archivos = [
    ['[Content_Types].xml', E + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
    ['_rels/.rels', E + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', E + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
      + nombres.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', E + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
      + `<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', E + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>'],
    ...hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, hojaXml(h.filas)])
  ].map(([nombre, texto]) => ({ nombre: codificar.encode(nombre), datos: codificar.encode(texto) }));

  const partes = [];
  const centrales = [];
  let posicion = 0;
  for (const a of archivos) {
    const crc = crc32(a.datos);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
    local.setUint32(14, crc, true); local.setUint32(18, a.datos.length, true); local.setUint32(22, a.datos.length, true);
    local.setUint16(26, a.nombre.length, true);
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true); central.setUint16(4, 20, true); central.setUint16(6, 20, true); central.setUint16(8, 0x0800, true);
    central.setUint32(16, crc, true); central.setUint32(20, a.datos.length, true); central.setUint32(24, a.datos.length, true);
    central.setUint16(28, a.nombre.length, true); central.setUint32(42, posicion, true);
    partes.push(local, a.nombre, a.datos);
    centrales.push(central, a.nombre);
    posicion += 30 + a.nombre.length + a.datos.length;
  }
  const tamanoCentral = centrales.reduce((n, x) => n + (x.byteLength ?? x.length), 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamanoCentral, true); fin.setUint32(16, posicion, true);
  return new Blob([...partes, ...centrales, fin], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
