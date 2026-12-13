/** Botón flotante para volver arriba; aparece al bajar por una pantalla larga. */
import { h } from './dom.js';

const DESDE = 500;

export function botonSubir() {
  const boton = h('button', {
    type: 'button', class: 'subir', hidden: true, 'aria-label': 'Volver arriba',
    onclick: () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, '↑');
  addEventListener('scroll', () => { boton.hidden = scrollY < DESDE; }, { passive: true });
  document.body.append(boton);
  return boton;
}
