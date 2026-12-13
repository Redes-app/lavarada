/** Plano de mesas: cada mesa es un botón colocado por porcentajes; se arrastra si se pasa `alMover`. */
import { h } from '../shared/dom.js';

const limitar = n => Math.max(4, Math.min(96, Math.round(n)));
const NS = 'http://www.w3.org/2000/svg';

/**
 * mesas: mesas de la zona (x e y de 0 a 100).
 * estado(mesa): { clase, texto, color } y, si la mesa es divisible y se quieren ver sus mitades, { mitades: { a, b } } con lo mismo.
 * alTocar(mesa, mitad) al pulsar (mitad = 'a' | 'b' | undefined). alMover(mesa, x, y) al soltarla en otro sitio.
 * uniones: [{ color, ids }] para dibujar una línea entre las mesas juntas de una misma reserva.
 */
export function plano({ mesas, estado = () => ({}), alTocar, alMover, uniones = [], sinInteraccion = false }) {
  const caja = h('div', { class: 'plano', role: 'group', 'aria-label': 'Plano de mesas' },
    !mesas.length && h('p', { class: 'plano-vacio' }, 'Todavía no hay mesas en esta zona.'));

  // Líneas entre las mesas unidas: debajo de las mesas.
  const lineas = document.createElementNS(NS, 'svg');
  lineas.setAttribute('class', 'plano-uniones');
  lineas.setAttribute('viewBox', '0 0 100 100');
  lineas.setAttribute('preserveAspectRatio', 'none');
  lineas.setAttribute('aria-hidden', 'true');
  uniones.forEach(u => {
    const puntos = u.ids.map(id => mesas.find(m => m.id === id)).filter(Boolean).sort((a, b) => a.x - b.x || a.y - b.y);
    for (let i = 1; i < puntos.length; i++) {
      const l = document.createElementNS(NS, 'line');
      [['x1', puntos[i - 1].x], ['y1', puntos[i - 1].y], ['x2', puntos[i].x], ['y2', puntos[i].y]].forEach(([k, v]) => l.setAttribute(k, v));
      l.setAttribute('stroke', u.color);
      l.setAttribute('stroke-width', '7');
      l.setAttribute('stroke-linecap', 'round');
      l.setAttribute('opacity', '.55');
      l.setAttribute('vector-effect', 'non-scaling-stroke');
      lineas.append(l);
    }
  });
  caja.append(lineas);

  mesas.forEach(m => {
    const e = estado(m) || {};
    const pintar = (parte, ayuda) => ({ class: parte.clase || '', style: parte.color ? `--color:${parte.color}` : '' , ayuda });
    const posicion = ev => {
      const r = caja.getBoundingClientRect();
      return [limitar((ev.clientX - r.left) / r.width * 100), limitar((ev.clientY - r.top) / r.height * 100)];
    };
    let boton;
    if (e.mitades) {
      // Mesa divisible: dos mitades que se ocupan por separado y un nombre que la selecciona entera.
      const mitad = (letra, parte = {}) => h('button', {
        type: 'button', class: 'mitad ' + (parte.clase || ''), style: parte.color ? `--color:${parte.color}` : '',
        'aria-label': `Mesa ${m.nombre}, mitad ${letra.toUpperCase()}, ${Math.floor(m.plazas / 2)} plazas${parte.texto ? ', ' + parte.texto : ''}`,
        onclick: () => alTocar?.(m, letra)
      }, h('b', {}, letra.toUpperCase()), h('small', {}, `${Math.floor(m.plazas / 2)} pl.`), parte.texto && h('em', {}, parte.texto));
      boton = h('div', { class: 'mesa-plano dividida ' + (e.clase || ''), style: `left:${m.x}%;top:${m.y}%` },
        h('button', { type: 'button', class: 'nombre-mesa', onclick: () => alTocar?.(m) }, m.nombre, h('small', {}, ` · ${m.plazas}`)),
        h('div', { class: 'mitades' }, mitad('a', e.mitades.a), mitad('b', e.mitades.b)));
    } else {
      boton = h('button', {
        type: 'button', class: 'mesa-plano ' + (e.clase || '') + (alMover ? ' arrastrable' : '') + (m.divisible === 'si' ? ' es-divisible' : ''),
        style: `left:${m.x}%;top:${m.y}%` + (e.color ? `;--color:${e.color}` : ''),
        'aria-label': `Mesa ${m.nombre}, ${m.plazas} plazas${e.texto ? ', ' + e.texto : ''}`
      }, h('strong', {}, m.nombre), h('small', {}, `${m.plazas} pl.` + (m.divisible === 'si' ? ' · ½' : '')), e.texto && h('em', {}, e.texto));
      let gesto = null;
      let acabaDeMoverse = false;
      if (alMover) {
        boton.addEventListener('pointerdown', ev => { gesto = { x: ev.clientX, y: ev.clientY, movido: false }; boton.setPointerCapture(ev.pointerId); });
        boton.addEventListener('pointermove', ev => {
          if (!gesto) return;
          if (Math.abs(ev.clientX - gesto.x) + Math.abs(ev.clientY - gesto.y) > 6) gesto.movido = true;
          if (!gesto.movido) return;
          const [x, y] = posicion(ev);
          boton.style.left = x + '%';
          boton.style.top = y + '%';
        });
        boton.addEventListener('pointerup', ev => {
          if (!gesto) return;
          const movido = gesto.movido;
          gesto = null;
          if (!movido) return;
          acabaDeMoverse = true;
          setTimeout(() => { acabaDeMoverse = false; }, 80);
          alMover(m, ...posicion(ev));
        });
        boton.addEventListener('pointercancel', () => { gesto = null; });
        boton.addEventListener('keydown', ev => {
          const paso = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[ev.key];
          if (!paso) return;
          ev.preventDefault();
          alMover(m, limitar(Number(m.x) + paso[0]), limitar(Number(m.y) + paso[1]));
        });
      }
      boton.addEventListener('click', () => { if (!acabaDeMoverse) alTocar?.(m); });
    }
    if (sinInteraccion) boton.querySelectorAll?.('button').forEach(b => { b.tabIndex = -1; });
    caja.append(boton);
  });
  return caja;
}
