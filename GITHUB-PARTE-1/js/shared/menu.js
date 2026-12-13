/** Reglas de presentación de un menú, comunes a la app del cliente y a administración. */
export const APARTADOS = [['primeros', 'Primeros'], ['segundos', 'Segundos'], ['postres', 'Postres']];
export const platos = texto => String(texto || '').split('\n').map(l => l.trim()).filter(Boolean);
export const habitualDe = (menus, dia, festivo) => menus.find(m => m.dias.includes(festivo ? 'F' : String(dia)));
export const diaSemana = iso => new Date(iso + 'T00:00:00Z').getUTCDay() || 7;

/** Apartados con platos, tanto del menú de un día como de un menú especial. */
export function bloques(menu) {
  let lista = APARTADOS.map(([k, seccion]) => ({ seccion, grupo: '', platos: menu[k] }));
  if (menu.apartados !== undefined) {
    try { lista = JSON.parse(menu.apartados); } catch { lista = []; }
  }
  return lista.map(b => ({ ...b, platos: platos(b.platos) })).filter(b => b.platos.length);
}
export const todosLosPlatos = menu => bloques(menu).flatMap(b => b.platos);
