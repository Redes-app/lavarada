/**
 * Alérgenos de un plato, a la vista: el asistente pone los que reconoce
 * y una persona los quita o añade.
 */
import { h } from '../shared/dom.js';
import { ALERGENOS, sugerir, separar } from '../shared/alergenos.js';
import { iconoAlergeno } from '../shared/iconosAlergenos.js';

const OTRO = 'otro';

export function selectorAlergenos(guardados, alCambiar = () => {}) {
  let elegidos = separar(guardados);
  /** Lo que decide una persona se respeta aunque el asistente vuelva a proponer. */
  const puestos = new Set(elegidos);
  const quitados = new Set();

  const fichas = h('div', { class: 'fichas' });
  const menu = h('select', { 'aria-label': 'Añadir alérgeno', onchange: () => elegir(menu.value) });
  const otro = h('input', { type: 'text', maxlength: '40', 'aria-label': 'Otro alérgeno', placeholder: 'Escribe cuál' });
  const manual = h('div', { class: 'otro', hidden: true }, otro,
    h('button', { type: 'button', onclick: () => anadir(otro.value) }, 'Añadir'));
  otro.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); anadir(otro.value); } });
  // Escribir aquí no cambia el menú hasta que se pulsa «Añadir».
  [menu, otro].forEach(x => x.addEventListener('input', e => e.stopPropagation()));

  function pintar() {
    fichas.replaceChildren(...(elegidos.length
      ? elegidos.map(nombre => h('button', {
        type: 'button', class: 'ficha', 'aria-label': `Quitar ${nombre}`, onclick: () => quitar(nombre)
      }, iconoAlergeno(nombre, true), nombre, h('span', { class: 'cerrar', 'aria-hidden': 'true' }, '×')))
      : [h('span', { class: 'ninguno' }, 'Sin alérgenos marcados')]));
    menu.replaceChildren(h('option', { value: '' }, '+ Añadir alérgeno'),
      ...ALERGENOS.filter(x => !elegidos.includes(x)).map(x => h('option', { value: x }, x)),
      h('option', { value: OTRO }, 'Otro…'));
    menu.value = '';
  }

  function elegir(valor) {
    if (valor !== OTRO) { anadir(valor); return; }
    manual.hidden = false;
    menu.value = '';
    otro.focus();
  }

  function anadir(texto) {
    const nombre = texto.replaceAll(',', ' ').trim();
    if (!nombre) return;
    puestos.add(nombre);
    quitados.delete(nombre);
    if (!elegidos.includes(nombre)) elegidos.push(nombre);
    otro.value = '';
    manual.hidden = true;
    pintar();
    alCambiar();
  }

  function quitar(nombre) {
    puestos.delete(nombre);
    quitados.add(nombre);
    elegidos = elegidos.filter(x => x !== nombre);
    pintar();
    alCambiar();
  }

  pintar();
  return {
    nodo: h('div', { class: 'alergenos' }, fichas, menu, manual),
    proponer(texto) {
      elegidos = [...new Set([...sugerir(texto).filter(x => !quitados.has(x)), ...puestos])];
      pintar();
    },
    valor: () => elegidos.join(',')
  };
}

export const AVISO_ALERGENOS = 'Revisa los alérgenos con la receta y las etiquetas: el asistente puede olvidar ingredientes. Al guardar los confirmas y los verán los clientes.';

/** Una fila por plato con sus alérgenos; recuerda lo decidido mientras se edita el menú. */
export function alergenosPorPlato(anteriores = {}, alCambiar = () => {}) {
  const selectores = new Map();
  function de(plato) {
    if (!selectores.has(plato)) {
      const selector = selectorAlergenos(anteriores[plato], alCambiar);
      if (!Object.hasOwn(anteriores, plato)) selector.proponer(plato);
      selectores.set(plato, { selector, nodo: h('div', { class: 'plato-alergenos' }, h('strong', {}, plato), selector.nodo) });
    }
    return selectores.get(plato);
  }
  return {
    filas: nombres => [...new Set(nombres)].map(p => de(p).nodo),
    /** Guardar confirma los alérgenos que están a la vista. */
    valor: nombres => ({
      alergenos: Object.fromEntries(nombres.map(p => [p, de(p).selector.valor()])),
      alergenosRevisados: 'si'
    })
  };
}
