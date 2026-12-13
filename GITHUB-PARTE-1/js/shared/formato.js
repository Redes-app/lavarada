import { marca } from './marca.js';

export const telefono = n => String(n).replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4');
export const euros = n => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n));
export const enlaceWhatsApp = (numero, texto) => `https://wa.me/34${numero}?text=${encodeURIComponent(texto)}`;
export const enlaceMapa = direccion => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${marca.nombre}, ${direccion}`);
