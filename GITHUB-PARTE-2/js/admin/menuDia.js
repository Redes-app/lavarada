/** Menú de una fecha: platos del día o menú especial, y acceso al asistente. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { ahoraEnRoda, fechaLarga } from '../shared/fechas.js';
import { APARTADOS, habitualDe, diaSemana, platos } from '../shared/menu.js';
import { campo, casilla, formulario } from './formulario.js';
import { delMenu } from '../shared/alergenos.js';
import { alergenosPorPlato, AVISO_ALERGENOS } from './alergenos.js';
import { panelPublicacion } from './asistente/publicacion.js';
import { avisoTraduccion } from './traduccion.js';
import { panelPlantilla } from './plantillaMenu.js';

let elegida = '';

export function vistaMenuDia(datos, token, alFallar, repintar) {
  const hoy = ahoraEnRoda().iso;
  const fecha = elegida || hoy;
  const guardado = datos.menusDia.find(m => m.fecha === fecha);
  const festivo = datos.ajustes.festivos.split(',').includes(fecha);
  const base = guardado || habitualDe(datos.menus, diaSemana(fecha), festivo) || datos.menus[0];
  const panel = h('div', {});
  const previos = guardado ? { ...delMenu(guardado) } : {};
  const alergenos = alergenosPorPlato(previos, () => panel.replaceChildren());
  const listas = Object.fromEntries(APARTADOS.map(([k]) => [k, h('div', { class: 'platos-alergenos' })]));
  const actualizar = f => APARTADOS.forEach(([k]) => listas[k].replaceChildren(...alergenos.filas(platos(f.elements[k].value))));
  const leer = f => ({
    fecha, ...Object.fromEntries(new FormData(f)),
    ...alergenos.valor(APARTADOS.flatMap(([k]) => platos(f.elements[k].value))),
    sinFijos: f.elements.sinFijos?.checked ? 'si' : [...f.querySelectorAll('input[name=quitarFijo]:checked')].map(x => x.value).join('|')
  });

  const guardar = formulario({
    boton: 'Guardar y mostrar en la app',
    alFallar,
    enviar: async f => {
      const menu = leer(f);
      datos.menusDia = await api.guardarMenuDia(token, menu);
      const final = datos.menusDia.find(m => m.fecha === fecha) || menu;
      panel.replaceChildren(panelPublicacion(final, datos.ajustes));
      panel.querySelector('h3').focus();
      pintarAgotados(final);
      return 'Menú guardado y traducido a los otros idiomas. Debajo tienes la publicación preparada.';
    }
  },
  campo('Nombre del menú (cámbialo si es especial)', { name: 'nombre', value: base.nombre, required: true, maxlength: '80' }),
  campo('Precio en euros', { name: 'precio', value: String(base.precio).replace('.', ','), required: true, inputmode: 'decimal' }),
  campo('Condiciones', { name: 'condiciones', value: base.condiciones, maxlength: '200' }),
  APARTADOS.map(([k, nombre]) => [
    campo(`${nombre} (un plato por línea)`, { name: k, type: 'textarea', rows: '5', value: guardado?.[k] || '' }),
    listas[k]
  ]),
  (datos.fijos || []).length > 0 && h('fieldset', { class: 'fijos-dia' },
    h('legend', {}, 'Platos fijos de este día'),
    casilla('Quitar todos los platos fijos', { name: 'sinFijos', checked: guardado?.sinFijos === 'si' }),
    datos.fijos.map(x => casilla(`Quitar solo: ${x.nombre}`, {
      name: 'quitarFijo', value: x.id, checked: guardado?.sinFijos !== 'si' && String(guardado?.sinFijos || '').split('|').includes(x.id)
    }))),
  h('p', { class: 'nota' }, AVISO_ALERGENOS));

  // Cualquier cambio deja obsoleta la publicación preparada.
  guardar.addEventListener('input', e => {
    panel.replaceChildren();
    zonaAgotados.replaceChildren();
    if (!APARTADOS.some(([k]) => k === e.target.name)) return;
    // Se actualiza al escribir: hacerlo al salir del campo movería los botones justo al pulsarlos.
    actualizar(guardar);
  });
  actualizar(guardar);

  /** Menús de días anteriores: se copian los platos y solo se cambia lo distinto. */
  const anteriores = datos.menusDia.filter(m => m.fecha < fecha).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 30);
  const copiador = anteriores.length > 0 && (() => {
    const aviso = h('p', { class: 'mensaje', role: 'status' });
    const elegir = h('select', { 'aria-label': 'Menú que copiar' }, anteriores.map(m =>
      h('option', { value: m.fecha }, `${fechaLarga(m.fecha)} · ${String(m.primeros).split('\n')[0]}`)));
    return h('div', { class: 'tarjeta copiar' }, h('h3', {}, 'Copiar un menú anterior'),
      h('p', { class: 'nota' }, 'Pasa los platos de otro día al formulario, cambia solo lo distinto y pulsa Guardar.'),
      h('label', { class: 'campo' }, 'Menú a copiar (el primero es el más reciente)', elegir),
      h('button', {
        type: 'button', class: 'boton oro',
        onclick: () => {
          const origen = anteriores.find(m => m.fecha === elegir.value);
          Object.assign(previos, delMenu(origen));
          APARTADOS.forEach(([k]) => { guardar.elements[k].value = origen[k] || ''; });
          panel.replaceChildren(); zonaAgotados.replaceChildren();
          actualizar(guardar);
          aviso.className = 'mensaje bien';
          aviso.textContent = `Copiado el menú del ${fechaLarga(origen.fecha)}. Cambia lo distinto y pulsa «Guardar y mostrar en la app».`;
          guardar.elements[APARTADOS[0][0]].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 'Copiar los platos aquí'), aviso);
  })();

  const borrar = guardado && formulario({
    boton: 'Quitar los platos de este día',
    alFallar,
    enviar: async () => {
      if (!confirm('¿Quitar el menú guardado para este día?')) return '';
      datos.menusDia = await api.borrarMenuDia(token, fecha);
      repintar();
    }
  });

  const zonaAgotados = h('div', {});
  /** Platos del menú guardado que se pueden marcar como agotados al momento. */
  const pintarAgotados = menu => zonaAgotados.replaceChildren(...[menu && (() => {
    let lista = JSON.parse(menu.agotados || '[]');
    const aviso = h('p', { class: 'mensaje', role: 'status' });
    const nodo = h('fieldset', { class: 'tarjeta' }, h('legend', {}, 'Platos agotados hoy'));
    const marcas = platos([menu.primeros, menu.segundos, menu.postres].join('\n')).map(plato => {
      const c = h('input', { type: 'checkbox', checked: lista.includes(plato) });
      c.addEventListener('change', async () => {
        const nueva = c.checked ? [...lista, plato] : lista.filter(x => x !== plato);
        c.disabled = true;
        try {
          datos.menusDia = await api.marcarAgotados(token, fecha, nueva);
          lista = nueva;
          aviso.className = 'mensaje bien'; aviso.textContent = 'Guardado. Los clientes ya lo ven.';
        } catch (e) { c.checked = !c.checked; aviso.className = 'mensaje mal'; aviso.textContent = e.message; alFallar(e); }
        c.disabled = false;
      });
      return h('label', { class: 'casilla' }, c, plato);
    });
    if (!marcas.length) return null;
    nodo.append(...marcas, aviso);
    return nodo;
  })()].filter(Boolean));
  pintarAgotados(guardado);

  return [h('h2', {}, 'Menú del día'),
    h('label', { class: 'campo' }, 'Fecha', h('input', {
      type: 'date', name: 'fecha-menu', value: fecha, min: hoy,
      onchange: e => { if (e.target.value) { elegida = e.target.value; repintar(); } }
    })),
    h('p', { class: 'saludo' }, fechaLarga(fecha) + (guardado ? ' · menú guardado' : ' · sin platos todavía')),
    panelPlantilla(datos, token, alFallar), copiador, guardar, avisoTraduccion(), zonaAgotados, panel, borrar];
}
