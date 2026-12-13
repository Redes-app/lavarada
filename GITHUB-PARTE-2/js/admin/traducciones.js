/** Estado de las traducciones automáticas y, si se quiere, una lista para que alguien las revise. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { IDIOMAS } from '../shared/idiomas.js';
import { crearXlsx } from '../shared/excelEscribir.js';
import { leerExcel } from '../shared/excel.js';
import { descargar } from '../shared/exportarCartas.js';

const RONDAS = 40;

const OTROS = Object.entries(IDIOMAS).filter(([c]) => c !== 'es');
const MOSTRAR = 30;

/** Buscar un texto y corregir su traducción a mano. La corrección manda sobre la automática. */
function corrector(token, alFallar) {
  const zona = h('div', {});
  const buscar = h('input', { type: 'search', placeholder: 'Busca un plato o frase…', 'aria-label': 'Buscar texto para corregir' });
  let textos = [];
  let porIdioma = {};
  const aviso = h('p', { class: 'mensaje', role: 'status' });

  const fila = original => {
    const campos = OTROS.map(([codigo, nombre]) => {
      const entrada = h('input', { lang: codigo, maxlength: '600', 'aria-label': `${nombre}: ${original}` });
      entrada.value = porIdioma[codigo]?.[original] || '';
      return [codigo, nombre, entrada];
    });
    const guardar = h('button', {
      type: 'button', class: 'boton linea',
      onclick: async () => {
        guardar.disabled = true;
        try {
          for (const [codigo, , entrada] of campos) {
            if (entrada.value.trim() !== (porIdioma[codigo]?.[original] || '')) {
              await api.aprobarTraducciones(token, codigo, { [original]: entrada.value.trim() });
              (porIdioma[codigo] ||= {})[original] = entrada.value.trim();
            }
          }
          aviso.className = 'mensaje bien'; aviso.textContent = 'Corregido. Los clientes ya lo ven así.';
        } catch (e) { aviso.className = 'mensaje mal'; aviso.textContent = e.message; alFallar(e); }
        guardar.disabled = false;
      }
    }, 'Guardar corrección');
    return h('article', { class: 'tarjeta correccion' }, h('h4', {}, original),
      campos.map(([, nombre, entrada]) => h('label', { class: 'campo' }, nombre, entrada)), guardar);
  };

  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    if (!q) { zona.replaceChildren(h('p', { class: 'nota' }, 'Escribe arriba parte del nombre y aparecerá debajo.')); return; }
    const lista = textos.filter(x => x.toLowerCase().includes(q));
    if (!lista.length) { zona.replaceChildren(h('p', { class: 'nota' }, 'No hay ningún texto así.')); return; }
    zona.replaceChildren(...lista.slice(0, MOSTRAR).map(fila),
      lista.length > MOSTRAR && h('p', { class: 'nota' }, `Mostrando ${MOSTRAR} de ${lista.length}. Escribe arriba para buscar.`));
  };
  buscar.addEventListener('input', pintar);

  const cargar = async () => {
    try {
      textos = await api.textosPublicos(token);
      for (const [codigo] of OTROS) porIdioma[codigo] = (await api.obtenerTraducciones(codigo)).textos;
      textos = textos.filter(x => /[A-Za-zÀ-ÿ]{2}/.test(x));
      pintar();
    } catch (e) { zona.textContent = e.message; alFallar(e); }
  };
  cargar();
  return h('section', { class: 'tarjeta' },
    h('h3', {}, 'Buscar un plato o texto y corregir su traducción'),
    h('p', { class: 'nota' }, 'Busca el texto, cambia la traducción que no te guste y pulsa «Guardar corrección». Se queda así para siempre, aunque cambie la automática. Si dejas un idioma en blanco, vuelve la traducción automática.'),
    h('label', { class: 'campo' }, 'Buscar', buscar), aviso, zona);
}

