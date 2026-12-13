import { campo } from './formulario.js';
import { vistaColeccion } from './coleccion.js';

export function vistaGaleria(...argumentos) {
  return vistaColeccion({
    tipo: 'foto', lista: 'fotos', titulo: 'Fotos', singular: 'foto', nuevo: 'Nueva foto', anadir: 'Subir foto', fotoObligatoria: true,
    ayuda: 'Las fotos del bar que se ven en el inicio de la app.',
    nombre: f => f.titulo || 'Foto sin pie',
    detalle: () => '',
    campos: f => [campo('Pie de foto (opcional)', { name: 'titulo', value: f.titulo, maxlength: '80' })]
  }, ...argumentos);
}
