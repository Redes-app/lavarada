/** Elegir el aspecto que tiene el menú en la app de los clientes. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

const PLANTILLAS = [
  ['clasica', 'Clásica', 'Centrada, con el precio destacado. La de siempre.'],
  ['elegante', 'Elegante', 'Marco dorado y títulos con filetes, como una carta de restaurante.'],
  ['pizarra', 'Pizarra', 'Fondo oscuro tipo pizarra, con letra clara: muy de bar de playa.'],
  ['minimal', 'Minimal', 'Blanca, limpia y alineada a la izquierda, con el precio a la derecha.']
];

export function panelPlantilla(datos, token, alFallar) {
  let actual = datos.ajustes.plantillaMenu || 'clasica';
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const botones = PLANTILLAS.map(([id, nombre, descripcion]) => h('button', {
    type: 'button', class: 'plantilla', 'aria-pressed': String(id === actual),
    onclick: async () => {
      botones.forEach(b => { b.disabled = true; });
      try {
        await api.guardarPlantillaMenu(token, id);
        actual = datos.ajustes.plantillaMenu = id;
        botones.forEach((b, i) => b.setAttribute('aria-pressed', String(PLANTILLAS[i][0] === id)));
        aviso.className = 'mensaje bien';
        aviso.textContent = `Plantilla «${nombre}» guardada. Ya la ven los clientes.`;
      } catch (e) { aviso.className = 'mensaje mal'; aviso.textContent = e.codigo === 'ACCION' ? 'Para usar plantillas hay que actualizar antes Apps Script.' : e.message; alFallar(e); }
      botones.forEach(b => { b.disabled = false; });
    }
  }, h('strong', {}, nombre), h('span', {}, descripcion)));
  return h('details', { class: 'tarjeta' }, h('summary', {}, 'Plantilla del menú en la app'),
    h('div', { class: 'plantillas' }, botones), aviso,
    h('a', { class: 'boton linea', href: '/#menus', target: '_blank', rel: 'noopener' }, 'Ver cómo queda en la app'));
}

const TEMAS = [
  ['mediterraneo', 'Mediterráneo', 'Luminoso: fondo claro, azul mar y detalles dorados.'],
  ['clasico', 'Clásico', 'Azul profundo y oscuro en cabecera y barra, como la versión anterior.'],
  ['arena', 'Arena', 'Tonos cálidos de arena y terracota.'],
  ['coral', 'Coral', 'Rosas y corales, alegre y veraniego.'],
  ['oliva', 'Oliva', 'Verdes suaves, natural y fresco.'],
  ['blanco', 'Blanco y gris', 'Muy limpio y sobrio, con un toque de verde azulado.']
];

/** Colores de la app y dibujo del mar con barquitos en el inicio. */
export function panelAspecto(datos, token, alFallar) {
  let tema = datos.ajustes.tema || 'mediterraneo';
  let paisaje = datos.ajustes.paisaje === 'no' ? 'no' : 'si';
  const aviso = h('p', { class: 'mensaje', role: 'status' });
  const guardar = async () => {
    try {
      await api.guardarAspecto(token, tema, paisaje);
      datos.ajustes.tema = tema; datos.ajustes.paisaje = paisaje;
      aviso.className = 'mensaje bien'; aviso.textContent = 'Guardado. Ya lo ven los clientes.';
    } catch (e) { aviso.className = 'mensaje mal'; aviso.textContent = e.codigo === 'ACCION' ? 'Hay que actualizar antes Apps Script.' : e.message; alFallar(e); }
  };
  const botones = TEMAS.map(([id, nombre, descripcion]) => h('button', {
    type: 'button', class: 'plantilla', 'aria-pressed': String(id === tema),
    onclick: async () => {
      tema = id;
      botones.forEach((b, i) => b.setAttribute('aria-pressed', String(TEMAS[i][0] === id)));
      await guardar();
    }
  }, h('strong', {}, nombre), h('span', {}, descripcion)));
  const casilla = h('input', {
    type: 'checkbox', checked: paisaje === 'si',
    onchange: async () => { paisaje = casilla.checked ? 'si' : 'no'; await guardar(); }
  });
  return h('section', { class: 'tarjeta' }, h('h3', {}, 'Aspecto de la app'),
    h('div', { class: 'plantillas' }, botones),
    h('label', { class: 'casilla' }, casilla, ' Mostrar el dibujo del mar con barquitos en el inicio'),
    h('p', { class: 'nota' }, 'Para cambiarlo por una foto tuya, ve a «Textos y portada» y sube la foto de portada.'),
    aviso);
}
