/** «Comprobar que todo funciona»: una lista con lo que está bien y lo que hay que revisar, con la solución en palabras sencillas. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

const ETIQUETA = { ok: 'Bien', aviso: 'Revisar', mal: 'Falla' };

export function vistaComprobar(datos, token, alFallar) {
  const zona = h('div', {}, h('p', { class: 'nota', role: 'status' }, 'Comprobando…'));
  const lanzar = async () => {
    zona.replaceChildren(h('p', { class: 'nota', role: 'status' }, 'Comprobando…'));
    try {
      const r = await api.comprobarTodo(token);
      zona.replaceChildren(...[
        h('p', { class: 'resumen-comprobar ' + r.resumen, role: 'status' },
          r.resumen === 'ok' ? 'Todo funciona bien.' : r.resumen === 'aviso' ? 'Funciona, pero hay cosas que conviene revisar.' : 'Hay algo que falla. Mira abajo qué hacer.'),
        r.resultado.map(x => h('article', { class: 'elemento comprobacion ' + x.estado },
          h('div', {}, h('strong', {}, `${ETIQUETA[x.estado]} · ${x.titulo}`), x.detalle && h('p', { class: 'nota' }, x.detalle), x.arreglo && h('p', {}, `Qué hacer: ${x.arreglo}`)))),
        h('button', { type: 'button', class: 'boton linea', onclick: lanzar }, 'Volver a comprobar')].flat());
    } catch (e) {
      alFallar?.(e);
      zona.replaceChildren(h('p', { class: 'mensaje mal' }, e.codigo === 'ACCION'
        ? 'El servidor está sin actualizar: en Apps Script pega el archivo nuevo y publica una «Nueva versión».' : e.message),
      h('button', { type: 'button', class: 'boton linea', onclick: lanzar }, 'Volver a comprobar'));
    }
  };
  lanzar();
  return [h('h2', {}, 'Comprobar que todo funciona'),
    h('p', { class: 'nota' }, 'Revisa la hoja de datos, el correo, los avisos, las copias y lo que está pendiente. No cambia nada.'), h('div', { class: 'tarjeta' }, zona)];
}
