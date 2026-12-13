/** Marca activa de la app: nombre, logotipo y colores elegidos en el panel de propietaria. */
export const COLORES = { colorPrincipal: '#0f4c81', colorSecundario: '#00ae95', colorDestacado: '#d9ae55' };
const LOGO = '/assets/logos/la-varada.png';

export const marca = {
  nombre: 'La Varada', ...COLORES, logo: '',
  titulo: 'El atardecer se disfruta junto al mar',
  descripcion: 'Bebidas y tapas en el Puerto Deportivo de Roda de Berà.',
  etiquetas: '#LaVarada #RodaDeBera #CostaDorada #ComerJuntoAlMar #SunsetBar',
  portada: '', verMenus: 'si', verCarta: 'si', verReservas: 'si', verTarjeta: 'si'
};

export const logo = () => marca.logo ? 'data:image/png;base64,' + marca.logo : LOGO;

/** Mezcla un color con negro; `cantidad` va de 0 a 1. */
export const oscurecer = (color, cantidad) => '#' + [1, 3, 5]
  .map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - cantidad)).toString(16).padStart(2, '0')).join('');

/** Tonos derivados que usan las pantallas y la imagen para redes. */
export function tonos() {
  const propio = (campo, derivado, original) => marca[campo] === COLORES[campo] ? original : derivado(marca[campo]);
  return {
    azul: marca.colorPrincipal,
    noche: propio('colorPrincipal', c => oscurecer(c, .45), '#082a4a'),
    turquesa: marca.colorSecundario,
    turquesaTexto: propio('colorSecundario', c => oscurecer(c, .45), '#00705f'),
    oro: marca.colorDestacado,
    oroTexto: propio('colorDestacado', c => oscurecer(c, .5), '#835f12')
  };
}

export function aplicarMarca(recibida) {
  if (recibida) Object.assign(marca, recibida);
  const t = tonos();
  const estilo = document.documentElement.style;
  estilo.setProperty('--azul', t.azul);
  estilo.setProperty('--noche', t.noche);
  estilo.setProperty('--turquesa', t.turquesa);
  estilo.setProperty('--turquesa-texto', t.turquesaTexto);
  estilo.setProperty('--oro', t.oro);
  estilo.setProperty('--oro-texto', t.oroTexto);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.noche);
  document.querySelectorAll('img[data-logo]').forEach(img => {
    img.setAttribute('src', logo());
    img.setAttribute('alt', marca.nombre);
    img.removeAttribute('width');
    img.removeAttribute('height');
  });
}
