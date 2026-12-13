/** Presentación de los horarios: los días seguidos con el mismo horario se muestran juntos. */
import { DIAS } from './fechas.js';
import { t } from './idiomas.js';

export const HORAS = ['apertura', 'cierre', 'cocinaInicio', 'cocinaFin'];

const firma = d => d.abierto === 'si' ? HORAS.map(k => d[k]).join() : 'cerrado';

export function agruparDias(horarios) {
  const grupos = [];
  for (const d of [...horarios].sort((a, b) => a.dia - b.dia)) {
    const ultimo = grupos.at(-1);
    if (ultimo && firma(ultimo.horario) === firma(d) && ultimo.dias.at(-1) === Number(d.dia) - 1) ultimo.dias.push(Number(d.dia));
    else grupos.push({ horario: d, dias: [Number(d.dia)] });
  }
  return grupos;
}

/** «Lunes», «Sábado y domingo», «Lunes a viernes» o «Todos los días». */
export function nombreDias(dias) {
  const nombre = (n, i) => i ? t(DIAS[n - 1]).toLowerCase() : t(DIAS[n - 1]);
  if (dias.length === 7) return t('Todos los días');
  if (dias.length === 1) return nombre(dias[0], 0);
  // En alemán los días llevan mayúscula siempre.
  const segundo = t(DIAS[dias.at(-1) - 1]);
  return t(dias.length === 2 ? '{0} y {1}' : '{0} a {1}', nombre(dias[0], 0), document.documentElement.lang === 'de' ? segundo : segundo.toLowerCase());
}
