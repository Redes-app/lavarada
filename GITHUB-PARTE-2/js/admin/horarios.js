import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { DIAS } from '../shared/fechas.js';
import { campo, casilla, formulario } from './formulario.js';

const HORAS = [['apertura', 'Abrimos'], ['cierre', 'Cerramos'], ['cocinaInicio', 'Cocina desde'], ['cocinaFin', 'Cocina hasta']];

export function vistaHorarios(datos, token, alFallar) {
  const dias = datos.horarios.map((d, i) => {
    return h('fieldset', {}, h('legend', {}, DIAS[i]),
      casilla('Abierto', { name: 'abierto', checked: d.abierto === 'si' }),
      h('div', { class: 'rejilla' }, HORAS.map(([k, t]) => campo(t, { type: 'time', name: k, value: d[k], required: true }))));
  });
  const campos = ['abierto', ...HORAS.map(([k]) => k)];
  /** Copia el horario de un día a los demás días marcados. No se guarda hasta pulsar «Guardar». */
  function copiador() {
    const origen = h('select', { 'aria-label': 'Copiar el horario de' }, DIAS.map((d, i) => h('option', { value: String(i) }, d)));
    const destinos = DIAS.map((d, i) => h('input', { type: 'checkbox', value: String(i) }));
    const aviso = h('p', { class: 'mensaje bien', role: 'status' });
    const copiar = () => {
      const marcados = destinos.filter(x => x.checked && x.value !== origen.value);
      marcados.forEach(x => campos.forEach(k => {
        const de = dias[Number(origen.value)].querySelector(`[name=${k}]`);
        const a = dias[Number(x.value)].querySelector(`[name=${k}]`);
        if (k === 'abierto') a.checked = de.checked; else a.value = de.value;
      }));
      aviso.textContent = marcados.length ? 'Copiado. Pulsa «Guardar horarios» para publicarlo.' : 'Marca al menos un día distinto.';
    };
    return h('section', { class: 'tarjeta copiador' },
      h('h3', {}, 'Juntar días con el mismo horario'),
      h('p', { class: 'nota' }, 'Elige el día cuyo horario vale, marca los días que lo comparten y copia. A los clientes les saldrá junto, por ejemplo «Lunes a viernes».'),
      h('label', { class: 'campo' }, 'Copiar el horario de', origen),
      h('div', { class: 'sugeridas' }, [['De lunes a viernes', [0, 1, 2, 3, 4]], ['Fin de semana', [5, 6]], ['Todos los días', [0, 1, 2, 3, 4, 5, 6]]].map(([texto, dias]) =>
        h('button', { type: 'button', onclick: () => destinos.forEach((c, i) => { c.checked = dias.includes(i); }) }, `Marcar: ${texto}`))),
      h('div', { class: 'dias' }, destinos.map((c, i) => h('label', {}, c, DIAS[i]))),
      h('button', { type: 'button', class: 'boton linea', onclick: copiar }, 'Copiar a los días marcados'), aviso);
  }

  return [h('h2', {}, 'Horarios'), copiador(), formulario({
    boton: 'Guardar horarios',
    alFallar,
    enviar: async () => {
      datos.horarios = await api.guardarHorarios(token, dias.map(f => ({
        abierto: f.querySelector('[name=abierto]').checked ? 'si' : 'no',
        ...Object.fromEntries(HORAS.map(([k]) => [k, f.querySelector(`[name=${k}]`).value]))
      })));
      return 'Horarios guardados. Ya los ven los clientes.';
    }
  }, ...dias)];
}
