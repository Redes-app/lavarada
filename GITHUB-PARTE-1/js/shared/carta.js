/**
 * Organización de la carta: secciones (Primeros) y, dentro, grupos opcionales (Ensaladas, Sopas).
 * Ambos se guardan juntos en el campo «categoria» del plato: «Primeros › Ensaladas».
 */
export const SECCIONES = ['Entrantes', 'Tapas', 'Primeros', 'Segundos', 'Postres', 'Bebidas'];
export const GRUPOS = ['Ensaladas', 'Sopas', 'Arroces', 'Pastas', 'Carnes', 'Pescados'];

const limpio = x => String(x || '').replace(/›/g, ' ').replace(/\s+/g, ' ').trim();

export const unir = (seccion, grupo) => [limpio(seccion), limpio(grupo)].filter(Boolean).join(' › ');

export function dividir(categoria) {
  const [seccion = '', grupo = ''] = String(categoria || '').split('›').map(x => x.trim());
  return { seccion, grupo };
}

const posicion = s => { const i = SECCIONES.indexOf(s); return i === -1 ? SECCIONES.length : i; };
const primero = platos => Math.min(...platos.map(p => Number(p.orden) || 100));

/**
 * [{seccion, grupos: [{grupo, platos}]}]. El orden lo marca la posición de los platos;
 * a igualdad, las secciones habituales por su orden de siempre y los platos sin grupo primero.
 */
export function agrupar(platos) {
  const secciones = new Map();
  for (const p of platos) {
    const { seccion, grupo } = dividir(p.categoria);
    if (!secciones.has(seccion)) secciones.set(seccion, new Map());
    const grupos = secciones.get(seccion);
    if (!grupos.has(grupo)) grupos.set(grupo, []);
    grupos.get(grupo).push(p);
  }
  const minimo = grupos => Math.min(...[...grupos.values()].map(primero));
  return [...secciones].sort(([a, ga], [b, gb]) => minimo(ga) - minimo(gb) || posicion(a) - posicion(b))
    .map(([seccion, grupos]) => ({
      seccion,
      grupos: [...grupos].sort(([a, la], [b, lb]) => primero(la) - primero(lb) || Boolean(a) - Boolean(b))
        .map(([grupo, lista]) => ({ grupo, platos: lista }))
    }));
}

/**
 * Sube o baja un plato (dentro de su grupo), un grupo (dentro de su sección) o una sección.
 * Devuelve {id: posición} con lo que cambia, o null si ya está en el extremo.
 */
export function reordenar(platos, { tipo, seccion, grupo, id }, sentido) {
  const estructura = agrupar(platos);
  const sec = estructura.find(s => s.seccion === seccion);
  const lista = tipo === 'seccion' ? estructura
    : tipo === 'grupo' ? sec?.grupos
      : sec?.grupos.find(g => g.grupo === grupo)?.platos;
  const donde = lista?.findIndex(x => (tipo === 'plato' ? x.id === id : (tipo === 'grupo' ? x.grupo === grupo : x.seccion === seccion)));
  const otro = donde + sentido;
  if (!lista || donde < 0 || otro < 0 || otro >= lista.length) return null;
  [lista[donde], lista[otro]] = [lista[otro], lista[donde]];
  const orden = {};
  let n = 0;
  for (const s of estructura) for (const g of s.grupos) for (const p of g.platos) {
    n += 1;
    if (Number(p.orden) !== n) orden[p.id] = String(n);
  }
  return orden;
}
