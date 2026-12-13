/** Estadísticas sencillas de la app: visitas, instalaciones, reservas y lo más visto. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

const RANGOS = [['Hoy', 1], ['Últimos 7 días', 7], ['Últimos 30 días', 30]];
const TOTALES = [
  ['visita', 'Visitas', 'Veces que se ha abierto la app'],
  ['qr', 'Entradas por QR', 'Visitas que vienen de escanear el QR'],
  ['instalar', 'Instalaciones', 'Personas que se han descargado la app'],
  ['reserva', 'Reservas enviadas', 'Pulsaron «enviar» por WhatsApp (hasta que las confirmes no son seguras)'],
  ['compartir', 'Veces compartido', 'Menú, carta o app compartidos']
];
const LISTAS = [
  ['plato', 'Platos más vistos'],
  ['seccion', 'Secciones de la carta más abiertas'],
  ['menu', 'Menús más vistos']
];

const dias = (iso, n) => new Date(Date.parse(iso) - (n - 1) * 86400000).toISOString().slice(0, 10);

function resumen(datos, n) {
  const desde = dias(datos.hoy, n);
  const filas = datos.filas.filter(x => x.dia >= desde);
  const suma = (tipo, clave) => filas.filter(x => x.tipo === tipo && (clave === undefined || x.clave === clave))
    .reduce((total, x) => total + Number(x.n), 0);
  const top = tipo => {
    const cuenta = new Map();
    filas.filter(x => x.tipo === tipo).forEach(x => cuenta.set(x.clave, (cuenta.get(x.clave) || 0) + Number(x.n)));
    return [...cuenta].sort((a, b) => b[1] - a[1]).slice(0, 10);
  };
  return h('div', {},
    h('div', { class: 'estadisticas' }, TOTALES.map(([tipo, nombre, ayuda]) =>
      h('div', { class: 'tarjeta dato' }, h('strong', {}, String(suma(tipo))), h('span', {}, nombre), h('small', {}, ayuda)))),
    LISTAS.map(([tipo, nombre]) => {
      const lista = top(tipo);
      const maximo = lista[0]?.[1] || 1;
      return h('section', { class: 'tarjeta' }, h('h3', {}, nombre),
        lista.length ? h('ol', { class: 'barras' }, lista.map(([clave, n]) =>
          h('li', {}, h('span', {}, clave), h('b', {}, String(n)),
            h('i', { style: `width:${Math.max(4, Math.round(100 * n / maximo))}%`, 'aria-hidden': 'true' }))))
          : h('p', { class: 'nota' }, 'Todavía no hay datos.'));
    }));
}

export function vistaEstadisticas(datos, token, alFallar) {
  const zona = h('p', { class: 'nota', role: 'status' }, 'Cargando…');
  let recibidos = null;
  let rango = 7;
  const botones = RANGOS.map(([nombre, n]) => h('button', {
    type: 'button', class: 'boton linea', 'aria-pressed': String(n === rango),
    onclick: () => { rango = n; botones.forEach((b, i) => b.setAttribute('aria-pressed', String(RANGOS[i][1] === n))); pintar(); }
  }, nombre));
  const pintar = () => recibidos && zona.replaceChildren(resumen(recibidos, rango));
  api.estadisticas(token).then(r => { recibidos = r; pintar(); }).catch(e => {
    zona.textContent = e.codigo === 'ACCION' ? 'Para ver las estadísticas hay que actualizar antes Apps Script.' : e.message;
    alFallar(e);
  });
  return [
    h('h2', {}, 'Estadísticas'),
    h('p', { class: 'nota' }, 'Datos anónimos: solo se cuentan hechos, sin guardar quién es cada persona. Se conservan unos 4 meses.'),
    h('div', { class: 'idiomas-admin' }, botones), zona
  ];
}
