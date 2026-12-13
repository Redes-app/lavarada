/** Libro de reservas del equipo con el plano por zonas: color por reserva, mesas unidas o divididas, llegada y retraso. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { ahoraEnRoda, fechaLarga } from '../shared/fechas.js';
import { campo, formulario } from './formulario.js';
import { plano } from './plano.js';
import { SIN_ZONA, TODAS, barraZonas, mesasDeZona, pestanasDeZonas, planosDeTodas } from './zonas.js';
import { COLORES, activas, colorDe, colorLibre, fichas, idDe, mitadDe, nombresMesas, ocupantes, plazasDe, retraso, textoDelDia } from './reservasLogica.js';
import { compartirImagen, enviarPorWhatsApp, imprimir } from './compartir.js';
import { panelReservasAjustes, pedirResenas, recordatorios } from './reservasAjustes.js';

const estado = { dia: '', zona: '', editando: null, asignando: '', seleccion: [], mensaje: '', color: '' };
let reloj = 0;

/** Pasa una lista de fichas a su forma más simple: las dos mitades juntas son la mesa entera. */
const normalizar = lista => {
  const ids = [...new Set(lista.map(idDe))];
  return ids.flatMap(id => {
    const propias = lista.filter(f => idDe(f) === id);
    if (propias.includes(id) || (propias.includes(id + '.a') && propias.includes(id + '.b'))) return [id];
    return propias;
  });
};

