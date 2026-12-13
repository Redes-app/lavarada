/** Crea elementos sin interpretar texto como HTML. */
export function h(etiqueta, atributos = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...hijos.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return el;
}
export const $ = selector => document.querySelector(selector);
/** Foto subida desde administración. Devuelve null si no hay. */
export const foto = (direccion, descripcion, clase = 'foto') => direccion
  ? h('img', { class: clase, src: direccion, alt: descripcion, loading: 'lazy', referrerpolicy: 'no-referrer' })
  : null;
