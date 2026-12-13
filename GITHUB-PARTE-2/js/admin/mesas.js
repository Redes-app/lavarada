/** Mesas del local por zonas: se crean una a una o en conjunto, se colocan arrastrándolas y se borran una a una o varias. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { campo, casilla, formulario } from './formulario.js';
import { plano } from './plano.js';
import { SIN_ZONA, TODAS, barraZonas, mesasDeZona, pestanasDeZonas, planosDeTodas } from './zonas.js';

const memoria = { zona: '', elegida: '', varias: false, marcadas: [], mensaje: '' };

export function vistaMesas(datos, token, alFallar, repintar) {
  if (!datos.mesas || !datos.zonas) return [h('h2', {}, 'Plano de mesas'), h('p', { class: 'tarjeta' }, 'Para usarlo hay que actualizar antes Apps Script y ejecutar instalar.')];
  const pestanas = pestanasDeZonas(datos);
  if (!pestanas.includes(memoria.zona)) memoria.zona = pestanas.find(n => n !== TODAS);
  const enZona = mesasDeZona(datos, memoria.zona);
  const verTodas = memoria.zona === TODAS;
  const nombreZona = memoria.zona === SIN_ZONA || verTodas ? '' : memoria.zona;
  const actual = enZona.find(m => m.id === memoria.elegida);
  if (!actual) memoria.elegida = '';
  memoria.marcadas = memoria.marcadas.filter(id => enZona.some(m => m.id === id));

  const aviso = h('p', { class: 'mensaje bien', role: 'status' }, memoria.mensaje);
  memoria.mensaje = '';
  const falla = e => { alFallar?.(e); aviso.className = 'mensaje mal'; aviso.textContent = e.message; };
  const guardar = async mesa => { datos.mesas = await api.guardarElemento(token, 'mesa', mesa); };
  const elegirZona = z => { memoria.zona = z; memoria.elegida = ''; memoria.marcadas = []; repintar(); };

  const hacerPlano = zona => plano({
    mesas: mesasDeZona(datos, zona),
    estado: m => ({ clase: memoria.varias ? (memoria.marcadas.includes(m.id) ? 'marcada' : '') : (m.id === memoria.elegida ? 'elegida' : '') }),
    alTocar: m => {
      if (memoria.varias) memoria.marcadas = memoria.marcadas.includes(m.id) ? memoria.marcadas.filter(x => x !== m.id) : [...memoria.marcadas, m.id];
      else memoria.elegida = m.id;
      repintar();
    },
    alMover: memoria.varias ? undefined : async (m, x, y) => {
      aviso.textContent = 'Guardando…';
      try { await guardar({ ...m, x, y }); repintar(); } catch (e) { falla(e); }
    }
  });
  const mapa = verTodas ? planosDeTodas(datos, hacerPlano) : hacerPlano(memoria.zona);

  const nuevaZona = formulario({
    boton: 'Crear zona', alFallar,
    enviar: async f => {
      const nombre = f.elements.nombre.value.trim();
      datos.zonas = await api.guardarElemento(token, 'zona', { nombre });
      memoria.zona = nombre; memoria.mensaje = `Zona «${nombre}» creada. Añade sus mesas abajo.`;
      repintar();
      return '';
    }
  }, h('h3', {}, 'Nueva zona'), campo('Nombre de la zona', { name: 'nombre', required: true, maxlength: '30', placeholder: 'Terraza, Interior, Barra…' }));

  const borrarZona = memoria.zona !== SIN_ZONA && !verTodas && h('button', {
    type: 'button', class: 'boton linea',
    onclick: async () => {
      if (!window.confirm(`¿Borrar la zona «${memoria.zona}» y sus ${enZona.length} mesas?`)) return;
      try {
        const r = await api.borrarElemento(token, 'zona', datos.zonas.find(z => z.nombre === memoria.zona).id);
        datos.zonas = r.zonas; datos.mesas = r.mesas; memoria.zona = ''; repintar();
      } catch (e) { falla(e); }
    }
  }, 'Borrar esta zona');

  const nuevas = formulario({
    boton: 'Añadir mesas', alFallar,
    enviar: async f => {
      const e = f.elements;
      datos.mesas = await api.mesaLote(token, { nombre: e.nombre.value, cuantas: e.cuantas.value, plazas: e.plazas.value, zona: nombreZona, divisible: e.divisible.checked ? 'si' : 'no' });
      memoria.mensaje = Number(e.cuantas.value) > 1 ? `${e.cuantas.value} mesas añadidas. Arrástralas para colocarlas.` : 'Mesa añadida. Arrástrala para colocarla.';
      repintar();
      return '';
    }
  },
  h('h3', {}, `Añadir mesas${nombreZona ? ' en ' + nombreZona : ''}`),
  campo('Cuántas mesas (1 para una sola)', { name: 'cuantas', type: 'number', min: '1', max: '60', value: '1', required: true }),
  campo('Plazas de cada mesa', { name: 'plazas', type: 'number', min: '1', max: '50', value: '4', required: true }),
  campo('Nombre (se numeran solas: Mesa 1, Mesa 2…)', { name: 'nombre', required: true, maxlength: '26', value: 'Mesa' }),
  casilla('Se puede dividir en dos mitades (mesa de 4 → dos de 2)', { name: 'divisible' }));

  const edicion = !memoria.varias && actual && formulario({
    boton: 'Guardar cambios', alFallar,
    enviar: async f => {
      const e = f.elements;
      await guardar({ ...actual, nombre: e.nombre.value, plazas: e.plazas.value, divisible: e.divisible.checked ? 'si' : 'no' });
      memoria.mensaje = 'Guardado.'; repintar();
      return '';
    }
  },
  h('h3', {}, `Mesa ${actual.nombre}`),
  campo('Nombre o número', { name: 'nombre', value: actual.nombre, required: true, maxlength: '30' }),
  campo('Plazas', { name: 'plazas', type: 'number', min: '1', max: '50', value: actual.plazas, required: true }),
  casilla('Se puede dividir en dos mitades', { name: 'divisible', checked: actual.divisible === 'si' }),
  h('button', {
    type: 'button', class: 'boton linea',
    onclick: async () => {
      if (!window.confirm(`¿Borrar la mesa ${actual.nombre}?`)) return;
      try { datos.mesas = await api.borrarElemento(token, 'mesa', actual.id); memoria.elegida = ''; repintar(); } catch (e) { falla(e); }
    }
  }, 'Borrar esta mesa'));

  const borrarVarias = async ids => {
    if (!ids.length || !window.confirm(`¿Borrar ${ids.length} mesa${ids.length > 1 ? 's' : ''}?`)) return;
    try { datos.mesas = await api.borrarMesas(token, ids); memoria.marcadas = []; memoria.mensaje = 'Mesas borradas.'; repintar(); } catch (e) { falla(e); }
  };
  const panelVarias = memoria.varias && h('div', { class: 'tarjeta' },
    h('h3', {}, 'Borrar varias mesas'),
    h('p', { class: 'nota' }, `Toca las mesas que quieras quitar. Marcadas: ${memoria.marcadas.length}.`),
    h('div', { class: 'acciones' },
      h('button', { type: 'button', class: 'boton linea', onclick: () => { memoria.marcadas = enZona.map(m => m.id); repintar(); } }, 'Marcar todas'),
      h('button', { type: 'button', class: 'boton oro', disabled: !memoria.marcadas.length, onclick: () => borrarVarias(memoria.marcadas) }, 'Borrar las marcadas')));

  return [
    h('h2', {}, 'Plano de mesas'),
    h('p', { class: 'nota' }, 'Crea las zonas del local (Terraza, Interior…), añade sus mesas y arrástralas hasta su sitio. Se guarda sola al soltarlas.'),
    barraZonas(pestanas, memoria.zona, elegirZona),
    mapa, aviso,
    enZona.length > 0 && !verTodas && h('button', {
      type: 'button', class: 'boton linea', 'aria-pressed': String(memoria.varias),
      onclick: () => { memoria.varias = !memoria.varias; memoria.marcadas = []; memoria.elegida = ''; repintar(); }
    }, memoria.varias ? 'Terminar de borrar' : 'Seleccionar varias para borrar'),
    panelVarias, edicion,
    verTodas ? h('p', { class: 'nota' }, 'Para añadir mesas o borrar una zona, elige antes la zona.') : nuevas, nuevaZona, borrarZona
  ];
}
