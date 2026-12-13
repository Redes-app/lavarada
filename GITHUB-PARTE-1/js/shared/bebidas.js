/** Utilidades comunes de las cartas aparte: bebidas, cafetería y bocadillos (cliente y administración). */

/** Los tres grupos de cartas, cada uno con su icono en Inicio. Dentro van las secciones (tarjetas). */
export const GRUPOS = {
  carta: { titulo: 'Carta', subtitulo: 'La carta de {0}', icono: 'carta' },
  bocadillos: { titulo: 'Bocadillos y desayunos', subtitulo: 'Bocadillos y desayunos en {0}', icono: 'bocadillos' },
  bebidas: { titulo: 'Bebidas y cafetería', subtitulo: 'Bebidas y cafetería en {0}', icono: 'bebidas' }
};

/** Secciones de un grupo, en su orden. */
/** La carta de comida siempre es del grupo «carta», aunque la hoja diga otra cosa. */
export const grupoDe = s => (s.tipo === 'comida' ? 'carta' : s.grupo);
export const seccionesDeGrupo = (secciones, grupo) => (secciones || []).filter(s => grupoDe(s) === grupo);

/** Las filas antiguas, sin sección, son bebidas. */
export const deSeccion = (lista, seccion) => (lista || []).filter(x => (x.seccion || 'bebidas') === seccion);

/** Agrupa por categoría, en el orden en que aparece cada una. */
export function agruparBebidas(lista) {
  const grupos = new Map();
  [...lista].sort((a, b) => Number(a.orden) - Number(b.orden)).forEach(b => {
    if (!grupos.has(b.categoria)) grupos.set(b.categoria, []);
    grupos.get(b.categoria).push(b);
  });
  return [...grupos].map(([categoria, bebidas]) => ({ categoria, bebidas }));
}
