/** Menús especiales: cada uno con las secciones, subgrupos y platos que se quieran. */
import { h } from '../shared/dom.js';
import { euros } from '../shared/formato.js';
import { bloques, platos, todosLosPlatos } from '../shared/menu.js';
import { delMenu } from '../shared/alergenos.js';
import { campo, desplegable, sugerencias } from './formulario.js';
import { alergenosPorPlato, AVISO_ALERGENOS } from './alergenos.js';
import { vistaColeccion } from './coleccion.js';
import { descargarA4 } from './asistente/a4.js';
import { selectorPdf } from './selectorPdf.js';

const NOMBRES = ['Menú de grupos', 'Menú de Navidad', 'Menú de Sant Joan'];
const SECCIONES = ['Aperitivos', 'Entrantes', 'Primeros', 'Segundos', 'Postres', 'Bebidas'];
const INICIALES = ['Primeros', 'Segundos', 'Postres'].map(seccion => ({ seccion, grupo: '', platos: [] }));

/** Menú que se está copiando para usarlo como plantilla. */
let plantilla = null;
const base = actual => actual.id ? actual : plantilla || {};

function editor(actual) {
  const menu = base(actual);
  const alergenos = alergenosPorPlato(menu.apartados === undefined ? {} : delMenu(menu));
  const contenedor = h('div', {});
  const apartados = [];

  function apartado({ seccion = '', grupo = '', platos: lista = [] }) {
    const entrada = (valor, etiqueta) => h('input', { value: valor, maxlength: '28', 'aria-label': etiqueta });
    const a = {
      seccion: entrada(seccion, 'Sección'),
      grupo: entrada(grupo, 'Subgrupo'),
      platos: h('textarea', { rows: '4', 'aria-label': 'Platos (uno por línea)' }, lista.join('\n')),
      filas: h('div', { class: 'platos-alergenos' })
    };
    const actualizar = () => a.filas.replaceChildren(...alergenos.filas(platos(a.platos.value)));
    a.platos.addEventListener('input', actualizar);
    a.nodo = h('div', { class: 'apartado-especial' },
      h('label', { class: 'campo' }, 'Sección', a.seccion),
      sugerencias(SECCIONES, o => { a.seccion.value = o; }),
      h('label', { class: 'campo' }, 'Subgrupo (opcional)', a.grupo),
      h('label', { class: 'campo' }, 'Platos (uno por línea)', a.platos), a.filas,
      h('button', {
        type: 'button', class: 'boton linea',
        onclick: () => insertar({ seccion: a.seccion.value }, apartados.indexOf(a) + 1).grupo.focus()
      }, 'Añadir subgrupo aquí'),
      h('button', {
        type: 'button', class: 'quitar',
        onclick: () => {
          if (platos(a.platos.value).length && !confirm('¿Quitar este apartado y sus platos?')) return;
          apartados.splice(apartados.indexOf(a), 1);
          a.nodo.remove();
        }
      }, 'Quitar apartado'));
    actualizar();
    return a;
  }

  function insertar(datos, posicion = apartados.length) {
    const a = apartado(datos);
    contenedor.insertBefore(a.nodo, apartados[posicion]?.nodo || null);
    apartados.splice(posicion, 0, a);
    return a;
  }

  (menu.apartados === undefined ? INICIALES : bloques(menu)).forEach(b => insertar(b));

  const pdf = selectorPdf(menu.pdf);
  return {
    nodo: h('div', {}, h('fieldset', {}, h('legend', {}, 'Platos del menú'), contenedor,
      h('button', { type: 'button', class: 'boton linea', onclick: () => insertar({}).seccion.focus() }, 'Añadir sección'),
      h('p', { class: 'nota' }, AVISO_ALERGENOS)),
    h('fieldset', {}, h('legend', {}, 'Menú en PDF'),
      h('p', { class: 'nota' }, 'Si ya tienes el menú hecho en PDF, súbelo y los clientes verán un botón «Ver el menú en PDF». Puedes dejar los platos vacíos si solo quieres el PDF.'), pdf.nodo)),
    vigilar: () => {},
    valor: () => {
      const lista = apartados.map(a => ({ seccion: a.seccion.value.trim(), grupo: a.grupo.value.trim(), platos: a.platos.value }))
        .filter(a => platos(a.platos).length);
      return { apartados: lista, ...alergenos.valor(lista.flatMap(a => platos(a.platos))), ...pdf.valor() };
    }
  };
}

export function vistaEspeciales(datos, token, alFallar, repintar) {
  if (!datos.especiales) {
    return [h('h2', {}, 'Menús especiales'),
      h('p', { class: 'tarjeta' }, 'Para usar los menús especiales hay que actualizar antes Apps Script.')];
  }
  const imprimir = async (menu, aviso) => {
    try {
      await descargarA4(menu, datos.ajustes, 'la-varada-menu-especial-A4.pdf');
      aviso.className = 'mensaje bien';
      aviso.textContent = 'Menú A4 descargado en PDF.';
    } catch (e) {
      aviso.className = 'mensaje mal';
      aviso.textContent = e.message;
    }
  };
  return vistaColeccion({
    tipo: 'especial', lista: 'especiales', titulo: 'Menús especiales', singular: 'menú', nuevo: 'Nuevo menú especial',
    anadir: 'Crear menú especial',
    ayuda: 'Cada menú sale en «Menús especiales», en «Eventos» o como menú fijo de temporada. Puedes subir el menú en PDF. Con «Copiar» usas un menú como plantilla.',
    nombre: m => m.nombre,
    detalle: m => [m.apartado || 'Especial', m.usar && `menú de ${m.usar.toLowerCase()}`, m.pdf && 'con PDF', m.cuando, m.precio && euros(m.precio), `${todosLosPlatos(m).length} platos`].filter(Boolean).join(' · '),
    alAnadir: () => { plantilla = null; },
    acciones: (m, ir, aviso) => [
      h('button', {
        type: 'button', class: 'boton linea',
        onclick: () => { plantilla = { ...m, id: '', foto: '', nombre: `${m.nombre} (copia)`.slice(0, 80) }; ir(''); }
      }, 'Copiar'),
      h('button', { type: 'button', class: 'boton linea', onclick: () => imprimir(m, aviso) }, 'Descargar A4')
    ],
    extra: editor,
    campos: actual => {
      const m = base(actual);
      return [
        desplegable('Tipo de menú', 'apartado', ['Especial', 'Evento', 'Fijo'], m.apartado || 'Especial'),
        h('p', { class: 'nota' }, 'Especial: grupos, Navidad… · Evento: una fecha concreta · Fijo: un menú de temporada que no cambia cada día.'),
        desplegable('Usarlo como menú del día (si ese día no has escrito otro)', 'usar', ['No', 'Entre semana', 'Fin de semana', 'Festivos'], m.usar || 'No'),
        campo('Nombre del menú', { name: 'nombre', value: m.nombre, required: true, maxlength: '80' }),
        sugerencias(NOMBRES, (o, b) => { b.form.elements.nombre.value = o; }),
        campo('Cuándo se sirve (opcional)', { name: 'cuando', value: m.cuando, maxlength: '80' }),
        campo('Precio en euros (opcional)', { name: 'precio', value: m.precio?.replace('.', ','), inputmode: 'decimal' }),
        campo('Condiciones (opcional)', { name: 'condiciones', type: 'textarea', value: m.condiciones, maxlength: '400' }),
        campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: m.orden || '100', min: '1', max: '999' })
      ];
    }
  }, datos, token, alFallar, repintar);
}
