/** Usa el menú de compartir del móvil; si no existe, copia la dirección. */
import { t } from '../shared/idiomas.js';
import { h } from '../shared/dom.js';
import { contar } from '../shared/estadisticas.js';
import { marca } from '../shared/marca.js';

export function bloqueCompartir(etiqueta, texto, ruta = '') {
  const direccion = `${location.origin}/${ruta}`;
  const aviso = h('p', { class: 'nota', role: 'status' });
  const compartir = async () => {
    contar('compartir', ruta || 'inicio');
    try {
      if (navigator.share) await navigator.share({ title: marca.nombre, text: texto, url: direccion });
      else { await navigator.clipboard.writeText(direccion); aviso.textContent = t('Dirección copiada.'); }
    } catch (e) {
      if (e.name !== 'AbortError') aviso.textContent = t('Copia esta dirección: {0}', direccion);
    }
  };
  return [h('button', { type: 'button', class: 'boton linea', onclick: compartir }, etiqueta), aviso];
}
