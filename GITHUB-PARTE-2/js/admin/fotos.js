/** Selector de foto: la reduce en el móvil antes de enviarla. */
import { h, foto } from '../shared/dom.js';

const LADO_MAXIMO = 1400;

async function cargar(archivo, usar) {
  const direccion = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = direccion;
    await imagen.decode();
    return usar(imagen);
  } catch {
    throw new Error('No se puede leer esa foto. Prueba con una en formato JPG o PNG.');
  } finally {
    URL.revokeObjectURL(direccion);
  }
}

function dibujar(imagen, lado, fondo) {
  const escala = Math.min(1, lado / Math.max(imagen.naturalWidth, imagen.naturalHeight));
  const lienzo = h('canvas', {});
  lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
  lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
  const c = lienzo.getContext('2d');
  if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, lienzo.width, lienzo.height); }
  c.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return lienzo;
}

export const reducirFoto = archivo => cargar(archivo,
  imagen => dibujar(imagen, LADO_MAXIMO, '#fff').toDataURL('image/jpeg', .82));

/** El logotipo conserva la transparencia y se reduce hasta caber en la hoja de datos. */
export const reducirLogo = archivo => cargar(archivo, imagen => {
  for (let lado = 600; lado >= 150; lado -= 50) {
    const url = dibujar(imagen, lado).toDataURL('image/png');
    if (url.split(',')[1].length <= 45000) return url;
  }
  throw new Error('Logotipo demasiado complejo');
});

export function selectorFoto(actual, obligatoria, { reducir = reducirFoto, etiqueta = 'Foto' } = {}) {
  let preparada = Promise.resolve('');
  let quitar = false;
  const vista = h('div', {}, foto(actual, 'Foto actual'));
  const boton = actual && !obligatoria && h('button', {
    type: 'button', class: 'quitar',
    onclick: () => { quitar = true; preparada = Promise.resolve(''); entrada.value = ''; vista.replaceChildren(); boton.hidden = true; }
  }, `Quitar: ${etiqueta.toLowerCase()}`);
  const entrada = h('input', {
    type: 'file', accept: 'image/*',
    onchange: () => {
      const archivo = entrada.files[0];
      preparada = archivo ? reducir(archivo) : Promise.resolve('');
      preparada.then(
        url => { if (url) { quitar = false; vista.replaceChildren(foto(url, 'Foto elegida')); } },
        e => vista.replaceChildren(h('p', { class: 'mensaje mal' }, e.message)));
    }
  });
  return {
    nodo: h('div', { class: 'selector-foto' }, h('label', { class: 'campo' }, actual ? `Cambiar: ${etiqueta.toLowerCase()}` : etiqueta, entrada), vista, boton),
    valor: async () => {
      const url = await preparada;
      return { fotoNueva: url.split(',')[1] || '', quitarFoto: quitar ? 'si' : 'no' };
    }
  };
}