export function vistaReservas(datos, token, alFallar, repintar) {
  clearInterval(reloj);
  if (!datos.reservas || !datos.mesas || !datos.zonas) return [h('h2', {}, 'Reservas'), h('p', { class: 'tarjeta' }, 'Para usarlas hay que actualizar antes Apps Script y ejecutar instalar.')];
  const ahora = ahoraEnRoda();
  if (!estado.dia) estado.dia = ahora.iso;

  const delDia = datos.reservas.filter(r => r.fecha === estado.dia);
  const vivas = activas(datos.reservas, estado.dia);
  const reserva = delDia.find(r => r.id === estado.asignando);
  if (!reserva) { estado.asignando = ''; estado.seleccion = []; }
  const guardar = async r => { datos.reservas = await api.guardarElemento(token, 'reservaMesa', r); };
  const aviso = h('p', { class: 'mensaje bien', role: 'status' }, estado.mensaje);
  estado.mensaje = '';
  const falla = e => { alFallar?.(e); aviso.className = 'mensaje mal'; aviso.textContent = e.message; };
  const color = r => colorDe(r, delDia);

  const pestanas = pestanasDeZonas(datos);
  if (!pestanas.includes(estado.zona)) estado.zona = pestanas.find(n => n !== TODAS);

  /** Cómo se ve la ocupación de una reserva en el plano. */
  const parteDe = r => {
    const tarde = retraso(r, ahora);
    return { clase: tarde ? 'ocupada tarde' : (r.servicio === 'llegaron' ? 'ocupada llegaron' : 'ocupada esperando'), color: color(r), texto: r.nombre.split(' ')[0] + (tarde ? ` +${tarde}'` : '') };
  };
  const propuesta = reserva ? { ...reserva, mesas: estado.seleccion.join('|') } : null;
  const choque = (mesa, mitad) => {
    const o = ocupantes(mesa, vivas.filter(r => !reserva || r.id !== reserva.id));
    return mitad ? o[mitad] : (o.a || o.b);
  };

  const estadoMesa = m => {
    const o = ocupantes(m, reserva ? vivas.filter(r => r.id !== reserva.id) : vivas);
    const mia = reserva ? ocupantes(m, [propuesta]) : { a: null, b: null };
    const parte = letra => {
      if (mia[letra]) return { clase: 'elegida' + (o[letra] ? ' choque' : ''), color: '', texto: o[letra] ? 'ocupada' : '' };
      return o[letra] ? parteDe(o[letra]) : {};
    };
    if (m.divisible === 'si') return { mitades: { a: parte('a'), b: parte('b') } };
    return parte('a');
  };

  const unionesDe = nombreZona => {
    const ids = new Set(mesasDeZona(datos, nombreZona).map(m => m.id));
    return vivas.map(r => ({ color: color(r), ids: [...new Set(fichas(r).map(idDe))].filter(id => ids.has(id)) })).filter(u => u.ids.length > 1);
  };

  const tocarMesa = (m, mitad) => {
    if (!reserva) return;
    const sel = estado.seleccion.filter(f => idDe(f) !== m.id);
    const propias = estado.seleccion.filter(f => idDe(f) === m.id);
    if (!mitad) estado.seleccion = propias.length ? sel : [...sel, m.id];
    else {
      const otra = mitad === 'a' ? 'b' : 'a';
      let nuevas;
      if (propias.includes(m.id)) nuevas = [`${m.id}.${otra}`];
      else if (propias.includes(`${m.id}.${mitad}`)) nuevas = propias.filter(f => f !== `${m.id}.${mitad}`);
      else nuevas = [...propias, `${m.id}.${mitad}`];
      estado.seleccion = normalizar([...sel, ...nuevas]);
    }
    repintar();
  };

  const hacerPlano = zona => plano({ mesas: mesasDeZona(datos, zona), estado: estadoMesa, alTocar: tocarMesa, uniones: unionesDe(zona) });
  const mapa = estado.zona === TODAS ? planosDeTodas(datos, hacerPlano) : hacerPlano(estado.zona);

  const panelAsignar = reserva && (() => {
    const plazas = plazasDe(propuesta, datos.mesas);
    const nombres = nombresMesas(propuesta, datos.mesas);
    const choques = [...new Set(estado.seleccion.flatMap(f => { const m = datos.mesas.find(x => x.id === idDe(f)); const r = m && choque(m, mitadDe(f)); return r ? [m.nombre] : []; }))];
    return h('div', { class: 'tarjeta asignar' },
      h('h3', {}, `Mesas para ${reserva.nombre} · ${reserva.hora} · ${reserva.personas} personas`),
      h('p', {}, nombres.length ? `Mesas: ${nombres.join(' + ')} · ${plazas} plazas` : 'Toca en el plano las mesas. Si tocas varias, quedan unidas. En una mesa divisible toca una mitad para usar solo esa.'),
      plazas > 0 && plazas < Number(reserva.personas) && h('p', { class: 'mensaje mal' }, `Faltan plazas: son ${reserva.personas} personas y las mesas tienen ${plazas}.`),
      choques.length > 0 && h('p', { class: 'mensaje mal' }, `Atención: ${choques.join(', ')} ya está ocupada por otra reserva.`),
      h('div', { class: 'acciones' },
        h('button', {
          type: 'button', class: 'boton oro',
          onclick: async () => {
            try { await guardar({ ...reserva, mesas: estado.seleccion.join('|') }); estado.asignando = ''; estado.seleccion = []; estado.mensaje = 'Mesas guardadas.'; repintar(); } catch (e) { falla(e); }
          }
        }, 'Guardar mesas'),
        h('button', { type: 'button', class: 'boton linea', onclick: () => { estado.asignando = ''; estado.seleccion = []; repintar(); } }, 'Cancelar')));
  })();

  const cambiarServicio = (r, servicio) => async () => {
    try { await guardar({ ...r, servicio }); repintar(); } catch (e) { falla(e); }
  };

  const tarjeta = r => {
    const tarde = retraso(r, ahora);
    const nombres = nombresMesas(r, datos.mesas);
    return h('article', {
      class: 'elemento reserva' + (r.estado === 'pendiente' ? ' pendiente' : '') + (tarde ? ' tarde' : '') + (r.servicio === 'terminaron' ? ' terminada' : ''),
      style: `--color:${color(r)}`
    },
      h('div', {},
        h('strong', {}, h('span', { class: 'punto-color', 'aria-hidden': 'true' }), `${r.hora} · ${r.nombre}`),
        tarde > 0 && h('p', { class: 'aviso-tarde', role: 'alert' }, `Sin llegar +${tarde} min`),
        r.servicio === 'llegaron' && h('p', { class: 'nota estado-servicio' }, 'Han llegado'),
        r.servicio === 'terminaron' && h('p', { class: 'nota estado-servicio' }, 'Han terminado · mesa libre'),
        h('p', { class: 'nota' }, [`${r.personas} personas`, r.telefono, r.estado === 'pendiente' ? 'PENDIENTE' : ''].filter(Boolean).join(' · ')),
        r.notas && h('p', { class: 'nota' }, r.notas),
        h('p', {}, nombres.length ? `Mesa${nombres.length > 1 ? 's' : ''}: ${nombres.join(' + ')}` : 'Sin mesa asignada')),
      // Contestar al cliente: WhatsApp con el texto ya escrito (confirmar o sin mesa) o llamada.
      r.enlaces && r.servicio !== 'terminaron' && h('div', { class: 'acciones responder' },
        h('a', { class: 'boton oro', href: r.enlaces.confirmar, target: '_blank', rel: 'noopener' }, 'Confirmar por WhatsApp'),
        h('a', { class: 'boton linea', href: r.enlaces.sinMesa, target: '_blank', rel: 'noopener' }, 'No hay mesa · WhatsApp'),
        r.estado === 'confirmada' && r.enlaces.recordar && h('a', { class: 'boton linea', href: r.enlaces.recordar, target: '_blank', rel: 'noopener' }, 'Recordar por WhatsApp'),
        h('a', { class: 'boton linea', href: r.enlaces.llamar }, 'Llamar')),
      h('div', { class: 'acciones' },
        r.estado === 'pendiente' && h('button', { type: 'button', class: 'boton oro', onclick: async () => { try { await guardar({ ...r, estado: 'confirmada' }); estado.mensaje = 'Reserva confirmada.'; repintar(); } catch (e) { falla(e); } } }, 'Marcar como confirmada'),
        r.servicio === 'esperando' && h('button', { type: 'button', class: 'boton oro', onclick: cambiarServicio(r, 'llegaron') }, 'Han llegado'),
        r.servicio === 'llegaron' && h('button', { type: 'button', class: 'boton oro', onclick: cambiarServicio(r, 'terminaron') }, 'Han terminado'),
        r.servicio !== 'esperando' && h('button', { type: 'button', class: 'boton linea', onclick: cambiarServicio(r, r.servicio === 'terminaron' ? 'llegaron' : 'esperando') }, 'Deshacer'),
        r.servicio !== 'terminaron' && h('button', { type: 'button', class: 'boton linea', onclick: () => { estado.asignando = r.id; estado.seleccion = fichas(r); estado.editando = null; repintar(); } }, 'Asignar mesas'),
        h('button', { type: 'button', class: 'boton linea', onclick: () => { estado.editando = r; estado.color = r.color; estado.asignando = ''; repintar(); } }, 'Editar'),
        h('button', {
          type: 'button', class: 'boton linea',
          onclick: async () => {
            if (!window.confirm(`¿Borrar la reserva de ${r.nombre}?`)) return;
            try { datos.reservas = await api.borrarElemento(token, 'reservaMesa', r.id); repintar(); } catch (e) { falla(e); }
          }
        }, 'Borrar')));
  };

  const x = estado.editando;
  const muestras = x && h('div', { class: 'colores', role: 'radiogroup', 'aria-label': 'Color de la reserva' },
    h('button', { type: 'button', class: 'muestra' + (!estado.color ? ' activa' : ''), role: 'radio', 'aria-checked': String(!estado.color), onclick: e => { estado.color = ''; marcar(e.target); } }, 'Auto'),
    COLORES.map(c => h('button', { type: 'button', class: 'muestra' + (estado.color === c ? ' activa' : ''), role: 'radio', 'aria-checked': String(estado.color === c), 'aria-label': `Color ${c}`, style: `background:${c}`, onclick: e => { estado.color = c; marcar(e.target); } })));
  function marcar(boton) { boton.parentElement.querySelectorAll('.muestra').forEach(b => { b.classList.toggle('activa', b === boton); b.setAttribute('aria-checked', String(b === boton)); }); }

  const ficha = x !== null && formulario({
    boton: x.id ? 'Guardar la reserva' : 'Añadir la reserva', alFallar,
    enviar: async f => {
      const e = f.elements;
      await guardar({
        id: x.id || '', fecha: e.fecha.value, hora: e.hora.value, personas: e.personas.value, nombre: e.nombre.value, telefono: e.telefono.value,
        notas: e.notas.value, estado: e.estado.value, mesas: x.mesas || '', servicio: x.servicio || 'esperando',
        color: estado.color || (x.id ? x.color : '') || colorLibre(datos.reservas.filter(r => r.fecha === e.fecha.value))
      });
      estado.dia = e.fecha.value;
      estado.editando = null;
      repintar();
      return '';
    }
  },
  h('h3', {}, x.id ? 'Editar reserva' : 'Nueva reserva'),
  h('p', { class: 'nota' }, 'Copia aquí los datos del mensaje de WhatsApp del cliente.'),
  campo('Día', { name: 'fecha', type: 'date', value: x.fecha || estado.dia, required: true }),
  campo('Hora', { name: 'hora', type: 'time', step: '900', value: x.hora || '14:00', required: true }),
  campo('Personas', { name: 'personas', type: 'number', min: '1', max: '100', value: x.personas || '2', required: true }),
  campo('Nombre', { name: 'nombre', value: x.nombre || '', required: true, maxlength: '60' }),
  campo('Teléfono (opcional)', { name: 'telefono', value: x.telefono || '', maxlength: '25', type: 'tel' }),
  campo('Observaciones (opcional)', { name: 'notas', value: x.notas || '', maxlength: '200' }),
  h('div', { class: 'campo' }, 'Color de la reserva (en Auto se elige uno libre)', muestras),
  h('label', { class: 'campo' }, 'Estado', h('select', { name: 'estado' },
    [['confirmada', 'Confirmada'], ['pendiente', 'Pendiente de confirmar']].map(([v, n]) => h('option', { value: v, selected: v === (x.estado || 'confirmada') }, n)))),
  h('button', { type: 'button', class: 'boton linea', onclick: () => { estado.editando = null; repintar(); } }, 'Cancelar'));

  // Compartir: texto, imagen e impresión de cómo queda el día.
  const titulo = fechaLarga(estado.dia);
  const texto = () => textoDelDia(estado.dia, titulo, delDia.filter(r => r.servicio !== 'terminaron'), datos.mesas, datos.zonas);
  const modelo = () => ({
    titulo: `Reservas · ${titulo}`,
    lineas: delDia.filter(r => r.servicio !== 'terminaron').map(r => ({ color: color(r), texto: texto().split('\n').find(l => l.startsWith(r.hora + ' · ' + r.nombre)) || `${r.hora} ${r.nombre}` })),
    zonas: pestanas.filter(n => n !== TODAS).map(n => {
      const ms = mesasDeZona(datos, n);
      return {
        nombre: n === SIN_ZONA ? 'Sin zona' : n, uniones: unionesDe(n),
        mesas: ms.map(m => {
          const e = estadoMesa(m);
          return e.mitades ? { ...m, mitades: { a: e.mitades.a.color, b: e.mitades.b.color } } : { ...m, color: e.color, texto: e.texto };
        })
      };
    }).filter(z => z.mesas.length)
  });
  const compartir = h('div', { class: 'tarjeta compartir-reservas' },
    h('h3', {}, 'Imprimir o compartir el día'),
    h('div', { class: 'acciones' },
      h('button', {
        type: 'button', class: 'boton oro',
        onclick: () => {
          const m = modelo();
          imprimir(h('div', {}, h('h1', {}, m.titulo),
            pestanas.filter(n => n !== TODAS).map(n => mesasDeZona(datos, n).length ? h('section', {}, h('h2', {}, n === SIN_ZONA ? 'Sin zona' : n),
              plano({ mesas: mesasDeZona(datos, n), estado: estadoMesa, uniones: unionesDe(n), sinInteraccion: true })) : null),
            h('pre', {}, texto())));
        }
      }, 'Imprimir'),
      h('button', {
        type: 'button', class: 'boton oro',
        onclick: async () => { try { aviso.className = 'mensaje bien'; aviso.textContent = (await compartirImagen(modelo(), `reservas-${estado.dia}.png`)) || ''; } catch (e) { falla(e); } }
      }, 'Enviar el plano con las reservas'),
      h('button', { type: 'button', class: 'boton linea', onclick: () => enviarPorWhatsApp(texto()) }, 'Enviar solo el texto por WhatsApp')),
    h('p', { class: 'nota' }, 'El plano sale como imagen con las mesas de colores y la lista de reservas. En el móvil se abre el menú de compartir: elige WhatsApp y a la persona del equipo. En el ordenador se descarga la imagen para que la adjuntes.'));

  const total = vivas.reduce((s, r) => s + Number(r.personas), 0);
  const marca = h('span', { hidden: true });
  // Refresca el plano cada medio minuto para que el rojo aparezca solo, sin molestar si se está escribiendo.
  reloj = setInterval(() => {
    if (!marca.isConnected) { clearInterval(reloj); return; }
    if (estado.editando === null && !estado.asignando && !document.activeElement?.closest?.('form')) repintar();
  }, 30000);

  return [
    h('h2', {}, 'Reservas'), marca,
    h('div', { class: 'tarjeta barra-dia' },
      campo('Día', { type: 'date', value: estado.dia, onchange: e => { if (e.target.value) { estado.dia = e.target.value; estado.asignando = ''; repintar(); } } })),
    h('p', { class: 'nota' }, `${titulo} · ${delDia.length} reservas · ${total} personas por atender`),
    recordatorios(datos, ahora.iso),
    pedirResenas(datos, ahora.iso),
    panelReservasAjustes(datos, token, alFallar, repintar),
    barraZonas(pestanas, estado.zona, z => { estado.zona = z; repintar(); }),
    mapa, panelAsignar, aviso,
    ficha || h('button', { type: 'button', class: 'boton oro', onclick: () => { estado.editando = {}; estado.color = ''; repintar(); } }, 'Añadir una reserva'),
    delDia.length ? delDia.map(tarjeta) : h('p', { class: 'nota' }, 'No hay reservas ese día.'),
    delDia.length > 0 && compartir
  ];
}
