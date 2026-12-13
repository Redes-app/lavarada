/** Clientes con perfil: lista con buscador y filtros, envío de promociones y eventos (con cartel o foto), cumpleaños y obsequio. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { marca } from '../shared/marca.js';
import { botonAyuda } from './ayuda.js';
import { dividir } from '../shared/carta.js';
import { euros } from '../shared/formato.js';
import { crearXlsx } from '../shared/excelEscribir.js';
import { descargar } from '../shared/exportarCartas.js';
import { campo, casilla, formulario } from './formulario.js';
import { reducirFoto } from './fotos.js';
import { compartirTarjeta, vistaPrevia } from './tarjetaCumple.js';

const memoria = { pestana: 'clientes', texto: '', filtro: 'todos', orden: 'nombre', mensaje: '', estado: null, envio: null, resultado: '', enviados: new Set(), aviso: '' };
const PESTANAS = [['clientes', 'Clientes'], ['enviar', 'Enviar'], ['cumples', 'Cumpleaños y obsequio']];
const TIPOS = [['promocion', 'Promoción'], ['evento', 'Evento'], ['menu', 'Menú especial'], ['novedad', 'Novedad']];
const FILTROS = [['todos', 'Todos'], ['promos', 'Aceptan promociones'], ['mes', 'Cumplen este mes'], ['whatsapp', 'Con WhatsApp'], ['correo', 'Con correo']];
const ORDENES = [['nombre', 'Nombre'], ['nuevos', 'Más nuevos'], ['cumple', 'Próximo cumpleaños']];
const MAX_TEXTO = 400;

const TEXTO_CUMPLE = '¡Feliz cumpleaños, {nombre}! Todo el equipo de {local} te desea un gran día.';
const textoCumple = (plantilla, nombre, local) => String(plantilla || TEXTO_CUMPLE).split('{nombre}').join(nombre.split(' ')[0]).split('{local}').join(local);
const fecha = iso => iso.split('-').reverse().join('/');
const diasHasta = (iso, hoy) => Math.round((new Date(iso) - new Date(hoy)) / 86400000);
const edad = (nac, hoy) => Number(hoy.slice(0, 4)) - Number(nac.slice(0, 4));
const iniciales = nombre => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '?';
const precio = x => (x.precio === '' || x.precio == null || Number.isNaN(Number(x.precio)) ? '' : ' ' + euros(x.precio));

/** Cosas que ya están creadas en la app y se pueden enviar con un clic. */
function ideas(datos) {
  return [
    ...(datos.especiales || []).filter(x => x.visible !== 'no').map(x => ({ nombre: `Menú especial · ${x.nombre}`, tipo: 'menu', titulo: x.nombre, texto: [x.cuando, x.precio && `${x.precio} €`].filter(Boolean).join(' · '), enlace: '#esp-' + x.id })),
    ...(datos.novedades || []).map(x => ({ nombre: `${x.tipo || 'Novedad'} · ${x.titulo}`, tipo: /promo/i.test(x.tipo) ? 'promocion' : /evento/i.test(x.tipo) ? 'evento' : 'novedad', titulo: x.titulo, texto: x.texto || '', enlace: /promo/i.test(x.tipo) ? '#promociones' : '#novedades' }))
  ];
}

/** Platos y bebidas visibles, para elegirlos: cada uno con su categoría. */
function productos(datos) {
  const ok = x => x.agotado !== 'si' && x.visible !== 'no';
  return [
    ...(datos.platos || []).filter(ok).map(x => { const { seccion, grupo } = dividir(x.categoria); return { clave: 'p' + x.id, nombre: x.nombre, precio: precio(x), categoria: grupo || seccion || 'Carta', enlace: '#carta' }; }),
    ...(datos.bebidas || []).filter(ok).map(x => ({ clave: 'b' + x.id, nombre: x.nombre, precio: precio(x), categoria: x.categoria || 'Bebidas', enlace: '#bebidas' }))
  ];
}

