/** Panel de propietaria: foto y frases del inicio, y hashtags de las publicaciones. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { aplicarMarca } from '../shared/marca.js';
import { campo, formulario } from './formulario.js';
import { selectorFoto } from './fotos.js';
import { panelAspecto } from './plantillaMenu.js';

export function vistaPortada(datos, token, alFallar, repintar) {
  const m = datos.marca;
  const selector = selectorFoto(m.portada, false, { etiqueta: 'Foto de portada' });
  return [h('h2', {}, 'Textos y portada'), panelAspecto(datos, token, alFallar), formulario({
    boton: 'Guardar portada',
    alFallar,
    enviar: async f => {
      datos.marca = await api.guardarPortada(token, { ...Object.fromEntries(new FormData(f)), ...(await selector.valor()) });
      aplicarMarca(datos.marca);
      repintar();
    }
  },
  selector.nodo,
  h('p', { class: 'nota' }, 'Sin foto se muestra el dibujo del atardecer (puedes quitarlo arriba, en «Aspecto de la app»). Mejor una foto horizontal.'),
  campo('Frase principal del inicio', { name: 'titulo', value: m.titulo, required: true, maxlength: '90' }),
  campo('Descripción', { name: 'descripcion', type: 'textarea', value: m.descripcion, maxlength: '220' }),
  campo('Hashtags de las publicaciones (máximo 5)', { name: 'etiquetas', value: m.etiquetas, maxlength: '150', autocapitalize: 'none' }))];
}
