import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { notasCategoria } from './notasCategoria.js';
import { euros } from '../shared/formato.js';
import { campo, casilla, sugerencias } from './formulario.js';
import { selectorAlergenos, AVISO_ALERGENOS } from './alergenos.js';
import { vistaColeccion } from './coleccion.js';
import { SECCIONES, GRUPOS, unir, dividir, agrupar, reordenar } from '../shared/carta.js';
import { describir } from './asistente/descripcion.js';
import { panelImportar } from './importarCarta.js';
import { excelDeSeccion, excelDeTodo, descargar } from '../shared/exportarCartas.js';
import { avisoTraduccion } from './traduccion.js';
import { bloquesOrdenables } from './bloques.js';
import { panelImprimirCarta } from './imprimirCarta.js';

/** Sección y grupo con los que se abre un plato nuevo. */
let preparado = '';
/** Secciones desplegadas: se recuerdan al guardar para que la lista no se cierre sola. */
const desplegadas = new Set();
const plegable = (clave, resumen, ...contenido) => h('details', {
  class: 'plegable', open: desplegadas.has(clave),
  ontoggle: e => { if (e.target.open) desplegadas.add(clave); else desplegadas.delete(clave); }
}, h('summary', {}, resumen), ...contenido);

function apartadoPlato(plato, token, alFallar) {
  const selector = selectorAlergenos(plato.alergenos);
  let formulario;
  return {
    nodo: [h('fieldset', {}, h('legend', {}, 'Alérgenos'), selector.nodo, h('p', { class: 'nota' }, AVISO_ALERGENOS)),
      avisoTraduccion()],
    /** Al cambiar el nombre o la descripción el asistente vuelve a proponer. */
    vigilar: ficha => {
      formulario = ficha;
      ficha.addEventListener('input', e => {
        if (['nombre', 'descripcion'].includes(e.target.name)) selector.proponer(`${ficha.elements.nombre.value} ${ficha.elements.descripcion.value}`);
      });
    },
    /** Guardar confirma los alérgenos que están a la vista. */
    valor: () => ({
      categoria: unir(formulario.elements.seccion.value, formulario.elements.grupo.value),
      alergenos: selector.valor(), alergenosRevisados: 'si',
      agotado: formulario.elements.agotado.checked ? 'si' : 'no',
      recomendado: formulario.elements.recomendado.checked ? 'si' : 'no',
      estrella: formulario.elements.estrella.checked ? 'si' : 'no',
      tambien: [...formulario.querySelectorAll('input[data-tambien]:checked')].map(x => x.dataset.tambien).join('|')
    })
  };
}

/** Un plato puede salir en varias categorías: se marcan las demás donde también debe aparecer. */
function otrasCategorias(plato, platos) {
  const propias = new Set(String(plato.tambien || '').split('|').filter(Boolean));
  const todas = [...new Set(platos.map(x => x.categoria))].sort((a, b) => a.localeCompare(b));
  if (!todas.length) return null;
  return h('fieldset', {}, h('legend', {}, 'También aparece en'),
    h('p', { class: 'nota' }, 'Marca otras categorías donde quieres que salga este plato. Sigue siendo un solo plato.'),
    todas.map(c => h('label', { class: 'casilla' }, h('input', { type: 'checkbox', 'data-tambien': c, checked: propias.has(c) }), c)));
}

function asistenteDescripcion() {
  let intento = 0;
  const aviso = h('p', { class: 'nota', role: 'status' });
  const ingredientes = h('input', {
    name: 'ingredientes', maxlength: '180', placeholder: 'lechuga, queso de cabra, nueces',
    oninput: () => { intento = 0; },
    onkeydown: e => { if (e.key === 'Enter') e.preventDefault(); }
  });
  const escribir = e => {
    const texto = describir(ingredientes.value, intento);
    if (!texto) { aviso.textContent = 'Escribe qué lleva el plato: el asistente no inventa ingredientes.'; return; }
    intento += 1;
    const destino = e.target.form.elements.descripcion;
    destino.value = texto;
    destino.dispatchEvent(new Event('input', { bubbles: true }));
    aviso.textContent = 'Puedes retocarla o pulsar otra vez para ver otra.';
  };
  return h('div', { class: 'asistente-descripcion' },
    h('label', { class: 'campo' }, '¿Qué lleva? (separado por comas)', ingredientes),
    h('button', { type: 'button', class: 'boton linea', onclick: escribir }, 'Escribir descripción'), aviso);
}

