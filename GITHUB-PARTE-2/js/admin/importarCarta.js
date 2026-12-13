/** Importar la carta entera desde un Excel: se revisa lo leído y, al confirmar, se crean los platos. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { leerExcel } from '../shared/excel.js';
import { platosDeFilas } from '../shared/importarCarta.js';
import { dividir } from '../shared/carta.js';

/** `alImportar(platos)` recibe la lista completa de la carta ya actualizada. */
export function panelImportar(token, alFallar, alImportar) {
  const estado = h('p', { class: 'mensaje', role: 'status' });
  const resultado = h('div', {});
  const avisar = (texto, clase = '') => { estado.textContent = texto; estado.className = 'mensaje ' + clase; };

  const resumen = platos => {
    const cuenta = new Map();
    platos.forEach(p => { const { seccion } = dividir(p.categoria); cuenta.set(seccion, (cuenta.get(seccion) || 0) + 1); });
    return h('ul', {}, [...cuenta].map(([seccion, n]) => h('li', {}, `${seccion}: ${n}`)));
  };

  const elegir = h('input', {
    type: 'file', accept: '.xlsx', 'aria-label': 'Archivo Excel de la carta',
    onchange: async () => {
      resultado.replaceChildren();
      const archivo = elegir.files[0];
      if (!archivo) return;
      avisar('Leyendo el Excel…');
      let leido;
      try { leido = platosDeFilas(await leerExcel(archivo, 'La carta')); } catch (e) { avisar(e.message, 'mal'); return; }
      const { platos, errores } = leido;
      if (errores.length) {
        avisar('Corrige el Excel y vuelve a elegirlo:', 'mal');
        resultado.replaceChildren(h('ul', { class: 'errores-excel' }, errores.slice(0, 15).map(x => h('li', {}, x))),
          errores.length > 15 && h('p', { class: 'nota' }, `… y ${errores.length - 15} fallos más.`));
        return;
      }
      avisar(`He leído ${platos.length} platos. Si es correcto, pulsa «Importar».`, 'bien');
      const boton = h('button', {
        type: 'button', class: 'boton oro',
        onclick: async () => {
          boton.disabled = true;
          avisar('Importando…');
          try {
            const lista = await api.importarCarta(token, platos);
            elegir.value = '';
            resultado.replaceChildren();
            alImportar(lista, `Importados ${platos.length} platos. Ahora pulsa «Traducir» en «Traducir toda la carta» para cada idioma, revisa y aprueba.`);
          } catch (e) { boton.disabled = false; avisar(e.message, 'mal'); alFallar(e); }
        }
      }, `Importar ${platos.length} platos`);
      resultado.replaceChildren(resumen(platos), boton);
    }
  });

  return h('details', { class: 'tarjeta' },
    h('summary', {}, 'Importar carta desde Excel'),
    h('p', { class: 'nota' }, 'Usa la plantilla: una fila por plato, con Sección, Subgrupo, Plato, Descripción, Precio y, si quieres, Alérgenos (separados por comas, por ejemplo: Gluten, Leche). Los platos que ya existan con el mismo nombre se actualizan; los nuevos se añaden al final. Los alérgenos se sugieren solos y quedan «sin comprobar».'),
    h('label', { class: 'campo' }, 'Archivo Excel (.xlsx)', elegir), estado, resultado);
}
