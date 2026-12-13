/** Lógica de las reservas con mesas: mesas enteras o mitades, colores, uniones y retraso. Sin pantalla. */
export const COLORES = ['#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#eb5757', '#00a3a3', '#d6a400', '#e0559a', '#6b7a3a', '#5a6acf'];
export const MINUTOS_DE_CORTESIA = 15;

/** «abc» = mesa entera; «abc.a» y «abc.b» = cada mitad de una mesa divisible. */
export const fichas = reserva => String(reserva?.mesas || '').split('|').filter(Boolean);
export const idDe = ficha => ficha.split('.')[0];
export const mitadDe = ficha => ficha.split('.')[1] || '';

const minutos = hora => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));

/** Reservas del día que todavía tienen mesa ocupada (las terminadas la dejan libre). */
export const activas = (reservas, dia) => reservas.filter(r => r.fecha === dia && r.servicio !== 'terminaron');

/** Quién ocupa cada parte de una mesa: { a, b } (una mesa entera ocupa las dos mitades). */
export function ocupantes(mesa, reservas) {
  const res = { a: null, b: null };
  reservas.forEach(r => fichas(r).filter(f => idDe(f) === mesa.id).forEach(f => {
    if (!mitadDe(f) || mitadDe(f) === 'a') res.a ||= r;
    if (!mitadDe(f) || mitadDe(f) === 'b') res.b ||= r;
  }));
  return res;
}

/** Color de la reserva: el elegido, o uno de la paleta según su posición en el día. */
export const colorDe = (reserva, delDia = []) => reserva.color || COLORES[Math.max(0, delDia.findIndex(r => r.id === reserva.id)) % COLORES.length];

/** Primer color de la paleta que ese día aún no se ha usado. */
export const colorLibre = delDia => COLORES.find(c => !delDia.some(r => r.color === c)) || COLORES[delDia.length % COLORES.length];

/** Minutos de retraso si ya pasaron más de 15 sobre la hora y no han llegado; 0 si no hay retraso. */
export function retraso(reserva, ahora) {
  if (reserva.servicio !== 'esperando' || reserva.fecha !== ahora.iso) return 0;
  const pasado = minutos(ahora.hora) - minutos(reserva.hora);
  return pasado >= MINUTOS_DE_CORTESIA ? pasado : 0;
}

/** Nombres legibles de las mesas de una reserva: «Mesa 3», «Mesa 4 (mitad A)». */
export function nombresMesas(reserva, mesas) {
  return fichas(reserva).map(f => {
    const m = mesas.find(x => x.id === idDe(f));
    return m ? m.nombre + (mitadDe(f) ? ` (mitad ${mitadDe(f).toUpperCase()})` : '') : null;
  }).filter(Boolean);
}

/** Plazas que dan las mesas de una reserva (una mitad es la mitad de la mesa). */
export const plazasDe = (reserva, mesas) => fichas(reserva).reduce((suma, f) => {
  const m = mesas.find(x => x.id === idDe(f));
  return m ? suma + (mitadDe(f) ? Math.floor(Number(m.plazas) / 2) : Number(m.plazas)) : suma;
}, 0);

/** Texto para enviar o compartir: las reservas del día en orden, con sus mesas. */
export function textoDelDia(dia, tituloDia, reservas, mesas, zonas) {
  const lista = reservas.filter(r => r.fecha === dia).sort((a, b) => a.hora.localeCompare(b.hora));
  if (!lista.length) return `Reservas del ${tituloDia}: ninguna.`;
  const zonaDe = r => [...new Set(fichas(r).map(f => mesas.find(m => m.id === idDe(f))?.zona).filter(Boolean))].join(', ');
  return [`Reservas del ${tituloDia}`, '', ...lista.map(r => {
    const nombres = nombresMesas(r, mesas);
    const zona = zonaDe(r);
    return `${r.hora} · ${r.nombre} · ${r.personas} pers.` + (nombres.length ? ` · ${nombres.join(' + ')}${zona ? ` (${zona})` : ''}` : ' · sin mesa')
      + (r.estado === 'pendiente' ? ' · pendiente' : '') + (r.notas ? ` · ${r.notas}` : '');
  }), '', `Total: ${lista.reduce((s, r) => s + Number(r.personas), 0)} personas`].join('\n');
}
