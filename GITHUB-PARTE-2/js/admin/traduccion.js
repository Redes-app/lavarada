/**
 * Las traducciones son automáticas: al guardar, la app traduce sola lo nuevo a catalán, inglés,
 * francés y alemán (con glosario culinario). Aquí solo quedan los avisos que lo explican.
 */
import { h } from '../shared/dom.js';

/** Aviso corto para las pantallas donde se escribe contenido. */
export const avisoTraduccion = () => h('p', { class: 'nota traduccion-auto' },
  '🌍 Se traduce solo a catalán, inglés, francés y alemán al guardar. No tienes que hacer nada.');