/** Excel con todos los textos y sus traducciones: se corrige en el Excel y se vuelve a subir aquí. */
function excelTraducciones(token, alFallar) {
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const avisar = (m, clase = '') => { aviso.textContent = m; aviso.className = 'mensaje ' + clase; };
  const nombres = OTROS.map(([, n]) => n);
  const bajar = h('button', {
    type: 'button', class: 'boton linea',
    onclick: async () => {
      bajar.disabled = true;
      try {
        avisar('Preparando el Excel…');
        const textos = (await api.textosPublicos(token)).filter(x => /[A-Za-zÀ-ÿ]{2}/.test(x));
        const por = {};
        for (const [codigo] of OTROS) por[codigo] = (await api.obtenerTraducciones(codigo)).textos;
        descargar(crearXlsx([{ nombre: 'Traducciones', filas: [['Español', ...nombres], ...textos.map(x => [x, ...OTROS.map(([c]) => por[c]?.[x] || '')])] }]), 'Traducciones');
        avisar('Excel descargado. Corrige lo que quieras en las columnas de idiomas (no cambies la columna Español) y súbelo aquí debajo.', 'bien');
      } catch (e) { avisar(e.message, 'mal'); alFallar(e); }
      bajar.disabled = false;
    }
  }, 'Descargar el Excel de traducciones');
  const elegir = h('input', {
    type: 'file', accept: '.xlsx', 'aria-label': 'Excel de traducciones corregido',
    onchange: async () => {
      const archivo = elegir.files[0];
      if (!archivo) return;
      try {
        avisar('Leyendo el Excel…');
        const filas = await leerExcel(archivo, 'Traducciones');
        const cabecera = (filas[0] || []).map(x => String(x).trim().toLowerCase());
        if (cabecera[0] !== 'español') throw new Error('Este Excel no es el de traducciones: usa el que descargas con el botón de arriba.');
        const columnas = OTROS.map(([codigo, nombre]) => [codigo, cabecera.indexOf(nombre.toLowerCase())]).filter(([, i]) => i > 0);
        const por = {};
        for (const [codigo] of columnas) por[codigo] = (await api.obtenerTraducciones(codigo)).textos;
        let cambiadas = 0;
        for (const [codigo, i] of columnas) {
          const cambios = {};
          filas.slice(1).forEach(f => {
            const original = (f[0] || '').trim(), nuevo = (f[i] || '').trim();
            if (original && nuevo && nuevo !== (por[codigo]?.[original] || '')) cambios[original] = nuevo;
          });
          const claves = Object.keys(cambios);
          for (let k = 0; k < claves.length; k += 40) {
            await api.aprobarTraducciones(token, codigo, Object.fromEntries(claves.slice(k, k + 40).map(c => [c, cambios[c]])));
          }
          cambiadas += claves.length;
        }
        avisar(cambiadas ? `Hecho: ${cambiadas} traducciones corregidas. Los clientes ya las ven así.` : 'No hay nada distinto de lo que ya estaba.', 'bien');
      } catch (e) { avisar(e.message, 'mal'); alFallar(e); }
      elegir.value = '';
    }
  });
  return h('section', { class: 'tarjeta' },
    h('h3', {}, 'Corregir las traducciones en un Excel'),
    h('p', { class: 'nota' }, '1) Descarga el Excel. 2) Corrige las traducciones que no te gusten (o pásaselo a quien hable el idioma). 3) Súbelo aquí: cada texto vuelve a su sitio y se queda así. Las celdas en blanco no cambian nada.'),
    bajar, h('label', { class: 'campo' }, 'Subir el Excel corregido', elegir), aviso);
}

