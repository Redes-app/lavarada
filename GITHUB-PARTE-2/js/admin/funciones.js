/** Panel de propietaria: qué apartados tiene la app. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { aplicarMarca } from '../shared/marca.js';
import { casilla, formulario } from './formulario.js';

const FUNCIONES = [['verMenus', 'Menús'], ['verCarta', 'Carta'], ['verReservas', 'Reservas'], ['verTarjeta', 'Tarjeta de fidelidad']];

export function vistaFunciones(datos, token, alFallar) {
  return [h('h2', {}, 'Funciones'), h('p', { class: 'nota' }, 'Desmarca lo que este negocio no necesite. Sus datos no se borran.'), formulario({
    boton: 'Guardar funciones',
    alFallar,
    enviar: async f => {
      datos.marca = await api.guardarFunciones(token,
        Object.fromEntries(FUNCIONES.map(([k]) => [k, f.elements[k].checked ? 'si' : 'no'])));
      aplicarMarca(datos.marca);
      return 'Guardado. Los clientes verán el cambio al abrir la app.';
    }
  }, FUNCIONES.map(([k, nombre]) => casilla(nombre, { name: k, checked: datos.marca[k] === 'si' })))];
}