/** Descargar la carta (o todas las cartas) en Excel; el mismo archivo se puede volver a subir en «Importar carta». */
function panelDescargar(datos) {
  const comida = (datos.secciones || []).find(s => s.tipo === 'comida') || { nombre: 'La carta', tipo: 'comida' };
  return h('section', { class: 'tarjeta' }, h('h3', {}, 'Descargar en Excel'),
    h('p', { class: 'nota' }, 'Con tus platos, precios y descripciones. Lo editas en el ordenador o el móvil y lo vuelves a subir en «Importar carta».'),
    h('button', { type: 'button', class: 'boton oro', onclick: () => descargar(excelDeSeccion(datos, comida), comida.nombre) }, `Descargar «${comida.nombre}» en Excel`),
    datos.secciones && h('button', { type: 'button', class: 'boton linea', onclick: () => descargar(excelDeTodo(datos), 'La Varada - cartas') }, 'Descargar todo (carta, bebidas, bocadillos…)'));
}

/** Añade a la estructura las categorías creadas que aún no tienen platos. */
function conVacias(estructura, vacias) {
  let lista = [];
  try { lista = JSON.parse(vacias || '[]'); } catch (e) { lista = []; }
  for (const ruta of lista) {
    const { seccion, grupo } = dividir(ruta);
    let sec = estructura.find(x => x.seccion === seccion);
    if (!sec) { sec = { seccion, grupos: grupo ? [{ grupo, platos: [] }] : [], vacia: true }; estructura.push(sec); }
    else if (grupo && !sec.grupos.some(g => g.grupo === grupo)) sec.grupos.push({ grupo, platos: [] });
  }
  return estructura;
}

