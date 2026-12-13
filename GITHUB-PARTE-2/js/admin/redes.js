/** Redes sociales que se enseñan como iconos en «Síguenos». Instagram y Facebook siguen en Ajustes. */
import { h } from '../shared/dom.js';
import { REDES } from '../shared/iconos.js';
import { campo, desplegable } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

const TIPOS = Object.keys(REDES).filter(t => t !== 'instagram' && t !== 'facebook');

export function vistaRedes(datos, token, alFallar, repintar) {
  if (!datos.redes) return [h('h2', {}, 'Redes sociales'), h('p', { class: 'tarjeta' }, 'Para usarlas hay que actualizar antes Apps Script y ejecutar instalar.')];
  return vistaColeccion({
    tipo: 'red', lista: 'redes', titulo: 'Redes sociales', singular: 'red', nuevo: 'Nueva red', anadir: 'Añadir red',
    ayuda: 'Los clientes ven solo el icono en «Síguenos». Instagram y Facebook se cambian en Ajustes; aquí añades TikTok, YouTube, TripAdvisor, WhatsApp u otras.',
    noFoto: true,
    nombre: r => r.nombre,
    detalle: r => `${REDES[r.tipo]?.[0] || 'Enlace'} · ${r.url}`,
    campos: r => [
      h('label', { class: 'campo' }, 'Red', h('select', { name: 'tipo' }, TIPOS.map(t => h('option', { value: t, selected: t === (r.tipo || 'tiktok') }, REDES[t][0])))),
      campo('Nombre que verá el lector de pantalla', { name: 'nombre', value: r.nombre || '', required: true, maxlength: '30', placeholder: 'TikTok de La Varada' }),
      campo('Enlace completo (empieza por https://)', { name: 'url', value: r.url || '', required: true, maxlength: '300', type: 'url', placeholder: 'https://www.tiktok.com/@tuperfil' }),
      campo('Posición (los números bajos salen primero)', { name: 'orden', type: 'number', value: r.orden || '100', min: '1', max: '999' })
    ]
  }, datos, token, alFallar, repintar);
}
