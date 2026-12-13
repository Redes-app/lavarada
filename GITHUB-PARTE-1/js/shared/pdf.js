/** Crea un PDF de una página a partir de una imagen JPEG, sin librerías externas. Tamaños en puntos (1 pt = 1/72 pulgada). */
export const A4 = { ancho: 595.28, alto: 841.89 };
export const A7 = { ancho: 209.76, alto: 297.64 };

export const pdfA4 = (jpeg, anchoPx, altoPx) => pdfPagina(jpeg, anchoPx, altoPx, A4);

export function pdfPagina(jpeg, anchoPx, altoPx, pagina) {
  const texto = new TextEncoder();
  const partes = [];
  const posiciones = [];
  let longitud = 0;
  const poner = x => {
    const bytes = typeof x === 'string' ? texto.encode(x) : x;
    partes.push(bytes);
    longitud += bytes.length;
  };
  const objeto = (cuerpo, datos) => {
    posiciones.push(longitud);
    poner(`${posiciones.length} 0 obj\n${cuerpo}\n`);
    if (datos) { poner('stream\n'); poner(datos); poner('\nendstream\n'); }
    poner('endobj\n');
  };
  const dibujo = `q ${pagina.ancho} 0 0 ${pagina.alto} 0 0 cm /I Do Q`;

  poner('%PDF-1.4\n');
  objeto('<< /Type /Catalog /Pages 2 0 R >>');
  objeto('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objeto(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pagina.ancho} ${pagina.alto}] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>`);
  objeto(`<< /Type /XObject /Subtype /Image /Width ${anchoPx} /Height ${altoPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  objeto(`<< /Length ${dibujo.length} >>`, dibujo);
  const tabla = longitud;
  poner(`xref\n0 ${posiciones.length + 1}\n0000000000 65535 f \n`);
  posiciones.forEach(p => poner(`${String(p).padStart(10, '0')} 00000 n \n`));
  poner(`trailer\n<< /Size ${posiciones.length + 1} /Root 1 0 R >>\nstartxref\n${tabla}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' });
}
