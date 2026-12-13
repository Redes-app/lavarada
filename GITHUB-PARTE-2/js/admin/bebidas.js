/** Productos de una sección de barra (bebidas, cafetería, bocadillos, desayunos…): a mano o desde Excel, con fotos y ocultar. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { notasCategoria } from './notasCategoria.js';
import { euros } from '../shared/formato.js';
import { campo, casilla } from './formulario.js';
import { vistaColeccion } from './coleccion.js';
import { panelImportarBebidas } from './importarBebidas.js';
import { selectorFoto } from './fotos.js';
import { agruparBebidas, deSeccion } from '../shared/bebidas.js';
import { excelDeSeccion, descargar } from '../shared/exportarCartas.js';

const TIPOS = ['Tinto', 'Blanco', 'Rosado', 'Espumoso', 'Dulce'];
const CATEGORIAS = {
  bebidas: ['Refrescos', 'Cervezas', 'Vinos', 'Cócteles', 'Licores'],
  cafeteria: ['Cafés', 'Infusiones', 'Tostadas', 'Bollería'],
  desayunos: ['Desayunos', 'Tostadas', 'Bollería'],
  bocadillos: ['Bocadillos fríos', 'Bocadillos calientes', 'Sándwiches']
};
let aviso = '';

/** Foto de una categoría: es la que sale en su fila dentro de la sección. */
function fotoCategoria(g, seccion, todos, token, alFallar, repintar) {
  const previa = (todos.categoriasBarra || []).find(c => c.seccion === seccion.id && c.nombre.toLowerCase() === g.categoria.toLowerCase());
  const selector = selectorFoto(previa?.foto || '', true, { etiqueta: 'Foto de la categoría' });
  return h('details', { class: 'foto-categoria' }, h('summary', {}, previa?.foto ? 'Cambiar foto de la categoría' : 'Foto de la categoría'),
    selector.nodo,
    h('button', {
      type: 'button', class: 'boton oro',
      onclick: async e => {
        e.target.disabled = true;
        try {
          const v = await selector.valor();
          if (!v.fotoNueva) throw new Error('Elige una foto.');
          todos.categoriasBarra = await api.guardarElemento(token, 'catbarra', { seccion: seccion.id, nombre: g.categoria, ...v });
          aviso = `Foto de «${g.categoria}» guardada.`;
          repintar();
        } catch (x) { e.target.disabled = false; alFallar?.(x); }
      }
    }, 'Guardar foto'),
    previa && h('button', {
      type: 'button', class: 'quitar',
      onclick: async e => {
        e.target.disabled = true;
        try {
          todos.categoriasBarra = await api.borrarElemento(token, 'catbarra', previa.id);
          aviso = `Foto de «${g.categoria}» quitada.`;
          repintar();
        } catch (x) { e.target.disabled = false; alFallar?.(x); }
      }
    }, 'Quitar la foto de la categoría'));
}

/** Pasar una categoría entera a otra sección (por ejemplo los bocadillos que están en Cafetería). */
function moverCategoria(g, cfg, todos, token, alFallar, repintar) {
  const otras = (todos.secciones || []).filter(s => s.tipo === 'barra' && s.id !== cfg.id);
  if (!otras.length) return null;
  const destino = h('select', { 'aria-label': `Mover «${g.categoria}» a` }, otras.map(s => h('option', { value: s.id }, s.nombre)));
  return h('details', { class: 'foto-categoria' }, h('summary', {}, 'Mover a otra sección'),
    h('label', { class: 'campo' }, `Mover «${g.categoria}» a`, destino),
    h('button', {
      type: 'button', class: 'boton oro',
      onclick: async e => {
        e.target.disabled = true;
        try {
          todos.bebidas = await api.moverBebidas(token, g.bebidas.map(b => b.id), destino.value, g.categoria, cfg.id);
          todos.categoriasBarra = (await api.obtenerAdmin(token))?.categoriasBarra || todos.categoriasBarra;
          aviso = `«${g.categoria}» ahora está en «${otras.find(s => s.id === destino.value).nombre}».`;
          repintar();
        } catch (x) { e.target.disabled = false; alFallar?.(x); }
      }
    }, 'Mover'));
}

