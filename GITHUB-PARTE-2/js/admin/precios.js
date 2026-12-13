/** Nombre, precio y condiciones de los menús habituales. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { campo, formulario } from './formulario.js';
import { avisoTraduccion } from './traduccion.js';

export function vistaPrecios(datos, token, alFallar) {
  return [h('h2', {}, 'Precios de los menús'),
    datos.menus.map(m => {
      const nombre = m.id === 'finde' ? 'fin de semana' : 'entre semana';
      return [formulario({
        boton: `Guardar ${nombre}`,
        alFallar,
        enviar: async f => {
          datos.menus = await api.guardarMenuHabitual(token, { id: m.id, ...Object.fromEntries(new FormData(f)) });
          return 'Guardado. Ya lo ven los clientes.';
        }
      },
      campo('Nombre', { name: 'nombre', value: m.nombre, required: true, maxlength: '80' }),
      campo('Precio en euros', { name: 'precio', value: String(m.precio).replace('.', ','), required: true, inputmode: 'decimal' }),
      campo('Condiciones', { name: 'condiciones', value: m.condiciones, maxlength: '200' })), avisoTraduccion()];
    }),
    h('p', { class: 'nota' }, 'Los menús que ya tengas guardados para un día concreto conservan su precio.')];
}