export function vistaTraducciones(datos, token, alFallar) {
  const estado = h('p', { class: 'tarjeta', role: 'status' }, 'Comprobando las traducciones…');
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const avisar = (m, clase = '') => { aviso.textContent = m; aviso.className = 'mensaje ' + clase; };

  const pintar = async () => {
    try {
      const e = await api.estadoTraducciones(token);
      estado.replaceChildren(
        h('strong', {}, e.pendientes ? `Faltan ${e.pendientes} traducciones por hacer` : '✓ Todo está traducido'),
        h('br'),
        `${e.textos} textos publicados · ${e.automaticas} traducidos automáticamente.`);
    } catch (x) {
      estado.textContent = x.codigo === 'ACCION' ? 'Para usarlo hay que actualizar antes Apps Script.' : x.message;
      alFallar(x);
    }
  };
  pintar();

  const ahora = h('button', {
    type: 'button', class: 'boton oro',
    onclick: async () => {
      ahora.disabled = true;
      try {
        for (let i = 0; i < RONDAS; i++) {
          avisar('Traduciendo…');
          const r = await api.traducirAhora(token);
          if (r.fallo) { avisar(`Google no deja traducir más ahora (${r.fallo}). Se reintentará solo en unos minutos.`, 'mal'); break; }
          if (!r.hechas || !r.pendientes) { avisar('Listo. Todo está traducido.', 'bien'); break; }
        }
      } catch (x) { avisar(x.message, 'mal'); alFallar(x); }
      ahora.disabled = false;
      pintar();
    }
  }, 'Traducir ahora lo que falte');

  // Idiomas que se copian: todos marcados de partida.
  const elegidos = new Set(OTROS.map(([c]) => c));
  const casillas = h('div', { class: 'idiomas-copiar', role: 'group', 'aria-label': 'Idiomas que se copian' }, OTROS.map(([c, n]) =>
    h('label', { class: 'casilla' }, h('input', { type: 'checkbox', checked: true, onchange: e => { e.target.checked ? elegidos.add(c) : elegidos.delete(c); } }), ' ' + n)));
  const copiar = h('button', {
    type: 'button', class: 'boton linea',
    onclick: async () => {
      if (!elegidos.size) { avisar('Marca al menos un idioma.', 'mal'); return; }
      try {
        const filas = (await api.traduccionesAutomaticas(token)).filter(f => elegidos.has(f.idioma));
        const texto = filas.map(f => `${f.idioma}\t${f.original}\t${f.texto}`).join('\n');
        await navigator.clipboard.writeText(texto);
        avisar(`Copiadas ${filas.length} traducciones (${[...elegidos].map(c => IDIOMAS[c]).join(', ')}). Puedes pegarlas donde quien revise.`, 'bien');
      } catch (x) { avisar('No se ha podido copiar.', 'mal'); }
    }
  }, 'Copiar las traducciones marcadas');

  return [
    h('h2', {}, 'Traducciones'),
    h('p', { class: 'nota' }, `Todo lo que escribes se traduce solo a ${Object.entries(IDIOMAS).filter(([c]) => c !== 'es').map(([, n]) => n).join(', ')}: menú del día, carta, novedades, promociones, portada… No hay que traducir ni aprobar nada. Los nombres de platos tradicionales y el vocabulario de cocina salen de un glosario profesional; lo demás lo traduce Google con los términos de cocina protegidos.`),
    estado, ahora, aviso, excelTraducciones(token, alFallar), corrector(token, alFallar),
    h('details', { class: 'tarjeta' },
      h('summary', {}, 'Opcional: pasar las traducciones a alguien para que las lea'),
      h('p', { class: 'nota' }, 'No hace falta para usar la app. Sirve si quieres que un amigo o un camarero que hable inglés, francés, alemán o catalán lea las traducciones. El botón copia todas las traducciones automáticas (idioma, texto original y traducción) y tú las pegas en un mensaje o documento. Si alguien ve un error, lo corriges tú arriba, en «Buscar un plato o texto».'),
      h('p', { class: 'nota' }, 'Elige los idiomas que quieres copiar:'), casillas, copiar)
  ];
}