/** Categoría con la que se abre el formulario de producto nuevo («Añadir producto en…»). */
const desplegadas = new Set();
const plegableBarra = (clave, resumen, ...contenido) => h('details', {
  class: 'plegable', open: desplegadas.has(clave),
  ontoggle: e => { if (e.target.open) desplegadas.add(clave); else desplegadas.delete(clave); }
}, h('summary', {}, resumen), ...contenido);
let preparada = '';

export function vistaBarraAdmin(cfg, todos, token, alFallar, repintar) {
  const seccion = cfg.id;
  const esBebida = seccion === 'bebidas';
  // La lista de la pantalla solo ve su sección; lo que se guarda vuelve completo y se reparte solo.
  const datos = { get bebidas() { return deSeccion(todos.bebidas, seccion); }, set bebidas(v) { todos.bebidas = v; } };

  const falla = e => { alFallar?.(e); };
  const cambiar = async (ids, visible, mensaje) => {
    try { datos.bebidas = await api.visibilidadBebidas(token, ids, visible); aviso = mensaje; repintar(); } catch (e) { falla(e); }
  };

  /** Guarda el orden de la sección: las categorías en el orden dado y los productos de cada una en el suyo. */
  const guardarOrden = async grupos => {
    const orden = {};
    let n = 0;
    grupos.forEach(g => g.bebidas.forEach(b => { orden[b.id] = ++n; }));
    datos.bebidas = await api.ordenarBebidas(token, orden);
  };
  const flechas = (nombre, mover) => h('span', { class: 'flechas' }, [[-1, '↑', 'Subir'], [1, '↓', 'Bajar']].map(([sentido, simbolo, verbo]) =>
    h('button', {
      type: 'button', class: 'flecha', 'aria-label': `${verbo} ${nombre}`,
      onclick: async e => {
        e.target.disabled = true;
        try {
          const hecho = await mover(sentido);
          aviso = hecho ? 'Orden guardado. Ya lo ven los clientes.' : `«${nombre}» ya está ${sentido < 0 ? 'el primero' : 'el último'}.`;
          repintar();
        } catch (x) { e.target.disabled = false; falla(x); }
      }
    }, simbolo)));
  const moverEn = (lista, i, sentido) => {
    const j = i + sentido;
    if (j < 0 || j >= lista.length) return false;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    return true;
  };

  const vaciar = h('details', { class: 'tarjeta' },
    h('summary', {}, `Vaciar ${cfg.nombre.toLowerCase()}`),
    h('p', { class: 'nota' }, `Borra todo lo de «${cfg.nombre}» para empezar de cero. No se puede deshacer. Si solo quieres que no se vean, usa «Ocultar» en cada categoría.`),
    campo('Escribe BORRAR para confirmar', { name: 'confirmar', autocomplete: 'off' }),
    h('button', {
      type: 'button', class: 'quitar',
      onclick: async e => {
        const caja = e.target.parentNode.querySelector('[name=confirmar]');
        if (caja.value !== 'BORRAR') { alFallar?.(new Error('Escribe BORRAR para confirmar.')); caja.focus(); return; }
        e.target.disabled = true;
        try { datos.bebidas = await api.vaciarBebidas(token, caja.value, seccion); aviso = `Se ha borrado todo lo de «${cfg.nombre}».`; repintar(); } catch (x) { e.target.disabled = false; falla(x); }
      }
    }, 'Borrar todo'));

  /** Borrar una categoría entera con sus productos (se pide confirmación). */
  const borrarCategoria = (g, ids) => h('details', { class: 'foto-categoria' }, h('summary', {}, 'Borrar la categoría'),
    h('p', { class: 'nota' }, `Se borran «${g.categoria}» y sus ${ids.length} productos. No se puede deshacer. Si solo quieres que no se vea, usa «Ocultar».`),
    h('button', {
      type: 'button', class: 'quitar',
      onclick: async e => {
        e.target.disabled = true;
        try {
          datos.bebidas = await api.borrarVariosBebidas(token, ids, seccion, g.categoria);
          todos.categoriasBarra = (todos.categoriasBarra || []).filter(c => !(c.seccion === seccion && c.nombre.toLowerCase() === g.categoria.toLowerCase()));
          aviso = `«${g.categoria}» borrada.`;
          repintar();
        } catch (x) { e.target.disabled = false; falla(x); }
      }
    }, 'Sí, borrar la categoría'));

  /** Ayuda para sacar de aquí los bocadillos que se subieron en otra sección: un solo botón. */
  const avisoBocadillos = () => {
    const destino = (todos.secciones || []).find(s => s.id === 'bocadillos' && s.tipo === 'barra');
    if (!destino || seccion === 'bocadillos') return null;
    const grupos = agruparBebidas(datos.bebidas).filter(g => /bocadill|s[aá]ndwich|montadit|hamburgues/i.test(g.categoria));
    if (!grupos.length) return null;
    return h('section', { class: 'tarjeta' }, h('h3', {}, 'Bocadillos en «' + cfg.nombre + '»'),
      h('p', { class: 'nota' }, `Aquí hay ${grupos.map(g => '«' + g.categoria + '»').join(', ')}. Pasa estas categorías a «${destino.nombre}» para que tengan su propio icono en la portada.`),
      h('button', {
        type: 'button', class: 'boton oro',
        onclick: async e => {
          e.target.disabled = true;
          try {
            for (const g of grupos) todos.bebidas = await api.moverBebidas(token, g.bebidas.map(b => b.id), destino.id, g.categoria, seccion);
            todos.categoriasBarra = (await api.obtenerAdmin(token))?.categoriasBarra || todos.categoriasBarra;
            aviso = `Pasado a «${destino.nombre}».`;
            repintar();
          } catch (x) { e.target.disabled = false; falla(x); }
        }
      }, `Pasar a «${destino.nombre}»`));
  };

  return vistaColeccion({
    tipo: 'bebida', lista: 'bebidas', titulo: cfg.nombre, singular: 'producto', nuevo: 'Nuevo producto', anadir: esBebida ? 'Añadir bebida o vino' : 'Añadir producto',
    ayuda: `Es la carta «${cfg.nombre}» de la app. Cada producto puede llevar su foto y cada categoría la suya. ` + (esBebida ? 'Para los vinos puedes poner precio de copa y de botella, tipo y D.O. ' : '') + 'Crea categorías nuevas (por ejemplo Postres) escribiendo su nombre al añadir el primer producto. Lo que ocultes no lo ve el cliente.',
    alAnadir: () => { preparada = ''; },
    nombre: x => x.nombre,
    detalle: x => [x.precioCopa && `Copa ${euros(x.precioCopa)}`, x.precio && `${x.precioCopa || x.tipo ? 'Botella ' : ''}${euros(x.precio)}`, [x.tipo, x.origen].filter(Boolean).join(' '), x.agotado === 'si' && 'Agotada'].filter(Boolean).join(' · '),
    campos: x => {
      const lista = h('datalist', { id: 'categorias-' + seccion }, [...new Set([...(CATEGORIAS[seccion] || []), ...datos.bebidas.map(b => b.categoria)])].map(c => h('option', { value: c })));
      return [
        h('label', { class: 'campo' }, 'Categoría (por ejemplo Refrescos, Cafés…)', h('input', { name: 'categoria', value: x.categoria ?? preparada, required: true, maxlength: '40', list: 'categorias-' + seccion }), lista),
        campo('Nombre', { name: 'nombre', value: x.nombre, required: true, maxlength: '80' }),
        campo('Descripción (opcional)', { name: 'descripcion', type: 'textarea', value: x.descripcion, maxlength: '160' }),
        campo(esBebida ? 'Precio en € (botella en los vinos)' : 'Precio en €', { name: 'precio', value: x.precio || '', inputmode: 'decimal', maxlength: '8' }),
        ...(esBebida ? [
          campo('Precio de la copa en € (solo vinos, opcional)', { name: 'precioCopa', value: x.precioCopa || '', inputmode: 'decimal', maxlength: '8' }),
          h('label', { class: 'campo' }, 'Tipo de vino (opcional)', h('select', { name: 'tipo' },
            h('option', { value: '' }, 'No es vino / sin indicar'), TIPOS.map(o => h('option', { value: o, selected: o === x.tipo }, o)))),
          campo('Denominación de origen (opcional, por ejemplo Penedès)', { name: 'origen', value: x.origen || '', maxlength: '60' })
        ] : []),
        campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: x.orden || '100', min: '1', max: '999' })
      ];
    },
    extra: x => {
      const agotado = h('input', { type: 'checkbox', name: 'agotado', checked: x.agotado === 'si' });
      return { nodo: h('label', { class: 'casilla' }, agotado, 'Agotado ahora mismo'), valor: () => ({ agotado: agotado.checked ? 'si' : 'no', seccion }), vigilar: () => {} };
    },
    encima: nuevo => h('button', {
      type: 'button', class: 'boton oro',
      onclick: () => { preparada = ''; nuevo(); setTimeout(() => document.querySelector('[name=categoria]')?.focus(), 0); }
    }, '+ Crear categoría nueva (por ejemplo Postres)'),
    cabecera: lista => [
      aviso && h('p', { class: 'mensaje bien', role: 'status' }, (() => { const m = aviso; aviso = ''; return m; })()),
      avisoBocadillos(),
      h('button', { type: 'button', class: 'boton linea', onclick: () => descargar(excelDeSeccion(todos, cfg), cfg.nombre) }, `Descargar «${cfg.nombre}» en Excel`),
      panelImportarBebidas(token, alFallar, seccion, cfg.nombre, (nueva, mensaje) => { datos.bebidas = nueva; aviso = mensaje; repintar(); }),
      vaciar,
      lista.length > 0 && h('p', { class: 'nota' }, `${lista.length} productos. Ordena categorías y productos con las flechas, y oculta o muestra lo que quieras.`)
    ],
    listado: (lista, fila, nuevo) => [
      agruparBebidas(lista).map(g => {
        const ids = g.bebidas.map(b => b.id);
        const todasOcultas = g.bebidas.every(b => b.visible !== 'si');
        return h('section', { class: 'bloque-bebidas' },
          h('div', { class: 'encabezado-orden' }, h('h3', { class: 'seccion-carta' }, `${g.categoria} (${g.bebidas.length})`),
            flechas(g.categoria, async sentido => {
              const grupos = agruparBebidas(datos.bebidas);
              if (!moverEn(grupos, grupos.findIndex(x => x.categoria === g.categoria), sentido)) return false;
              await guardarOrden(grupos);
              return true;
            }),
            h('button', {
              type: 'button', class: 'boton linea pequeno',
              onclick: () => cambiar(ids, todasOcultas ? 'si' : 'no', todasOcultas ? `«${g.categoria}» vuelve a verse.` : `«${g.categoria}» ya no se ve en la app.`)
            }, todasOcultas ? 'Mostrar' : 'Ocultar')),
          notasCategoria(todos, token, cfg.id + '|' + g.categoria, g.categoria, alFallar),
          plegableBarra(seccion + '/' + g.categoria, 'Ver y editar los productos',
          fotoCategoria(g, cfg, todos, token, alFallar, repintar),
          moverCategoria(g, cfg, todos, token, alFallar, repintar),
          borrarCategoria(g, ids),
          g.bebidas.map((b, i) => fila(b, h('span', { class: 'acciones-fila' },
            flechas(b.nombre, async sentido => {
              const grupos = agruparBebidas(datos.bebidas);
              const grupo = grupos.find(x => x.categoria === g.categoria);
              if (!moverEn(grupo.bebidas, grupo.bebidas.findIndex(x => x.id === b.id), sentido)) return false;
              await guardarOrden(grupos);
              return true;
            }),
            h('button', {
              type: 'button', class: 'boton linea',
              onclick: () => cambiar([b.id], b.visible === 'si' ? 'no' : 'si', b.visible === 'si' ? `«${b.nombre}» oculto.` : `«${b.nombre}» visible.`)
            }, b.visible === 'si' ? 'Ocultar' : 'Mostrar')))),
          h('button', { type: 'button', class: 'boton linea', onclick: () => { preparada = g.categoria; nuevo(); } }, `Añadir producto en ${g.categoria}`)));
      })
    ]
  }, datos, token, alFallar, repintar);
}

