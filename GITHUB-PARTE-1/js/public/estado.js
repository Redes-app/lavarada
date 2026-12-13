/** Cálculos para el cliente: qué toca hoy y si está abierto. */
import { t } from '../shared/idiomas.js';
import { ahoraEnRoda } from '../shared/fechas.js';
import { habitualDe } from '../shared/menu.js';

export function hoy(datos, ahora = ahoraEnRoda()) {
  const festivo = datos.ajustes.festivos.split(',').includes(ahora.iso);
  const horario = datos.horarios.find(h => Number(h.dia) === ahora.dia);
  const delDia = (datos.menusDia || []).find(m => m.fecha === ahora.iso);
  // Un menú fijo de temporada, si lo hay para este tipo de día, va antes que el habitual (el menú escrito para la fecha va antes que todo).
  const tipoDia = festivo ? 'Festivos' : ahora.dia >= 6 ? 'Fin de semana' : 'Entre semana';
  const fijo = (datos.especiales || []).find(m => m.usar === tipoDia);
  const habitual = horario.abierto === 'si' ? fijo || habitualDe(datos.menus, ahora.dia, festivo) : null;
  let estado;
  if (horario.abierto !== 'si') estado = { abierto: false, texto: t('Hoy cerrado') };
  else if (ahora.hora < horario.apertura) estado = { abierto: false, texto: t('Abrimos a las {0}', horario.apertura) };
  else if (ahora.hora < horario.cierre) estado = { abierto: true, texto: t('Abierto ahora · hasta las {0}', horario.cierre) };
  else estado = { abierto: false, texto: t('Cerrado por hoy') };
  return { ...ahora, festivo, horario, menu: delDia || habitual || null, estado };
}
