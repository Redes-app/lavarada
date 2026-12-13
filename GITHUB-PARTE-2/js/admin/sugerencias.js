/** Sugerencias del chef escritas a mano: no tienen que estar en la carta. */
import { h } from '../shared/dom.js';
import { campo } from './formulario.js';
import { vistaColeccion } from './coleccion.js';
import { api } from '../api/api.js';

/** Platos de la carta marcados como «recomendación del chef»: se ven aquí y se eligen sin salir de esta pantalla. */
function recomendadosDeLaCarta(datos, token, alFallar, repintar) {
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const platos = datos.platos || [];
  const cambiar = async (plato, valor) => {
    try {
      datos.platos = await api.guardarElemento(token, 'plato', { ...plato, fotoNueva: undefined, recomendado: valor });
      repintar();
    } catch (e) { aviso.className = 'mensaje mal'; aviso.textContent = e.message; alFallar(e); }
  };
  const marcados = platos.filter(p => p.recomendado === 'si');
  const resto = platos.filter(p => p.recomendado !== 'si');
  const elegir = h('select', { 'aria-label': 'Plato de la carta para recomendar' },
    h('option', { value: '' }, '— elige un plato de la carta —'),
    resto.map(p => h('option', { value: p.id }, `${p.nombre} (${String(p.categoria).replace(/ › /g, ' · ')})`)));
  return h('section', { class: 'tarjeta' },
    h('h3', {}, 'Recomendados de la carta'),
    h('p', { class: 'nota' }, 'Los platos de la carta que marques aquí salen en «Hoy recomendamos», junto a tus sugerencias.'),
    marcados.length ? marcados.map(p => h('div', { class: 'cola-fila' }, h('span', { class: 'cola-nombre' }, '★ ' + p.nombre),
      h('button', { type: 'button', class: 'boton linea', 'aria-label': `Quitar ${p.nombre} de recomendados`, onclick: () => cambiar(p, 'no') }, 'Quitar')))
      : h('p', { class: 'nota' }, 'Todavía no hay ningún plato de la carta recomendado.'),
    h('label', { class: 'campo' }, 'Añadir un plato de la carta', elegir),
    h('button', { type: 'button', class: 'boton oro', onclick: () => {
      const plato = resto.find(p => p.id === elegir.value);
      if (plato) cambiar(plato, 'si'); else { aviso.className = 'mensaje mal'; aviso.textContent = 'Elige primero un plato.'; }
    } }, 'Recomendar este plato'), aviso);
}

export function vistaSugerencias(datos, token, alFallar, repintar) {
  if (!datos.sugerencias) return [h('h2', {}, 'Sugerencias del chef'), h('p', { class: 'tarjeta' }, 'Para usarlas hay que actualizar antes Apps Script y ejecutar instalar.')];
  return [...vistaColeccion({
    tipo: 'sugerencia', lista: 'sugerencias', titulo: 'Sugerencias del chef', singular: 'sugerencia', nuevo: 'Nueva sugerencia', anadir: 'Añadir sugerencia',
    ayuda: 'Platos del día o especiales que quieres destacar en el inicio y en la carta, aunque no estén en la carta. Los platos de la carta marcados como «recomendados» también salen ahí.',
    nombre: x => x.nombre,
    detalle: x => [x.precio && `${x.precio} €`, x.descripcion].filter(Boolean).join(' · '),
    campos: x => [
      campo('Nombre', { name: 'nombre', value: x.nombre, required: true, maxlength: '80' }),
      campo('Descripción (opcional)', { name: 'descripcion', type: 'textarea', value: x.descripcion, maxlength: '240' }),
      campo('Precio en € (opcional)', { name: 'precio', value: x.precio || '', inputmode: 'decimal', maxlength: '8' }),
      h('p', { class: 'nota' }, 'Puedes añadir una foto más abajo, en «Foto»: sale en la tarjeta de «Hoy recomendamos».'),
      campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: x.orden || '100', min: '1', max: '999' })
    ]
  }, datos, token, alFallar, repintar), recomendadosDeLaCarta(datos, token, alFallar, repintar)];
}
