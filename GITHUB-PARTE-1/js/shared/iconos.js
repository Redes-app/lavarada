/** Iconos de línea para los accesos de la portada. */
const TRAZOS = {
  estrella: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.8-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8z',
  chef: 'M7 14a4 4 0 1 1 1-7.8A4 4 0 0 1 16 6.2 4 4 0 1 1 17 14v6H7zM7 17h10',
  novedades: 'M5 9v6h3l5 4V5L8 9H5zM16 9.5a3.5 3.5 0 0 1 0 5',
  promociones: 'M4 12.5V5h7.5l8.5 8.5-7 7zM8.5 8.5h.01',
  tarjeta: 'M3.5 6.5h17v11h-17zM3.5 10.5h17M7 14.5h4',
  bebidas: 'M6 3h12l-1.2 7.5A4.8 4.8 0 0 1 12 14.5a4.8 4.8 0 0 1-4.8-4zM12 14.5V21M8 21h8',
  cafeteria: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v2M12 3v2',
  bocadillos: 'M3 11c0-3 4-5 9-5s9 2 9 5zM3 14h18M4 17h16a0 0 0 0 1 0 0 3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z',
  perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  menus: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 21V3c-2.5 2-3.5 6-3 10h3',
  carta: 'M4 5c3-1.5 5.5-1.5 8 0 2.5-1.5 5-1.5 8 0v14c-3-1.5-5.5-1.5-8 0-2.5-1.5-5-1.5-8 0zM12 5v14',
  reservar: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M9 16l2 2 4-4',
  info: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  horarios: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  preguntas: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8v.2'
};

/** Iconos sencillos de redes sociales (trazo, no logotipos oficiales). */
export const REDES = {
  instagram: ['Instagram', 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.2 6.8h.01'],
  facebook: ['Facebook', 'M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z'],
  tiktok: ['TikTok', 'M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.5 2 4 4.5 4.2'],
  youtube: ['YouTube', 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9v6l5-3z'],
  x: ['X', 'M5 4l14 16M19 4L5 20'],
  tripadvisor: ['TripAdvisor', 'M2.5 10h5M16.5 10h5M7.5 12a3.5 3.5 0 1 0 .01 0zM16.5 12a3.5 3.5 0 1 0 .01 0zM7.5 10C9 7.8 15 7.8 16.5 10'],
  whatsapp: ['WhatsApp', 'M4 20l1.3-4.2A8 8 0 1 1 8.4 18.8zM9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.5-1.8-1.3-2.3-2.3l.8-1-1-2z'],
  telegram: ['Telegram', 'M21 4L3 11l6 2 2 6 3-4 5 3zM9 13l8-6'],
  linkedin: ['LinkedIn', 'M5 9v10M5 5v.01M10 19V9m0 4a4 4 0 0 1 8 0v6'],
  pinterest: ['Pinterest', 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM10 17l2-8M10.5 9.5a2.5 2.5 0 1 1 1.5 3.5'],
  web: ['Web', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
  otra: ['Enlace', 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1']
};

export function icono(nombre) {
  const plantilla = document.createElement('template');
  plantilla.innerHTML = `<svg class="icono-acceso" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[nombre] || REDES[nombre]?.[1]}"/></svg>`;
  return plantilla.content.firstChild;
}
