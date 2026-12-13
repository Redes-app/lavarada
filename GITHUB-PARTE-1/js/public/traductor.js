/** Idioma elegido y traducción de lo que escribe el equipo, con copia en el móvil. */
import { api } from '../api/api.js';
import { IDIOMAS, idioma, ponerContenido } from '../shared/idiomas.js';

const CLAVE = 'laVarada.idioma';

const leer = clave => { try { return localStorage.getItem(clave); } catch { return null; } };
const escribir = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch { /* solo en memoria */ } };

/** El elegido la última vez; si es la primera, el del móvil. */
export function idiomaInicial() {
  const codigo = leer(CLAVE) || String(navigator.language || 'es').slice(0, 2).toLowerCase();
  return Object.hasOwn(IDIOMAS, codigo) ? codigo : 'es';
}
export const recordarIdioma = codigo => escribir(CLAVE, codigo);

/** Pide las traducciones aprobadas; lo que no lo esté se sigue viendo en castellano. */
export async function traducir(repintar, { soloCopia = false } = {}) {
  const codigo = idioma();
  if (codigo === 'es') return;
  const clave = `${CLAVE}.${codigo}`;
  const usar = textos => {
    // Si entretanto se ha cambiado de idioma, esta respuesta ya no sirve.
    if (idioma() !== codigo) return;
    ponerContenido(textos);
    repintar();
  };
  try { usar(JSON.parse(leer(clave)) || {}); } catch { /* copia ilegible */ }
  if (soloCopia) return;
  try {
    const { textos } = await api.obtenerTraducciones(codigo);
    escribir(clave, JSON.stringify(textos));
    usar(textos);
  } catch (e) {
    // Sin traducción se siguen viendo los textos originales.
    console.warn(e.message);
  }
}