export function vistaCarta(datos, token, alFallar, repintar) {
  /** Botones para subir o bajar una sección, un subgrupo o un plato. Se guarda al momento. */
  const flechas = (que, nombre, ir, aviso) => h('span', { class: 'flechas' }, [[-1, '↑', 'Subir'], [1, '↓', 'Bajar']].map(([sentido, simbolo, verbo]) =>
    h('button', {
      type: 'button', class: 'flecha', 'aria-label': `${verbo} ${nombre}`,
      onclick: async e => {
        const orden = reordenar(datos.platos, que, sentido);
        if (!orden) { aviso.className = 'mensaje'; aviso.textContent = `«${nombre}» ya está ${sentido < 0 ? 'el primero' : 'el último'}.`; return; }
        e.target.disabled = true;
        try {
          datos.platos = await api.ordenarCarta(token, orden);
          ir(null, 'Orden guardado. Ya lo ven los clientes.');
        } catch (x) { e.target.disabled = false; aviso.className = 'mensaje mal'; aviso.textContent = x.message; alFallar(x); }
      }
    }, simbolo)));

  /** Oculta o muestra a los clientes una sección, un subgrupo o un plato. Se guarda al momento. */
  /** Los platos con alérgenos sugeridos que nadie ha confirmado se enseñan al cliente como «orientativos». */
  const panelRevisar = (lista, ir) => {
    const pendientes = lista.filter(p => p.alergenosRevisados !== 'si' && p.alergenos).length;
    if (!pendientes) return null;
    const boton = h('button', {
      type: 'button', class: 'boton oro',
      onclick: async () => {
        boton.disabled = true;
        try {
          const r = await api.revisarAlergenos(token);
          datos.platos = r.lista;
          ir(null, `Hecho: ${r.revisados} platos con sus alérgenos confirmados.`);
        } catch (e) { boton.disabled = false; alFallar(e); }
      }
    }, `Dar por buenos los alérgenos de ${pendientes} platos`);
    return h('section', { class: 'tarjeta' }, h('h3', {}, 'Alérgenos sin confirmar'),
      h('p', { class: 'nota' }, `${pendientes} platos tienen alérgenos sugeridos solos. Los clientes ya los ven como «orientativos». Revisa la carta y, si te parecen bien, pulsa para confirmarlos. Puedes corregir cualquier plato con «Editar».`),
      boton);
  };

  const ocultar = (platos, nombre, ir, aviso, seccion = '') => {
    const mostrar = !platos.some(p => p.visible === 'si');
    return h('button', {
      type: 'button', class: 'boton linea pequeno',
      onclick: async e => {
        e.target.disabled = true;
        try {
          datos.platos = await api.visibilidadCarta(token, platos.map(p => p.id), mostrar ? 'si' : 'no', seccion);
          if (seccion) datos.categorias = datos.categorias?.map(c => c.nombre.toLowerCase() === seccion.toLowerCase() ? { ...c, visible: mostrar ? 'si' : 'no' } : c);
          ir(null, mostrar ? `«${nombre}» vuelve a verse.` : `«${nombre}» ya no lo ven los clientes.`);
        } catch (x) { e.target.disabled = false; aviso.className = 'mensaje mal'; aviso.textContent = x.message; alFallar(x); }
      }
    }, mostrar ? 'Mostrar' : 'Ocultar');
  };

  /** Buscador de la carta del equipo: al escribir solo quedan a la vista los platos encontrados. */
  const buscadorAdmin = () => {
    document.getElementById('contenido')?.classList.remove('buscando');
    return h('label', { class: 'campo buscador-admin' }, '🔍 Buscar un plato de la carta', h('input', {
      type: 'search', placeholder: 'Escribe parte del nombre…',
      oninput: e => {
        const q = e.target.value.trim().toLowerCase();
        document.getElementById('contenido')?.classList.toggle('buscando', Boolean(q));
        if (q) document.querySelectorAll('details.plegable').forEach(d => { d.open = true; });
        document.querySelectorAll('article.elemento').forEach(a => { a.hidden = Boolean(q) && !a.textContent.toLowerCase().includes(q); });
      }
    }));
  };

  /** Borrar toda la carta: hay que escribir BORRAR. */
  const panelVaciar = ir => {
    const entrada = h('input', { name: 'confirmar', placeholder: 'Escribe BORRAR', autocomplete: 'off', 'aria-label': 'Escribe BORRAR para confirmar' });
    const mensaje = h('p', { class: 'mensaje', role: 'status' });
    const boton = h('button', {
      type: 'button', class: 'boton linea',
      onclick: async () => {
        if (entrada.value.trim() !== 'BORRAR') { mensaje.className = 'mensaje mal'; mensaje.textContent = 'Escribe BORRAR para confirmar.'; return; }
        boton.disabled = true;
        try { datos.platos = await api.vaciarCarta(token, 'BORRAR'); ir(null, 'La carta se ha vaciado.'); } catch (e) { boton.disabled = false; mensaje.className = 'mensaje mal'; mensaje.textContent = e.codigo === 'ACCION' ? 'Hay que actualizar antes Apps Script.' : e.message; alFallar(e); }
      }
    }, 'Borrar toda la carta');
    return h('details', { class: 'tarjeta' }, h('summary', {}, 'Vaciar la carta'),
      h('p', { class: 'nota' }, 'Borra todos los platos de golpe. No se puede deshacer. Las fotos de las categorías y los menús del día no se tocan.'),
      h('label', { class: 'campo' }, 'Para confirmar, escribe BORRAR', entrada), boton, mensaje);
  };

  const partes = datos.platos.map(p => dividir(p.categoria));
  const secciones = [...new Set([...SECCIONES, ...partes.map(x => x.seccion)])];
  const grupos = [...new Set([...GRUPOS, ...partes.map(x => x.grupo).filter(Boolean)])];
  const vista = vistaColeccion({
    tipo: 'plato', lista: 'platos', titulo: 'Carta', singular: 'plato', nuevo: 'Nuevo plato', anadir: 'Añadir plato',
    ayuda: 'Crea las secciones (Primeros) y los subgrupos (Ensaladas, Sopas) que quieras. Cada uno aparece al guardar su primer plato.',
    nombre: p => p.nombre,
    detalle: p => `${euros(p.precio)}${p.alergenosRevisados === 'si' ? '' : ' · alérgenos sin comprobar'}${p.agotado === 'si' ? ' · AGOTADO' : ''}${p.recomendado === 'si' ? ' · ★ chef' : ''}${p.estrella === 'si' ? ' · ★ ESTRELLA' : ''}${p.tambien ? ' · en varias categorías' : ''}`,
    alAnadir: () => { preparado = ''; },
    encima: () => {
      const caja = h('div', { class: 'crear-categoria' });
      const boton = () => h('button', { type: 'button', class: 'boton oro', onclick: formulario }, '+ Crear categoría nueva (por ejemplo Postres)');
      const formulario = () => {
        const entrada = h('input', { name: 'categoria', maxlength: 40, placeholder: 'Por ejemplo: Postres', 'aria-label': 'Nombre de la categoría' });
        const aviso = h('p', { class: 'mensaje', role: 'status' });
        const crear = async () => {
          if (!entrada.value.trim()) { aviso.className = 'mensaje mal'; aviso.textContent = 'Escribe el nombre de la categoría.'; return; }
          try {
            datos.ajustes.cartaVacias = (await api.crearCategoriaCarta(token, entrada.value)).cartaVacias;
            desplegadas.add(entrada.value.replace(/\s+/g, ' ').trim());
            repintar();
          } catch (e) { aviso.className = 'mensaje mal'; aviso.textContent = e.message; alFallar(e); }
        };
        entrada.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); crear(); } });
        caja.replaceChildren(h('p', { class: 'nota' }, 'Solo el nombre: los platos los añades después, dentro de la categoría.'), entrada,
          h('div', { class: 'acciones-fila' }, h('button', { type: 'button', class: 'boton oro', onclick: crear }, 'Crear categoría'),
            h('button', { type: 'button', class: 'boton linea', onclick: () => caja.replaceChildren(boton()) }, 'Cancelar')), aviso);
        entrada.focus();
      };
      caja.append(boton());
      return caja;
    },
    listado: (lista, fila, nuevo, ir, aviso) => conVacias(agrupar(lista), datos.ajustes.cartaVacias).map(s => [
      h('div', { class: 'encabezado-orden' }, h('h3', { class: 'seccion-carta' }, s.seccion), !s.vacia && flechas({ tipo: 'seccion', seccion: s.seccion }, s.seccion, ir, aviso),
        !s.vacia && ocultar(s.grupos.flatMap(g => g.platos), s.seccion, ir, aviso, s.seccion)),
      notasCategoria(datos, token, 'carta|' + s.seccion, s.seccion, alFallar),
      plegable(s.seccion, `Ver y editar los platos (${s.grupos.reduce((n, g) => n + g.platos.length, 0)})`,
        s.grupos.map(g => [
          g.grupo && h('div', { class: 'encabezado-orden' }, h('h4', { class: 'grupo-carta' }, g.grupo), flechas({ tipo: 'grupo', seccion: s.seccion, grupo: g.grupo }, g.grupo, ir, aviso),
            ocultar(g.platos, g.grupo, ir, aviso)),
          g.platos.map(p => fila(p, flechas({ tipo: 'plato', seccion: s.seccion, grupo: g.grupo, id: p.id }, p.nombre, ir, aviso))),
          h('button', {
            type: 'button', class: 'boton linea sin-buscar',
            onclick: () => { preparado = unir(s.seccion, g.grupo); nuevo(); }
          }, `Añadir plato en ${g.grupo || s.seccion}`)
        ]),
        s.vacia && h('p', { class: 'nota' }, 'Categoría vacía: todavía no tiene platos. Los clientes no la ven hasta que añadas alguno.'),
        h('button', {
          type: 'button', class: 'boton linea sin-buscar',
          onclick: () => { preparado = s.seccion; nuevo(); document.querySelector('[name=grupo]').focus(); }
        }, `Crear subgrupo en ${s.seccion}`),
        s.vacia && h('button', {
          type: 'button', class: 'quitar sin-buscar',
          onclick: async () => {
            try { datos.ajustes.cartaVacias = (await api.borrarCategoriaCarta(token, s.seccion)).cartaVacias; ir(null, `Categoría «${s.seccion}» borrada.`); } catch (e) { alFallar(e); }
          }
        }, `Borrar la categoría vacía «${s.seccion}»`))
    ]),
    bloques: (anadir, lista, ir) => bloquesOrdenables({
      clave: 'cartaAdmin', datos, token, alFallar, repintar,
      bloques: [
        { id: 'anadir', nombre: 'Añadir plato', nodo: anadir },
        { id: 'buscar', nombre: 'Buscar plato', nodo: buscadorAdmin() },
        { id: 'revisar', nombre: 'Alérgenos sin confirmar', nodo: panelRevisar(lista, ir) },
        { id: 'importar', nombre: 'Importar carta', nodo: panelImportar(token, alFallar, (platos, aviso) => { datos.platos = platos; ir(null, aviso); }) },
        { id: 'descargar', nombre: 'Descargar en Excel', nodo: panelDescargar(datos) },
        { id: 'vaciar', nombre: 'Vaciar la carta', nodo: lista.length ? panelVaciar(ir) : null },
        { id: 'traduccion', nombre: 'Traducciones', nodo: avisoTraduccion() }
      ]
    }),
    acciones: (p, ir, aviso) => [h('button', {
      type: 'button', class: 'boton linea',
      onclick: async e => {
        e.target.disabled = true;
        try {
          datos.platos = await api.guardarElemento(token, 'plato', { ...p, fotoNueva: undefined, agotado: p.agotado === 'si' ? 'no' : 'si' });
          ir(null, p.agotado === 'si' ? 'Vuelve a estar disponible.' : 'Marcado como agotado.');
        } catch (x) { e.target.disabled = false; aviso.className = 'mensaje mal'; aviso.textContent = x.message; alFallar(x); }
      }
    }, p.agotado === 'si' ? 'Volver a ofrecer' : 'Marcar agotado'), ocultar([p], p.nombre, ir, aviso)],
    extra: apartadoPlato,
    campos: p => {
      const { seccion, grupo } = dividir(p.categoria ?? preparado);
      return [
        campo('Sección (por ejemplo, Primeros)', { name: 'seccion', value: seccion, required: true, maxlength: '28' }),
        sugerencias(secciones, (o, b) => { b.form.elements.seccion.value = o; }),
        campo('Subgrupo (opcional): escribe el que quieras', { name: 'grupo', value: grupo, maxlength: '28' }),
        sugerencias(grupos, (o, b) => { b.form.elements.grupo.value = o; }),
        campo('Nombre del plato', { name: 'nombre', value: p.nombre, required: true, maxlength: '80' }),
        asistenteDescripcion(),
        campo('Descripción (opcional)', { name: 'descripcion', type: 'textarea', value: p.descripcion, maxlength: '240' }),
        campo('Precio en euros', { name: 'precio', value: p.precio?.replace('.', ','), required: true, inputmode: 'decimal' }),
        casilla('Plato agotado (los clientes lo ven tachado)', { name: 'agotado', checked: p.agotado === 'si' }),
        casilla('Recomendación del chef', { name: 'recomendado', checked: p.recomendado === 'si' }),
        casilla('Plato estrella (solo uno: destaca en el inicio)', { name: 'estrella', checked: p.estrella === 'si' }),
        h('p', { class: 'nota' }, 'Si es recomendación o plato estrella, sube su foto en «Foto» (más abajo): sale en la tarjeta de «Hoy recomendamos».'),
        otrasCategorias(p, datos.platos),
        campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: p.orden || '100', min: '1', max: '999' })
      ];
    }
  }, datos, token, alFallar, repintar);
  return [...vista, panelImprimirCarta(datos)];
}
