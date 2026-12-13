/** Pantalla común para listas con foto: carta, novedades y galería. */
import { api } from '../api/api.js';
import { h, foto } from '../shared/dom.js';
import { formulario, casilla } from './formulario.js';
import { selectorFoto } from './fotos.js';

/** Elemento abierto en cada lista ('' = nuevo) y último aviso pendiente de mostrar. */
const abierto = new Map();
let aviso = '';

/** Al volver al panel se descartan las fichas que quedaron abiertas. */
export const cerrarFichas = () => abierto.clear();

export function vistaColeccion(c, datos, token, alFallar, repintar) {
  const lista = datos[c.lista];
  const ir = (id, mensaje = '') => { if (id === null) abierto.delete(c.tipo); else abierto.set(c.tipo, id); aviso = mensaje; repintar(); };
  const mensaje = h('p', { class: 'mensaje bien', role: 'status' }, aviso);
  aviso = '';

  if (abierto.has(c.tipo)) {
    const id = abierto.get(c.tipo);
    const actual = lista.find(x => x.id === id) || {};
    const selector = selectorFoto(actual.foto, c.fotoObligatoria);
    const extra = c.extra?.(actual, token, alFallar);
    const ficha = formulario({
        boton: 'Guardar',
        alFallar,
        enviar: async f => {
          const campos = Object.fromEntries(new FormData(f));
          datos[c.lista] = await api.guardarElemento(token, c.tipo, {
            ...campos, id, visible: f.elements.visible.checked ? 'si' : 'no', ...extra?.valor(), ...(await selector.valor())
          });
          ir(null, 'Guardado. Ya está actualizado en la app.');
        }
      },
      c.campos(actual), extra?.nodo, !c.noFoto && selector.nodo,
      casilla('Visible para los clientes', { name: 'visible', checked: actual.visible !== 'no' }));
    extra?.vigilar(ficha);
    return [h('h2', {}, id ? `Editar ${c.singular}` : c.nuevo), ficha,
      h('button', { type: 'button', class: 'boton linea', onclick: () => ir(null) }, 'Volver sin guardar')];
  }

  const borrar = async (elemento, boton) => {
    if (!confirm(`¿Borrar «${c.nombre(elemento)}»? No se puede deshacer.`)) return;
    boton.disabled = true;
    try {
      datos[c.lista] = await api.borrarElemento(token, c.tipo, elemento.id);
      ir(null, 'Borrado.');
    } catch (e) {
      boton.disabled = false;
      mensaje.className = 'mensaje mal';
      mensaje.textContent = e.message;
      alFallar(e);
    }
  };

  const fila = (x, orden) => h('article', { class: 'tarjeta elemento' },
    foto(x.foto, '', 'miniatura'),
    h('div', {}, h('h3', {}, c.nombre(x)), h('p', {}, c.detalle(x)), x.visible !== 'si' && h('p', { class: 'oculto' }, 'Oculto')),
    h('div', { class: 'acciones' },
      orden,
      h('button', { type: 'button', class: 'boton linea', onclick: () => ir(x.id) }, 'Editar'),
      c.acciones?.(x, ir, mensaje),
      h('button', { type: 'button', class: 'quitar', onclick: e => borrar(x, e.target) }, 'Borrar')));

  const anadir = h('button', { type: 'button', class: 'boton oro', onclick: () => { c.alAnadir?.(); ir(''); } }, c.anadir);
  const cuerpo = [
    lista.length === 0 && h('p', { class: 'tarjeta centrada' }, 'Todavía no hay nada.'),
    c.listado ? c.listado(lista, fila, () => ir(''), ir, mensaje) : lista.map(x => fila(x))];
  // Las pantallas con bloques ordenables (la carta) montan ellas mismas lo que va encima de la lista.
  if (c.bloques) return [h('h2', {}, c.titulo), h('p', { class: 'nota' }, c.ayuda), mensaje, c.encima?.(() => ir('')), c.bloques(anadir, lista, ir), cuerpo];
  return [h('h2', {}, c.titulo), h('p', { class: 'nota' }, c.ayuda), c.encima?.(() => ir('')), anadir, mensaje, c.cabecera?.(lista, ir), cuerpo];
}
