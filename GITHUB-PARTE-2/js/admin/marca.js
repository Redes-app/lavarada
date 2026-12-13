/** Panel de propietaria: nombre, logotipo y colores. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { logo, aplicarMarca, COLORES } from '../shared/marca.js';
import { campo, formulario } from './formulario.js';
import { selectorFoto, reducirLogo } from './fotos.js';

const NOMBRES = { colorPrincipal: 'Color principal (oscuro)', colorSecundario: 'Color secundario', colorDestacado: 'Botones destacados' };

export function vistaMarca(datos, token, alFallar, repintar) {
  const m = datos.marca;
  const selector = selectorFoto(m.logo ? logo() : '', false, { reducir: reducirLogo, etiqueta: 'Logotipo' });
  const colores = Object.entries(NOMBRES).map(([nombre, etiqueta]) => campo(etiqueta, { type: 'color', name: nombre, value: m[nombre] }));
  const ficha = formulario({
    boton: 'Guardar marca',
    alFallar,
    enviar: async f => {
      const foto = await selector.valor();
      datos.marca = await api.guardarMarca(token, { ...Object.fromEntries(new FormData(f)), logoNuevo: foto.fotoNueva, quitarFoto: foto.quitarFoto });
      aplicarMarca(datos.marca);
      repintar();
    }
  },
  campo('Nombre del negocio', { name: 'nombre', value: m.nombre, required: true, maxlength: '40' }),
  selector.nodo,
  h('p', { class: 'nota' }, 'Se ve sobre fondo oscuro. Mejor un PNG con fondo transparente.'),
  colores,
  h('button', {
    type: 'button', class: 'quitar',
    onclick: () => Object.entries(COLORES).forEach(([nombre, valor]) => { ficha.elements[nombre].value = valor; })
  }, 'Volver a los colores originales'));
  return [h('h2', {}, 'Marca'), ficha,
    h('p', { class: 'nota' }, 'El icono y el nombre que quedan al instalar la app en el móvil se cambian en los archivos de cada instalación.')];
}
