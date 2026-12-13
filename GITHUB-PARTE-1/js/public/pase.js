/** Pase de láminas: una a la vez, avanza solo y también se puede deslizar. */
import { h } from '../shared/dom.js';

/** Tras tocar el pase se espera más antes de seguir avanzando. */
const PAUSA_MS = 8000;

export function pase(laminas, cada = 4000) {
  const pista = h('div', { class: 'pista' }, laminas);
  if (laminas.length < 2) return h('div', { class: 'pase' }, pista);

  let quietaHasta = 0;
  const pausar = () => { quietaHasta = Date.now() + PAUSA_MS; };
  const actual = () => Math.round(pista.scrollLeft / (pista.clientWidth || 1));
  const ir = (n, suave = true) => pista.scrollTo({ left: n * pista.clientWidth, behavior: suave ? 'smooth' : 'auto' });
  const puntos = laminas.map((x, i) => h('button', {
    type: 'button', 'aria-label': `${i + 1} / ${laminas.length}`, 'aria-current': i === 0 ? 'true' : null,
    onclick: () => { pausar(); ir(i); }
  }));
  pista.addEventListener('scroll', () => {
    const n = actual();
    puntos.forEach((p, i) => p.toggleAttribute('aria-current', i === n));
  }, { passive: true });
  ['pointerdown', 'touchstart', 'wheel'].forEach(e => pista.addEventListener(e, pausar, { passive: true }));

  // Quien pide menos movimiento en su móvil pasa las láminas a mano.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reloj = setInterval(() => {
      // Al repintar la pantalla este pase desaparece y su reloj se detiene.
      if (!pista.isConnected) return clearInterval(reloj);
      // No avanza mientras alguien está leyendo un texto que ha desplegado.
      if (document.hidden || Date.now() < quietaHasta || pista.querySelector('details[open]')) return;
      const siguiente = (actual() + 1) % laminas.length;
      ir(siguiente, siguiente !== 0);
    }, cada);
  }

  return h('div', { class: 'pase' }, pista, h('div', { class: 'puntos' }, puntos));
}
