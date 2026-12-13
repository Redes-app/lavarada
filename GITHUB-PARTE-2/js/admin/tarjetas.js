/** Tarjeta de fidelidad: poner sellos, canjear premios y configurar las condiciones. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { casillas, codigoLegible, vigente } from '../shared/tarjeta.js';
import { ahoraEnRoda } from '../shared/fechas.js';
import { campo, formulario } from './formulario.js';

function atencion(datos, token, alFallar) {
  const resultado = h('div', {});
  const hoy = ahoraEnRoda().iso;
  const activas = datos.promociones.filter(x => vigente(x, hoy));

  function pintar(estado, texto = '') {
    const mensaje = h('p', { class: 'mensaje bien', role: 'status' }, texto);
    const botones = [];
    const accion = (promo, nombre, cambio, hecho, clase, pregunta) => {
      const b = h('button', {
        type: 'button', class: 'boton ' + clase,
        onclick: async () => {
          if (pregunta && !confirm(pregunta)) return;
          botones.forEach(x => { x.disabled = true; });
          try {
            pintar(await api.cambiarTarjeta(token, cambio, estado.codigo, promo.id), `${promo.nombre}: ${hecho}`);
          } catch (e) {
            botones.forEach(x => { x.disabled = false; });
            mensaje.className = 'mensaje mal';
            mensaje.textContent = e.message;
            alFallar(e);
          }
        }
      }, nombre);
      botones.push(b);
      return b;
    };
    resultado.replaceChildren(h('section', { class: 'tarjeta centrada' },
      h('h3', {}, `Tarjeta ${codigoLegible(estado.codigo)}`),
      activas.map(promo => {
        const { sellos = 0, canjes = 0 } = estado.promociones[promo.id] || {}, meta = Number(promo.sellos);
        const completa = sellos >= meta;
        return h('section', { class: 'promocion', 'data-promo': promo.id },
          h('h4', {}, promo.nombre),
          casillas(sellos, meta),
          h('p', {}, `${sellos} de ${meta} sellos · premios entregados: ${canjes}`),
          completa && h('p', { class: 'premio' }, `Premio: ${promo.premio}`),
          completa ? accion(promo, 'Canjear premio', 'canjear', 'premio canjeado.', 'oro', '¿Has entregado el premio? Se descontarán los sellos.')
            : accion(promo, 'Añadir sello', 'sellar', 'sello añadido.', 'oro'),
          sellos > 0 && accion(promo, 'Quitar un sello (corregir)', 'quitar', 'sello quitado.', 'linea', '¿Quitar un sello de esta tarjeta?'));
      }),
      mensaje));
  }

  const buscar = formulario({
    boton: 'Buscar tarjeta',
    alFallar,
    enviar: async f => {
      resultado.replaceChildren();
      pintar(await api.consultarTarjeta(f.elements.codigo.value));
    }
  }, campo('Código que enseña el cliente', { name: 'codigo', required: true, maxlength: '9', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABC-DEF' }));
  buscar.addEventListener('input', () => resultado.replaceChildren());
  return [buscar, resultado];
}

export function vistaTarjetas(datos, token, alFallar) {
  const hoy = ahoraEnRoda().iso;
  return [h('h2', {}, 'Tarjeta de fidelidad'),
    h('p', { class: 'aviso-tarjeta' }, 'La tarjeta es individual: pon un sello solo por la persona que consume, no por toda la mesa.'),
    datos.promociones.some(x => vigente(x, hoy))
      ? atencion(datos, token, alFallar)
      : h('p', { class: 'tarjeta aviso' }, 'No hay ninguna promoción activa. Créala en «Promociones» y asegúrate de que está visible y dentro de sus fechas.')];
}
