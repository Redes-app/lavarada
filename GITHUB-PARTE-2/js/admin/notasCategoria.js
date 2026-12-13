/** Suplementos y notas propios de una categoría (carta o bebidas): una línea cada uno. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

const leer = datos => { try { return JSON.parse(datos.ajustes?.categoriaNotas || '{}'); } catch { return {}; } };

/** `clave` es «carta|Sección» o «idSección|Categoría»; `datos.ajustes.categoriaNotas` se mantiene al día. */
export function notasCategoria(datos, token, clave, nombre, alFallar) {
  const actual = leer(datos)[clave] || '';
  const texto = h('textarea', { rows: 4, maxlength: '600', 'aria-label': `Suplementos y notas de ${nombre}`, placeholder: 'Una por línea. Por ejemplo: Hielo +0,50 €' }, actual);
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const guardar = h('button', {
    type: 'button', class: 'boton oro',
    onclick: async () => {
      guardar.disabled = true;
      try {
        datos.ajustes = { ...datos.ajustes, ...(await api.notasCategoria(token, clave, texto.value)) };
        aviso.className = 'mensaje bien'; aviso.textContent = texto.value.trim() ? 'Guardado: los clientes lo ven al abrir la categoría.' : 'Notas quitadas.';
      } catch (e) { aviso.className = 'mensaje mal'; aviso.textContent = e.message; alFallar?.(e); }
      guardar.disabled = false;
    }
  }, 'Guardar suplementos y notas');
  return h('details', { class: 'foto-categoria' }, h('summary', {}, actual ? 'Suplementos y notas (hay)' : 'Suplementos y notas de esta categoría'),
    h('p', { class: 'nota' }, `Solo salen dentro de «${nombre}», debajo de sus productos.`), texto, guardar, aviso);
}
