/**
 * Asistente de descripciones, gratuito y sin conexión a ninguna IA.
 * Redacta solo con los ingredientes que escribe el equipo: no inventa ninguno ni añade calificativos.
 */
const FRASES = [
  l => `Con ${l}.`,
  l => `${l.charAt(0).toUpperCase()}${l.slice(1)}.`,
  l => `Preparamos este plato con ${l}.`,
  l => `Disfruta de este plato con ${l}.`
];

function enumerar(partes) {
  if (partes.length < 2) return partes.join('');
  const ultima = partes.at(-1);
  const y = /^h?i(?![aeou])/i.test(ultima) ? 'e' : 'y';
  return `${partes.slice(0, -1).join(', ')} ${y} ${ultima}`;
}

/** Devuelve '' si no hay ingredientes. Cada «intento» ofrece otra redacción. */
export function describir(ingredientes, intento = 0) {
  const partes = ingredientes.split(/[,;\n]+/)
    .map(x => x.trim().replace(/\.+$/, '').replace(/^y /i, ''))
    .filter(Boolean)
    .map(x => x.charAt(0).toLowerCase() + x.slice(1));
  return partes.length ? FRASES[intento % FRASES.length](enumerar(partes)) : '';
}
