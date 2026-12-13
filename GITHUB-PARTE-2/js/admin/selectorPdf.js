/** Elegir el menú en PDF: se lee en el navegador y se envía con el resto del formulario. */
import { h } from '../shared/dom.js';

const MAXIMO = 5 * 1024 * 1024;

export function selectorPdf(actual) {
  let nuevo = '', quitar = false;
  const estado = h('p', { class: 'nota', role: 'status' }, actual ? 'Ya hay un PDF subido.' : 'Todavía no hay ningún PDF.');
  const entrada = h('input', {
    type: 'file', accept: 'application/pdf,.pdf',
    onchange: () => {
      const archivo = entrada.files[0];
      nuevo = '';
      if (!archivo) return;
      if (archivo.size > MAXIMO) { estado.className = 'mensaje mal'; estado.textContent = 'El PDF pesa más de 5 MB. Comprímelo o sube uno más pequeño.'; entrada.value = ''; return; }
      const lector = new FileReader();
      lector.onload = () => { nuevo = String(lector.result).split(',')[1] || ''; quitar = false; estado.className = 'mensaje bien'; estado.textContent = `PDF listo: ${archivo.name}. Se guarda al pulsar «Guardar».`; };
      lector.onerror = () => { estado.className = 'mensaje mal'; estado.textContent = 'No se ha podido leer el PDF.'; };
      lector.readAsDataURL(archivo);
    }
  });
  const quitarBoton = actual && h('button', {
    type: 'button', class: 'quitar',
    onclick: () => { quitar = true; nuevo = ''; entrada.value = ''; estado.className = 'nota'; estado.textContent = 'El PDF se quitará al guardar.'; quitarBoton.hidden = true; }
  }, 'Quitar el PDF');
  return {
    nodo: h('div', { class: 'selector-pdf' },
      h('label', { class: 'campo' }, actual ? 'Cambiar el menú en PDF (opcional)' : 'Menú en PDF (opcional, máximo 5 MB)', entrada),
      actual && h('p', {}, h('a', { href: actual, target: '_blank', rel: 'noopener' }, 'Ver el PDF actual')),
      estado, quitarBoton),
    valor: () => ({ pdfNuevo: nuevo, quitarPdf: quitar ? 'si' : 'no', tienePdf: (actual && !quitar) || nuevo ? 'si' : 'no' })
  };
}
