/** Fechas y horas siempre según el reloj del restaurante. */
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function ahoraEnRoda(fecha = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(fecha).map(x => [x.type, x.value]));
  const iso = `${p.year}-${p.month}-${p.day}`;
  const dia = new Date(iso + 'T00:00:00Z').getUTCDay() || 7;
  return { iso, dia, hora: `${p.hour}:${p.minute}` };
}

export const fechaLarga = (iso, locale = 'es-ES') => new Intl.DateTimeFormat(locale, {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
}).format(new Date(iso + 'T00:00:00Z'));