/** Título, texto y enlace a partir de lo elegido (platos sueltos o categorías enteras). */
export function textoDeElegidos(lista, categorias, todos) {
  const nombres = [];
  for (const c of categorias) for (const x of todos.filter(y => y.categoria === c).slice(0, 5)) if (!nombres.includes(x)) nombres.push(x);
  for (const x of lista) if (!nombres.includes(x)) nombres.push(x);
  const unicos = [...new Set(nombres)];
  const titulo = categorias.length === 1 && unicos.length > 1 && unicos.every(x => x.categoria === categorias[0]) ? categorias[0] : unicos.length === 1 ? unicos[0].nombre : 'Esta semana en La Varada';
  let texto = 'Esta semana: ' + unicos.map(x => x.nombre + x.precio).join(', ') + '.';
  if (texto.length > MAX_TEXTO) texto = texto.slice(0, MAX_TEXTO - 1).replace(/[,;]?\s*\S*$/, '') + '…';
  return { titulo: titulo.slice(0, 60), texto, enlace: unicos.every(x => x.enlace === '#bebidas') ? '#bebidas' : '#carta' };
}

export function vistaClientes(datos, token, alFallar, repintar) {
  if (!datos.perfiles) return [h('h2', {}, 'Clientes'), h('p', { class: 'tarjeta' }, 'Para usarlo hay que actualizar antes Apps Script y ejecutar instalar.')];
  const a = datos.ajustes || {};
  const hoy = new Date().toISOString().slice(0, 10);
  const aviso = h('p', { class: 'mensaje bien', role: 'status' }, memoria.mensaje);
  memoria.mensaje = '';
  const falla = e => { alFallar?.(e); aviso.className = 'mensaje mal'; aviso.textContent = e.message; };

  if (!memoria.estado && memoria.pestana === 'enviar') api.estadoAvisos(token).then(r => { memoria.estado = r; repintar(); }).catch(() => { memoria.estado = { error: true, historial: [] }; });
  const est = memoria.estado || { historial: [] };
  const preparado = est.configurado === true;
  const conPromos = datos.perfiles.filter(x => x.promos);
  const envio = memoria.envio ||= { tipo: 'promocion', titulo: '', texto: '', enlace: '', foto: est.fotoPendiente || '' };
  if (!envio.foto && est.fotoPendiente) envio.foto = est.fotoPendiente;
  const textoWhatsApp = () => `${envio.titulo}\n${envio.texto}\n${location.origin}/${envio.enlace}\n${envio.foto ? `\nCartel: ${envio.foto}\n` : ''}\nSi no quieres recibir más avisos, responde BAJA.`;
  const resultado = h('p', { class: 'mensaje bien', role: 'status' }, memoria.resultado);
  memoria.resultado = '';

  const accionesCumple = x => [
    x.felicitar && h('a', { class: 'boton oro', href: x.felicitar, target: '_blank', rel: 'noopener' }, 'Felicitar por WhatsApp'),
    h('button', {
      type: 'button', class: 'boton linea',
      onclick: async () => { try { memoria.mensaje = await compartirTarjeta({ nombre: x.nombre, texto: textoCumple(a.cumpleTexto, x.nombre, marca.nombre), obsequio: x.obsequioVigente ? a.obsequioTexto : '' }); repintar(); } catch (e) { falla(e); } }
    }, 'Enviar tarjeta (imagen)'),
    x.obsequioVigente && h('button', {
      type: 'button', class: 'boton linea',
      onclick: async () => { try { datos.perfiles = await api.canjearObsequio(token, x.id); memoria.mensaje = 'Obsequio marcado como entregado.'; repintar(); } catch (e) { falla(e); } }
    }, 'Obsequio entregado')
  ];
  const estadoObsequio = x => [
    x.obsequioVigente && h('p', { class: 'aviso-tarjeta' }, `Obsequio vigente hasta el ${fecha(x.obsequioHasta)}: ${a.obsequioTexto || ''}`),
    x.obsequioCanjeado && h('p', { class: 'nota' }, 'Obsequio de este cumpleaños ya entregado.')
  ];

  /* ───────── Pestaña Clientes ───────── */
  const mes = hoy.slice(5, 7);
  const cumpleMes = x => x.proximo.slice(5, 7) === mes;
  const pasa = { todos: () => true, promos: x => x.promos, mes: cumpleMes, whatsapp: x => x.whatsappNum, correo: x => x.correo };
  const q = memoria.texto.trim().toLowerCase();
  const comparar = { nombre: (x, y) => x.nombre.localeCompare(y.nombre, 'es'), nuevos: (x, y) => String(y.creado).localeCompare(String(x.creado)), cumple: (x, y) => x.proximo.localeCompare(y.proximo) }[memoria.orden];
  const lista = datos.perfiles.filter(x => pasa[memoria.filtro](x) && (!q || `${x.nombre} ${x.pais} ${x.municipio} ${x.correo}`.toLowerCase().includes(q))).sort(comparar);

  const ficha = x => {
    const faltan = diasHasta(x.proximo, hoy);
    return h('article', { class: 'cliente' + (faltan === 0 ? ' cumple-hoy' : '') },
      h('div', { class: 'cliente-cabecera' },
        h('span', { class: 'avatar', 'aria-hidden': 'true' }, iniciales(x.nombre)),
        h('div', { class: 'cliente-datos' },
          h('strong', {}, x.nombre),
          h('p', { class: 'nota' }, `${x.pais}${x.municipio ? ' · ' + x.municipio : ''}`),
          h('p', { class: 'insignias' },
            x.promos && h('span', { class: 'etiqueta-promos' }, 'Acepta promociones'),
            faltan <= 14 && h('span', { class: 'insignia cumple' }, faltan === 0 ? '¡Cumple hoy!' : `Cumple en ${faltan} días`))),
        h('div', { class: 'contacto-rapido' },
          x.whatsappNum && h('a', { class: 'boton linea', href: `https://wa.me/${x.whatsappNum}`, target: '_blank', rel: 'noopener', 'aria-label': `WhatsApp a ${x.nombre}` }, 'WhatsApp'),
          x.correo && h('a', { class: 'boton linea', href: `mailto:${x.correo}`, 'aria-label': `Correo a ${x.nombre}` }, 'Correo'))),
      h('details', { class: 'plegable' }, h('summary', {}, 'Ver más'),
        h('p', {}, faltan === 0 ? `¡Cumple ${edad(x.nacimiento, hoy)} años hoy!` : `Cumple el ${x.proximo.slice(8)}/${x.proximo.slice(5, 7)} (en ${faltan} días)`),
        h('p', { class: 'nota' }, [x.whatsapp && `WhatsApp ${x.whatsapp}`, x.correo].filter(Boolean).join(' · ') || 'Sin datos de contacto.'),
        h('p', { class: 'nota' }, `Perfil creado el ${fecha(String(x.creado).slice(0, 10))}.`),
        estadoObsequio(x),
        h('div', { class: 'acciones' },
          accionesCumple(x),
          x.promos && h('button', {
            type: 'button', class: 'boton linea',
            onclick: async () => { if (!window.confirm(`¿Quitar a ${x.nombre} de las promociones?`)) return; try { datos.perfiles = await api.quitarPromos(token, x.id); memoria.estado = null; repintar(); } catch (e) { falla(e); } }
          }, 'Quitar de promociones'),
          h('button', {
            type: 'button', class: 'boton linea',
            onclick: async () => {
              if (!window.confirm(`¿Borrar el perfil de ${x.nombre}?`)) return;
              try { datos.perfiles = await api.borrarPerfilEquipo(token, x.id); repintar(); } catch (e) { falla(e); }
            }
          }, 'Borrar perfil'))));
  };

  const excel = () => descargar(crearXlsx([{ nombre: 'Clientes', filas: [
    ['Nombre', 'País', 'Municipio', 'WhatsApp', 'Correo', 'Nacimiento', 'Acepta promociones', 'Perfil creado'],
    ...lista.map(x => [x.nombre, x.pais, x.municipio, x.whatsapp || '', x.correo || '', x.nacimiento, x.promos ? 'sí' : 'no', String(x.creado).slice(0, 10)])
  ] }]), 'La Varada - clientes');

  const selector = (etiqueta, opciones, clave) => h('label', { class: 'campo' }, etiqueta,
    h('select', { onchange: e => { memoria[clave] = e.target.value; repintar(); } }, opciones.map(([v, n]) => h('option', { value: v, selected: v === memoria[clave] }, n))));

  const pestanaClientes = () => [
    h('p', { class: 'nota' }, `${datos.perfiles.length} perfiles · ${conPromos.length} aceptan promociones · ${datos.perfiles.filter(cumpleMes).length} cumplen años este mes.`),
    h('label', { class: 'campo buscador-admin' }, 'Buscar por nombre, país, municipio o correo', h('input', {
      type: 'search', value: memoria.texto,
      oninput: e => { memoria.texto = e.target.value; const pos = e.target.selectionStart; repintar(); const n = document.querySelector('.buscador-admin input'); n?.focus(); n?.setSelectionRange(pos, pos); }
    })),
    h('div', { class: 'filtros-clientes' }, selector('Mostrar', FILTROS, 'filtro'), selector('Ordenar por', ORDENES, 'orden')),
    h('div', { class: 'acciones' },
      h('span', { class: 'nota' }, `${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}`),
      lista.length > 0 && h('button', { type: 'button', class: 'boton linea', onclick: excel }, 'Descargar en Excel')),
    lista.length ? lista.map(ficha) : h('p', { class: 'nota' }, q || memoria.filtro !== 'todos' ? 'Ningún cliente coincide.' : 'Todavía no hay perfiles.')
  ];

  /* ───────── Pestaña Enviar ───────── */
  const todos = productos(datos);
  const categorias = [...new Set(todos.map(x => x.categoria))];
  const elegir = () => {
    const filas = [];
    const buscar = h('input', {
      type: 'search', placeholder: 'Buscar plato, bebida o categoría',
      oninput: e => { const t = e.target.value.trim().toLowerCase(); for (const f of filas) f.nodo.hidden = !!t && !f.texto.includes(t); }
    });
    const caja = (clave, texto, grupo) => {
      const nodo = casilla(texto, { value: clave, 'data-grupo': grupo });
      filas.push({ nodo, texto: texto.toLowerCase() });
      return nodo;
    };
    const lista = h('div', { class: 'elegir-lista' },
      categorias.map(c => h('div', { class: 'elegir-categoria' },
        caja('c:' + c, `Toda la categoría: ${c}`, 'c'),
        todos.filter(x => x.categoria === c).map(x => caja(x.clave, `${x.nombre}${x.precio}`, 'x')))));
    return h('details', { class: 'plegable' }, h('summary', {}, 'Elegir platos o categorías de la carta'),
      h('p', { class: 'nota' }, 'Marca lo que quieras anunciar. Se rellenan solos el título, el texto y el enlace; luego puedes cambiarlos.'),
      buscar, lista,
      h('button', {
        type: 'button', class: 'boton linea', onclick: e => {
          const marcados = [...e.target.closest('details').querySelectorAll('input:checked')].map(i => i.value);
          const cats = marcados.filter(v => v.startsWith('c:')).map(v => v.slice(2));
          const sueltos = todos.filter(x => marcados.includes(x.clave));
          if (!cats.length && !sueltos.length) { aviso.className = 'mensaje mal'; aviso.textContent = 'Marca al menos un plato o una categoría.'; return; }
          Object.assign(envio, { tipo: 'novedad', ...textoDeElegidos(sueltos, cats, todos) });
          repintar();
        }
      }, 'Usar lo elegido'));
  };

  const cartel = () => {
    const entrada = h('input', {
      type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Subir un cartel o una foto',
      onchange: async e => {
        const archivo = e.target.files[0];
        if (!archivo) return;
        aviso.className = 'mensaje'; aviso.textContent = 'Subiendo la foto…';
        try {
          const r = await api.subirFotoAviso(token, (await reducirFoto(archivo)).split(',')[1]);
          envio.foto = r.foto; memoria.estado = null; repintar();
        } catch (error) { falla(error); }
      }
    });
    return h('div', { class: 'cartel' },
      h('p', { class: 'nota' }, 'Cartel o foto (opcional). Sale en el correo y en la notificación; por WhatsApp va el enlace.'),
      envio.foto && h('img', { src: envio.foto, alt: 'Cartel de la comunicación', class: 'cartel-vista' }),
      h('div', { class: 'acciones' },
        h('button', { type: 'button', class: 'boton linea', onclick: () => entrada.click() }, envio.foto ? 'Cambiar la foto' : 'Subir cartel o foto'),
        envio.foto && h('button', {
          type: 'button', class: 'boton linea',
          onclick: async () => { try { await api.quitarFotoAviso(token); envio.foto = ''; memoria.estado = null; repintar(); } catch (error) { falla(error); } }
        }, 'Quitar la foto')),
      entrada);
  };

  const comunicar = formulario({
    boton: 'Enviar ahora', alFallar,
    enviar: async f => {
      const e = f.elements;
      const canales = { notificacion: e.cNotificacion.checked, correo: e.cCorreo.checked };
      const publicar = e.cPublicar.checked;
      if (!canales.notificacion && !canales.correo && !publicar) throw new Error('Elige dónde enviarlo: notificación, correo o dentro de la app. Para WhatsApp usa la lista de abajo.');
      const destino = [canales.notificacion && `${est.suscritos || 0} móviles`, canales.correo && `${Math.min(est.conCorreo || 0, est.cuotaCorreo || 0)} correos`].filter(Boolean).join(' y ');
      if (!window.confirm(`Se enviará «${e.titulo.value}» a ${destino || 'nadie por móvil ni correo'}${publicar ? ' y se publicará en la app' : ''}. Solo reciben móvil y correo quienes lo han aceptado. ¿Seguir?`)) return '';
      if (publicar) {
        const tipoApp = { promocion: 'Promoción', evento: 'Evento' }[e.tipo.value] || 'Novedad';
        await api.guardarElemento(token, 'novedad', { tipo: tipoApp, titulo: e.titulo.value, texto: e.texto.value, hasta: e.hastaApp.value, visible: 'si' });
      }
      if (!canales.notificacion && !canales.correo) { memoria.resultado = 'Publicado en la app.'; memoria.envio = null; repintar(); return ''; }
      const r = await api.enviarAviso(token, { tipo: e.tipo.value, titulo: e.titulo.value, texto: e.texto.value, enlace: e.enlace.value, foto: envio.foto, urlApp: location.origin + '/', canales });
      memoria.estado = r.estado;
      memoria.resultado = `Enviado: ${r.notificaciones} notificaciones y ${r.correos} correos.` + (r.sinCorreo ? ` ${r.sinCorreo} correos no salieron (límite diario de Google o error): inténtalo mañana.` : '') + (r.caducadas ? ` ${r.caducadas} móviles ya no existían y se han quitado.` : '');
      memoria.envio = null;
      memoria.enviados = new Set();
      repintar();
      return '';
    }
  },
  h('h3', {}, 'Enviar una comunicación'),
  h('p', { class: 'nota' }, 'Solo cosas del bar: promociones, eventos, menús especiales y novedades. Solo llega a quien lo ha aceptado.'),
  h('label', { class: 'campo' }, 'Usar algo que ya has creado (opcional)', h('select', {
    onchange: e => {
      const i = ideas(datos)[Number(e.target.value)];
      if (!i) return;
      Object.assign(envio, { tipo: i.tipo, titulo: i.titulo, texto: i.texto, enlace: i.enlace });
      repintar();
    }
  }, h('option', { value: '' }, '— elegir —'), ideas(datos).map((x, i) => h('option', { value: String(i) }, x.nombre)))),
  elegir(),
  h('label', { class: 'campo' }, 'Qué es', h('select', { name: 'tipo', onchange: e => { envio.tipo = e.target.value; } }, TIPOS.map(([v, n]) => h('option', { value: v, selected: v === envio.tipo }, n)))),
  campo('Título (se ve en la notificación)', { name: 'titulo', required: true, maxlength: '60', value: envio.titulo, oninput: e => { envio.titulo = e.target.value; } }),
  h('label', { class: 'campo' }, 'Texto (corto y claro)', h('textarea', { name: 'texto', required: true, maxlength: String(MAX_TEXTO), rows: 4, oninput: e => { envio.texto = e.target.value; } }, envio.texto)),
  h('input', { type: 'hidden', name: 'enlace', value: envio.enlace }),
  cartel(),
  h('fieldset', { class: 'canales' }, h('legend', {}, 'Enviar por'),
    casilla(`Notificación en el móvil (${est.suscritos ?? '…'} móviles)${est.configurado === false ? ' · sin preparar' : ''}`, { name: 'cNotificacion', checked: preparado, disabled: est.configurado === false }),
    casilla(`Correo (${est.conCorreo ?? '…'} clientes · hoy puedes enviar ${est.cuotaCorreo ?? '…'})`, { name: 'cCorreo', checked: true }),
    casilla('Publicarlo también dentro de la app (Novedades y tarjeta)', { name: 'cPublicar', checked: true })),
  campo('Se ve en la app hasta el día (opcional)', { name: 'hastaApp', type: 'date' }),
  est.configurado === false && h('p', { class: 'nota' }, 'Para las notificaciones en el móvil hay que prepararlas una vez: Panel › Propietaria › Notificaciones.'),
  h('p', { class: 'nota' }, 'WhatsApp: usa la lista de más abajo; se abre el mensaje ya escrito para cada cliente.'));

  const cola = datos.perfiles.filter(x => x.promos && x.whatsappNum);
  const colaWhatsApp = h('div', { class: 'tarjeta' },
    h('h3', {}, `Enviar por WhatsApp (${cola.length})`),
    h('p', { class: 'nota' }, 'Escribe arriba el título y el texto. Después pulsa «Enviar» en cada cliente: se abre WhatsApp con el mensaje listo y queda marcado ✓. Solo aparecen los que aceptan promociones.'),
    cola.length > 1 && h('details', { class: 'plegable' }, h('summary', {}, 'Enviar a todos de una vez (lista de difusión)'),
      h('p', { class: 'nota' }, '1) Descarga los contactos y ábrelos en tu móvil para guardarlos en la agenda. 2) En WhatsApp: Chats › Listas de difusión › Nueva lista, y elige a esos clientes. 3) Copia el mensaje y envíalo a la lista. Solo lo recibe quien te tenga en su agenda.'),
      h('div', { class: 'acciones' },
        h('button', { type: 'button', class: 'boton linea', onclick: () => {
          const vcf = cola.map(x => `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${x.nombre} (cliente)\r\nN:${x.nombre} (cliente);;;;\r\nTEL;TYPE=CELL:+${x.whatsappNum}\r\nEND:VCARD`).join('\r\n');
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }));
          a.download = 'contactos-clientes.vcf';
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } }, 'Descargar contactos'),
        h('button', { type: 'button', class: 'boton linea', onclick: async e => {
          if (!envio.titulo.trim() || !envio.texto.trim()) { aviso.className = 'mensaje mal'; aviso.textContent = 'Escribe antes el título y el texto en «Enviar una comunicación».'; scrollTo(0, 0); return; }
          try { await navigator.clipboard.writeText(textoWhatsApp()); e.target.textContent = 'Mensaje copiado ✓'; } catch { e.target.textContent = 'No se pudo copiar'; }
        } }, 'Copiar el mensaje'))),
    cola.length ? cola.map(x => h('div', { class: 'cola-fila' },
      h('span', { class: 'cola-nombre' }, (memoria.enviados.has(x.id) ? '✓ ' : '') + x.nombre),
      h('button', {
        type: 'button', class: 'boton linea', 'aria-label': `Enviar por WhatsApp a ${x.nombre}`,
        onclick: () => {
          if (!envio.titulo.trim() || !envio.texto.trim()) { aviso.className = 'mensaje mal'; aviso.textContent = 'Escribe antes el título y el texto en «Enviar una comunicación».'; scrollTo(0, 0); return; }
          window.open(`https://wa.me/${x.whatsappNum}?text=${encodeURIComponent(textoWhatsApp())}`, '_blank', 'noopener');
          memoria.enviados.add(x.id);
          repintar();
        }
      }, memoria.enviados.has(x.id) ? 'Enviar otra vez' : 'Enviar'))) : h('p', { class: 'nota' }, 'Ningún cliente con WhatsApp ha aceptado promociones todavía.'));

  const historial = est.historial?.length ? h('details', { class: 'plegable' }, h('summary', {}, `Historial de envíos (${est.historial.length})`),
    est.historial.map(x => h('div', { class: 'historial-fila' },
      x.foto && h('img', { src: x.foto, alt: '', class: 'historial-foto' }),
      h('p', { class: 'nota' }, `${x.fecha} · ${x.titulo} · ${x.notificaciones} notificaciones, ${x.correos} correos`)))) : null;

  const pestanaEnviar = () => [h('p', { class: 'nota' }, `${conPromos.length} clientes con perfil han aceptado recibir promociones; además llegan a quienes aceptaron los avisos en su móvil.`), comunicar, resultado, colaWhatsApp, historial];

  /* ───────── Pestaña Cumpleaños y obsequio ───────── */
  const proximos = datos.perfiles.filter(x => diasHasta(x.proximo, hoy) <= 30 || x.obsequioVigente).sort((x, y) => x.proximo.localeCompare(y.proximo));
  const previa = h('div', {});
  let esperaPrevia = 0;
  const pintarPrevia = () => {
    clearTimeout(esperaPrevia);
    esperaPrevia = setTimeout(async () => {
      previa.replaceChildren(await vistaPrevia({ nombre: 'Nombre del cliente', texto: textoCumple(memoria.cumpleBorrador ?? a.cumpleTexto, 'Nombre del cliente', marca.nombre), obsequio: a.obsequioActivo !== 'no' ? a.obsequioTexto : '' }));
    }, 300);
  };
  pintarPrevia();
  const config = formulario({
    boton: 'Guardar el obsequio', alFallar,
    enviar: async f => {
      const e = f.elements;
      datos.ajustes = await api.guardarObsequio(token, { obsequioTexto: e.obsequioTexto.value, obsequioDias: e.obsequioDias.value, obsequioActivo: e.obsequioActivo.checked ? 'si' : 'no', obsequioAntelacion: e.obsequioAntelacion.value, cumpleTexto: e.cumpleTexto.value });
      memoria.mensaje = 'Obsequio guardado.';
      repintar();
      return '';
    }
  },
  h('h3', {}, 'Obsequio de cumpleaños'),
  h('p', { class: 'nota' }, 'Lo ven los clientes en su perfil y en su tarjeta, desde el día de su cumpleaños. Solo lo tienen quienes crearon su perfil con la antelación que pongas abajo, y una vez por cumpleaños.'),
  campo('Obsequio (por ejemplo: Un postre de cortesía)', { name: 'obsequioTexto', value: a.obsequioTexto || '', maxlength: '100' }),
  campo('Días para recogerlo', { name: 'obsequioDias', type: 'number', min: '1', max: '60', value: a.obsequioDias || '15', required: true }),
  campo('Días de antigüedad del perfil para tener obsequio (0 = desde el primer día)', { name: 'obsequioAntelacion', type: 'number', min: '0', max: '30', value: a.obsequioAntelacion ?? '7', required: true }),
  casilla('Dar obsequio de cumpleaños', { name: 'obsequioActivo', checked: a.obsequioActivo !== 'no' }),
  h('h3', {}, 'Mensaje y tarjeta de felicitación'),
  h('p', { class: 'nota' }, 'Escribe el mensaje. Usa {nombre} para el nombre del cliente y {local} para el nombre del local. Sale en la tarjeta, en el WhatsApp y en el correo.'),
  h('label', { class: 'campo' }, 'Mensaje', h('textarea', { name: 'cumpleTexto', rows: 3, maxlength: '300', oninput: e => { memoria.cumpleBorrador = e.target.value; pintarPrevia(); } }, a.cumpleTexto || TEXTO_CUMPLE)),
  previa);

  const pestanaCumples = () => [
    h('p', { class: 'nota' }, 'Cada mañana, sobre las 9:00, te llega un correo con los cumpleaños del día.'),
    config,
    h('h3', {}, 'Próximos 30 días'),
    proximos.length ? proximos.map(x => {
      const faltan = diasHasta(x.proximo, hoy);
      return h('article', { class: 'elemento' + (faltan === 0 ? ' cumple-hoy' : '') },
        h('div', {}, h('strong', {}, x.nombre),
          h('p', {}, faltan === 0 ? `¡Cumple ${edad(x.nacimiento, hoy)} años hoy!` : faltan > 0 ? `Cumple el ${x.proximo.slice(8)}/${x.proximo.slice(5, 7)} (en ${faltan} días)` : 'Ya ha cumplido este año.'),
          estadoObsequio(x)),
        h('div', { class: 'acciones' }, accionesCumple(x)));
    }) : h('p', { class: 'nota' }, 'Nadie cumple años en los próximos 30 días.')
  ];

  const contenido = { clientes: pestanaClientes, enviar: pestanaEnviar, cumples: pestanaCumples }[memoria.pestana]();
  return [
    h('h2', {}, 'Clientes'),
    h('div', { class: 'pestanas', role: 'tablist' }, PESTANAS.map(([v, n]) => h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(v === memoria.pestana), class: 'boton ' + (v === memoria.pestana ? 'oro' : 'linea'),
      onclick: () => { memoria.pestana = v; repintar(); }
    }, n))),
    botonAyuda('clientes.' + memoria.pestana),
    aviso,
    contenido
  ];
}
