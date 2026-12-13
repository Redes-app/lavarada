/** Formulario común: bloquea el botón, envía y muestra el resultado. */
import { h } from '../shared/dom.js';

export function campo(etiqueta, atributos) {
  const control = atributos.type === 'textarea'
    ? h('textarea', { rows: '3', ...atributos, type: null }, atributos.value || '')
    : h('input', atributos);
  return h('label', { class: 'campo' }, etiqueta, control);
}

export const casilla = (etiqueta, atributos) =>
  h('label', { class: 'casilla' }, h('input', { type: 'checkbox', ...atributos }), etiqueta);

export const desplegable = (etiqueta, nombre, opciones, actual) => h('label', { class: 'campo' }, etiqueta,
  h('select', { name: nombre }, opciones.map(o => h('option', { value: o, selected: o === actual }, o))));

/** Botones para rellenar un campo con un toque; también se puede escribir otro valor. */
export const sugerencias = (opciones, alElegir) => h('div', { class: 'sugeridas' },
  opciones.map(o => h('button', { type: 'button', onclick: e => alElegir(o, e.target) }, o)));

export function formulario({ boton, enviar, alFallar }, ...campos) {
  const mensaje = h('p', { class: 'mensaje', role: 'status' });
  const enviarBoton = h('button', { class: 'boton oro', type: 'submit' }, boton);
  return h('form', {
    class: 'tarjeta',
    onsubmit: async e => {
      e.preventDefault();
      enviarBoton.disabled = true;
      mensaje.className = 'mensaje';
      mensaje.textContent = 'Un momento…';
      try {
        mensaje.textContent = (await enviar(e.target)) || '';
        mensaje.classList.add('bien');
      } catch (error) {
        mensaje.textContent = error.message;
        mensaje.classList.add('mal');
        alFallar?.(error);
      } finally {
        enviarBoton.disabled = false;
      }
    }
  }, ...campos, enviarBoton, mensaje);
}
