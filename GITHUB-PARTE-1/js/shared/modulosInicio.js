/** Módulos de la pantalla de Inicio: su orden y cuáles se ven se guardan en un ajuste, p. ej. «accesos,novedades,-galeria». */
export const MODULOS = [
  ['galeria', 'Fotos', 'Galería del bar'],
  ['intro', 'Presentación', 'El título y la descripción del bar'],
  ['redes', 'Reseñas y redes', 'Valoraciones de Google, Instagram y Facebook']
];

const IDS = MODULOS.map(([id]) => id);

/** Devuelve [{ id, visible }] con todos los módulos: los que faltan van al final y visibles. */
export function ordenInicio(valor) {
  const dados = String(valor || '').split(',').map(x => x.trim()).filter(Boolean)
    .map(x => ({ id: x.replace(/^-/, ''), visible: !x.startsWith('-') })).filter(x => IDS.includes(x.id));
  const vistos = new Set();
  const lista = dados.filter(x => !vistos.has(x.id) && vistos.add(x.id));
  return [...lista, ...IDS.filter(id => !vistos.has(id)).map(id => ({ id, visible: true }))];
}

export const aTexto = lista => lista.map(x => (x.visible ? '' : '-') + x.id).join(',');

/** Los 6 iconos de acceso de Inicio, en su orden de partida. El nombre se puede cambiar desde el admin. */
export const ACCESOS = [
  ['bocadillos', 'Bocadillos y desayunos'], ['bebidas', 'Bebidas y cafetería'], ['menus', 'Carta y menús'],
  ['reservar', 'Reservar mesa'], ['area', 'Mi área'], ['info', 'Información']
];

/** Devuelve [{ id, nombre, visible }]: primero los guardados, después los que faltan. Los ids antiguos se ignoran. */
export function ordenAccesos(valor) {
  const todos = ACCESOS.map(([id, nombre]) => ({ id, nombre }));
  const conocidos = new Map(todos.map(x => [x.id, x]));
  const vistos = new Set();
  // Antes «Carta» era un icono aparte: si estaba visible y «Menús» oculto, el icono unido debe seguir viéndose.
  const crudo = String(valor || '').split(',').map(x => x.trim());
  if (crudo.includes('carta') && crudo.includes('-menus')) valor = crudo.map(x => (x === '-menus' ? 'menus' : x)).join(',');
  const dados = String(valor || '').split(',').map(x => x.trim()).filter(Boolean)
    .map(x => ({ id: x.replace(/^-/, ''), visible: !x.startsWith('-') }))
    .filter(x => conocidos.has(x.id) && !vistos.has(x.id) && vistos.add(x.id))
    .map(x => ({ ...conocidos.get(x.id), visible: x.visible }));
  return [...dados, ...todos.filter(x => !vistos.has(x.id)).map(x => ({ ...x, visible: true }))];
}

/** Nombres personales de los iconos: el texto guardado en Ajustes es JSON {id: nombre}. */
export function nombresAccesos(texto) {
  try { const n = JSON.parse(texto || '{}'); return n && typeof n === 'object' ? n : {}; } catch { return {}; }
}
