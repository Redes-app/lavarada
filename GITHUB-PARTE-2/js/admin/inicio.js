/** Ordenar y ocultar los módulos de la pantalla de Inicio con flechas y un interruptor. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { MODULOS, ACCESOS, ordenAccesos, ordenInicio, aTexto, nombresAccesos } from '../shared/modulosInicio.js';

export function vistaInicioAdmin(datos, token, alFallar, repintar) {
  const lista = ordenInicio(datos.ajustes.inicioModulos);
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const guardar = async nueva => {
    aviso.className = 'mensaje';
    aviso.textContent = 'Guardando…';
    try {
      const r = await api.guardarInicio(token, aTexto(nueva));
      datos.ajustes.inicioModulos = r.inicioModulos;
      repintar();
    } catch (e) {
      aviso.className = 'mensaje mal';
      aviso.textContent = e.codigo === 'ACCION' ? 'Hay que actualizar antes Apps Script.' : e.message;
      alFallar?.(e);
    }
  };
  const mover = (i, salto) => {
    const nueva = [...lista];
    [nueva[i], nueva[i + salto]] = [nueva[i + salto], nueva[i]];
    return guardar(nueva);
  };
  const accesos = ordenAccesos(datos.ajustes.accesosOrden);
  const guardarAccesos = async nueva => {
    aviso.className = 'mensaje';
    aviso.textContent = 'Guardando…';
    try {
      const r = await api.guardarAccesos(token, aTexto(nueva));
      datos.ajustes.accesosOrden = r.accesosOrden;
      repintar();
    } catch (e) {
      aviso.className = 'mensaje mal';
      aviso.textContent = e.codigo === 'ACCION' ? 'Hay que actualizar antes Apps Script.' : e.message;
      alFallar?.(e);
    }
  };
  const moverAcceso = (i, salto) => {
    const nueva = [...accesos];
    [nueva[i], nueva[i + salto]] = [nueva[i + salto], nueva[i]];
    return guardarAccesos(nueva);
  };
  const propios = nombresAccesos(datos.ajustes.accesosNombres);
  const entradas = ACCESOS.map(([id, original]) => ({ id, original, entrada: h('input', { name: id, value: propios[id] || '', placeholder: original, maxlength: '24', 'aria-label': `Nombre del icono ${original}` }) }));
  const renombrar = h('details', { class: 'tarjeta' }, h('summary', {}, 'Cambiar el nombre de los iconos'),
    h('p', { class: 'nota' }, 'Escribe el nombre que quieras (máximo 24 letras). Si lo dejas vacío, se usa el de siempre. Se traduce solo a los otros idiomas.'),
    entradas.map(x => h('label', { class: 'campo' }, x.original, x.entrada)),
    h('button', {
      type: 'button', class: 'boton oro',
      onclick: async e => {
        e.target.disabled = true;
        aviso.className = 'mensaje';
        aviso.textContent = 'Guardando…';
        try {
          const r = await api.guardarNombresAccesos(token, Object.fromEntries(entradas.map(x => [x.id, x.entrada.value.trim()])));
          datos.ajustes.accesosNombres = r.accesosNombres;
          repintar();
        } catch (x) {
          e.target.disabled = false;
          aviso.className = 'mensaje mal';
          aviso.textContent = x.codigo === 'ACCION' ? 'Hay que actualizar antes Apps Script.' : x.message;
          alFallar?.(x);
        }
      }
    }, 'Guardar nombres'));
  const fila = (nombre, ayuda, visible, i, total, subir, bajar, alternar) => h('article', { class: 'elemento' + (visible ? '' : ' oculto') },
    h('div', {}, h('strong', {}, nombre), ayuda && h('p', { class: 'nota' }, ayuda)),
    h('div', { class: 'acciones' },
      h('button', { type: 'button', class: 'boton linea', disabled: i === 0, 'aria-label': `Subir ${nombre}`, onclick: subir }, '↑'),
      h('button', { type: 'button', class: 'boton linea', disabled: i === total - 1, 'aria-label': `Bajar ${nombre}`, onclick: bajar }, '↓'),
      h('button', { type: 'button', class: 'boton ' + (visible ? 'oro' : 'linea'), 'aria-pressed': String(visible), onclick: alternar }, visible ? 'Visible' : 'Oculto')));
  return [
    h('h2', {}, 'Pantalla de inicio'),
    h('p', { class: 'nota' }, 'Sube o baja cada bloque con las flechas y usa el interruptor para mostrarlo u ocultarlo. Los clientes lo ven al momento. Arriba siempre salen el aviso de abierto o cerrado y, abajo, el botón de compartir.'),
    h('h3', {}, 'Iconos de acceso'),
    h('p', { class: 'nota' }, 'Estos son los siete iconos de la pantalla de inicio. Ponlos en el orden que quieras, ocúltalos o cámbiales el nombre. Los menús especiales (Navidad, grupos…) salen dentro de «Menús».'),
    h('div', { class: 'lista-modulos' }, accesos.map((x, i) => fila(propios[x.id] || x.nombre, '', x.visible, i, accesos.length,
      () => moverAcceso(i, -1), () => moverAcceso(i, 1),
      () => guardarAccesos(accesos.map(y => y.id === x.id ? { ...y, visible: !y.visible } : y))))),
    renombrar,
    h('h3', {}, 'Bloques de la pantalla'),
    h('div', { class: 'lista-modulos' }, lista.map((m, i) => {
      const [, nombre, ayuda] = MODULOS.find(x => x[0] === m.id);
      return fila(nombre, ayuda, m.visible, i, lista.length, () => mover(i, -1), () => mover(i, 1),
        () => guardar(lista.map(x => x.id === m.id ? { ...x, visible: !x.visible } : x)));
    })),
    aviso,
    h('a', { class: 'boton linea', href: '/', target: '_blank', rel: 'noopener' }, 'Ver cómo queda en la app')
  ];
}
