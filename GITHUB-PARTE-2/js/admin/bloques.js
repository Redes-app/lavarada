/** Bloques de una pantalla de administración que se pueden subir y bajar con flechas; el orden se guarda. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

/**
 * bloques: [{ id, nombre, nodo }] en el orden de partida (un nodo vacío no se dibuja).
 * El orden elegido se guarda en los ajustes como «orden_<clave>».
 */
export function bloquesOrdenables({ clave, bloques, datos, token, alFallar, repintar }) {
  const guardado = String(datos.ajustes?.['orden_' + clave] || '').split(',').filter(Boolean);
  const ids = bloques.map(b => b.id);
  const orden = [...guardado.filter(i => ids.includes(i)), ...ids.filter(i => !guardado.includes(i))];
  const visibles = orden.map(i => bloques.find(b => b.id === i)).filter(b => b.nodo);
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const mover = async (id, salto) => {
    const vis = visibles.map(b => b.id);
    const a = vis.indexOf(id), b = vis.indexOf(id) + salto;
    [vis[a], vis[b]] = [vis[b], vis[a]];
    const nueva = [...vis, ...orden.filter(i => !vis.includes(i))];
    aviso.className = 'mensaje';
    aviso.textContent = 'Guardando…';
    try {
      const r = await api.guardarBloques(token, clave, nueva.join(','));
      datos.ajustes['orden_' + clave] = r['orden_' + clave];
      repintar();
    } catch (e) {
      aviso.className = 'mensaje mal';
      aviso.textContent = e.codigo === 'ACCION' ? 'Hay que actualizar antes Apps Script.' : e.message;
      alFallar?.(e);
    }
  };
  return [
    visibles.map((b, i) => h('div', { class: 'bloque-orden' },
      h('div', { class: 'cabecera-bloque' }, h('span', {}, b.nombre),
        h('span', { class: 'acciones' },
          h('button', { type: 'button', class: 'boton linea', disabled: i === 0, 'aria-label': `Subir bloque ${i + 1}`, onclick: () => mover(b.id, -1) }, '↑'),
          h('button', { type: 'button', class: 'boton linea', disabled: i === visibles.length - 1, 'aria-label': `Bajar bloque ${i + 1}`, onclick: () => mover(b.id, 1) }, '↓'))),
      b.nodo)),
    aviso
  ];
}
