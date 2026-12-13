/** Plato estrella, sugerencias y recomendados del chef: solo el título; al tocarlo se ve su descripción. */
import { h, foto } from '../shared/dom.js';
import { euros } from '../shared/formato.js';
import { t, tc } from '../shared/idiomas.js';

/** Devuelve null si no hay nada que enseñar. */
export function chef(platos = [], sugerencias = []) {
  const disponibles = platos.filter(p => p.agotado !== 'si');
  const estrella = disponibles.find(p => p.estrella === 'si');
  const recomendados = disponibles.filter(p => p.recomendado === 'si' && p !== estrella);
  const elementos = [estrella && { ...estrella, esEstrella: true }, ...sugerencias, ...recomendados].filter(Boolean);
  if (!elementos.length) return null;

  const detalle = h('div', { class: 'chef-detalle', role: 'region', 'aria-live': 'polite', hidden: true });
  const botones = [];
  let abierto = null;

  const mostrar = (x, boton) => {
    const cerrar = abierto === x;
    abierto = cerrar ? null : x;
    botones.forEach(b => b.setAttribute('aria-expanded', String(!cerrar && b === boton)));
    detalle.hidden = cerrar;
    if (cerrar) return;
    const precio = x.precio !== '' && x.precio != null;
    detalle.replaceChildren(
      x.foto && foto(x.foto, tc(x.nombre), 'chef-detalle-foto'),
      x.esEstrella && h('p', { class: 'sello-estrella' }, '★ ' + t('Plato estrella')),
      h('h4', {}, tc(x.nombre), precio && h('span', { class: 'importe' }, ' · ' + euros(x.precio))),
      x.descripcion ? h('p', {}, tc(x.descripcion)) : h('p', { class: 'nota' }, t('Pregunta al personal por los detalles.')));
  };

  elementos.forEach(x => {
    // Con foto: tarjeta con la foto arriba. Sin foto: solo el nombre, sin iconos de relleno.
    const boton = h('button', { type: 'button', class: 'chef-plato' + (x.esEstrella ? ' es-estrella' : '') + (x.foto ? ' con-foto' : ''), 'aria-expanded': 'false' },
      x.foto && foto(x.foto, '', 'chef-foto'),
      h('span', { class: 'chef-texto' },
        x.esEstrella && h('span', { class: 'cinta-estrella' }, '★ ' + t('Estrella')),
        h('span', { class: 'chef-nombre' }, tc(x.nombre))));
    boton.addEventListener('click', () => mostrar(x, boton));
    botones.push(boton);
  });
  const tira = h('div', { class: 'chef-tira', role: 'group', 'aria-label': t('Hoy recomendamos') }, botones);
  // Puntitos: uno por tarjeta; se marca la que está más a la izquierda al deslizar.
  const puntos = h('div', { class: 'chef-puntos', 'aria-hidden': 'true' }, botones.map((_, i) => h('span', { class: i === 0 ? 'activo' : '' })));
  tira.addEventListener('scroll', () => {
    const margen = tira.getBoundingClientRect().left;
    const primero = botones.findIndex(b => b.getBoundingClientRect().right - margen > 24);
    [...puntos.children].forEach((p, i) => p.classList.toggle('activo', i === Math.max(primero, 0)));
  }, { passive: true });
  return h('aside', { class: 'chef' }, h('h3', {}, '★ ' + t('Hoy recomendamos')),
    tira, botones.length > 2 && puntos, detalle);
}
