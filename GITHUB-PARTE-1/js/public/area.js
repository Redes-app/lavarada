/** Mi área: lo personal del cliente (tarjeta de fidelidad, perfil) y las promociones. */
import { h } from '../shared/dom.js';
import { t, tc } from '../shared/idiomas.js';
import { icono } from '../shared/iconos.js';
import { marca } from '../shared/marca.js';
import { nombresAccesos } from '../shared/modulosInicio.js';
import { titulo } from './componentes.js';
import { bloqueAvisos } from './avisos.js';

const enlace = (nombre, texto, destino) => h('a', { class: 'acceso', href: destino }, icono(nombre), h('span', {}, texto));

export function vistaArea(datos) {
  const nombre = nombresAccesos(datos?.ajustes?.accesosNombres).area;
  const hayPromociones = (datos?.novedades || []).some(n => n.tipo === 'Promoción');
  return [
    titulo(nombre ? tc(nombre) : t('Mi área'), t('Lo tuyo en {0}', marca.nombre)),
    h('nav', { class: 'accesos', 'aria-label': t('Mi área') },
      marca.verTarjeta === 'si' && datos?.promociones?.length > 0 && enlace('tarjeta', t('Mi tarjeta'), '#tarjeta'),
      enlace('perfil', t('Mi perfil'), '#perfil'),
      hayPromociones && enlace('promociones', t('Promociones'), '#promociones')),
    bloqueAvisos(datos)
  ];
}
