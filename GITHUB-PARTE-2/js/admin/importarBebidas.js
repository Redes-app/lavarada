/** Importar bebidas, cafetería o bocadillos desde un Excel: se revisa lo leído y, al confirmar, se crean o actualizan. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { leerExcel } from '../shared/excel.js';
import { bebidasDeFilas } from '../shared/importarBebidas.js';

/** `alImportar(lista, mensaje)` recibe la lista completa de bebidas ya actualizada. */
export function panelImportarBebidas(token, alFallar, seccion, nombreHoja, alImportar) {
  const estado = h('p', { class: 'mensaje', role: 'status' });
  const resultado = h('div', {});
  const avisar = (texto, clase = '') => { estado.textContent = texto; estado.className = 'mensaje ' + clase; };

  const elegir = h('input', {
    type: 'file', accept: '.xlsx', 'aria-label': 'Archivo Excel de bebidas',
    onchange: async () => {
      resultado.replaceChildren();
      const archivo = elegir.files[0];
      if (!archivo) return;
      avisar('Leyendo el Excel…');
      let leido;
      try { leido = bebidasDeFilas(await leerExcel(archivo, nombreHoja)); } catch (e) { avisar(e.message, 'mal'); return; }
      const { bebidas, errores } = leido;
      if (errores.length) {
        avisar('Corrige el Excel y vuelve a elegirlo:', 'mal');
        resultado.replaceChildren(h('ul', { class: 'errores-excel' }, errores.slice(0, 15).map(x => h('li', {}, x))),
          errores.length > 15 && h('p', { class: 'nota' }, `… y ${errores.length - 15} fallos más.`));
        return;
      }
      if (!bebidas.length) { avisar('El Excel no tiene productos.', 'mal'); return; }
      avisar(`He leído ${bebidas.length} productos. Si es correcto, pulsa «Importar».`, 'bien');
      const boton = h('button', {
        type: 'button', class: 'boton oro',
        onclick: async () => {
          boton.disabled = true;
          avisar('Importando…');
          try {
            const lista = await api.importarBebidas(token, bebidas, seccion);
            elegir.value = '';
            resultado.replaceChildren();
            alImportar(lista, `Importados ${bebidas.length} productos. Las traducciones se hacen solas.`);
          } catch (e) { boton.disabled = false; avisar(e.message, 'mal'); alFallar(e); }
        }
      }, `Importar ${bebidas.length} productos`);
      resultado.replaceChildren(h('p', {}, `${new Set(bebidas.map(b => b.categoria)).size} categorías.`), boton);
    }
  });

  return h('details', { class: 'tarjeta' },
    h('summary', {}, 'Importar desde Excel'),
    h('p', { class: 'nota' }, 'Usa la plantilla o el Excel que has descargado aquí (si trae varias hojas, se lee la que se llama «'+nombreHoja+'»): una fila por producto, con Categoría, Nombre, Descripción y Precio (los vinos también: Precio copa, Tipo y D.O.), más Agotado y Visible (pon «no» para dejarlo oculto). Lo que ya exista con la misma categoría y nombre se actualiza; lo nuevo se añade al final.'),
    h('label', { class: 'campo' }, 'Archivo Excel (.xlsx)', elegir), estado, resultado);
}
