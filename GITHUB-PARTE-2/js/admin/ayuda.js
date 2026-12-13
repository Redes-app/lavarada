/** Ayuda «?» de cada pantalla del panel: para qué sirve, cómo se usa y, si lo hay, un vídeo corto sin sonido. */
import { h } from '../shared/dom.js';

/** Los vídeos están en /videos/<nombre>.mp4; si un archivo no existe, simplemente no se ve el vídeo. */
export const AYUDA = {
  inicio: { para: 'Elige qué bloques salen en la pantalla de inicio de la app y en qué orden.', pasos: ['Usa las flechas ↑ ↓ para subir o bajar un bloque.', 'Pulsa el ojo para ocultarlo o mostrarlo.', 'Los cambios se ven en la app en unos segundos.'] },
  menu: { para: 'Aquí escribes el menú del día y lo publicas para los clientes y para las redes.', pasos: ['Escribe los primeros, segundos y postres; las traducciones y los alérgenos se ponen solos.', 'Pulsa Guardar para que lo vea el cliente.', 'Usa «Publicar en redes» para tener la imagen y el texto listos.'] },
  categorias: { para: 'Pon la foto que sale en cada categoría de la carta.', pasos: ['Abre la categoría.', 'Sube una foto (se ajusta sola).', 'Para quitarla, usa «Quitar foto».'] },
  especiales: { para: 'Menús que no son los de cada día: grupos, Navidad, Sant Joan…', pasos: ['Crea el menú y ponle fecha si quieres.', 'Cada menú especial tiene su icono en la app.', 'Bórralo o escóndelo cuando acabe.'] },
  tarjetas: { para: 'Sellos de la tarjeta de fidelidad: poner sellos a un cliente y canjear premios.', pasos: ['Escribe o pega el código del cliente.', 'Pulsa «Poner sello».', 'Cuando complete una promoción, pulsa «Canjear».'] },
  promociones: { para: 'Define los premios de la tarjeta de sellos (por ejemplo, cada 3 vermuts, uno gratis).', pasos: ['Crea la promoción y cuántos sellos necesita.', 'Pon el premio y, si quieres, las fechas.', 'Puedes tener varias a la vez.'] },
  reservas: { para: 'El libro de reservas: contestar solicitudes, asignar mesa, recordar y pedir reseñas.', pasos: ['Las solicitudes nuevas salen «pendientes»: confírmalas por WhatsApp con el botón.', 'Para pasar el día a otra persona del equipo, usa «Enviar el plano con las reservas».', 'Con el desplegable del aforo limitas las personas por hora y cierras días.', 'Arriba salen los recordatorios de mañana y la petición de reseñas, con el WhatsApp ya escrito.'], video: 'reservas' },
  /* Dentro de cada pestaña */
  'cartas.tarjetas': { para: 'Aquí decides qué cartas tiene la app: Bebidas, Cafetería, Bocadillos… o las que inventes.', pasos: ['Pulsa «Crear una carta nueva» y ponle nombre.', 'Elige en qué icono del inicio sale y, si quieres, su horario.', 'Con «Ver las categorías…» entras a sus categorías y suplementos.'], video: 'miscartas' },
  'cartas.seccion': { para: 'Las categorías y productos de esta carta (por ejemplo Cervezas, Cafés, Bocadillos fríos).', pasos: ['Crea una categoría; debajo sale su recuadro dorado de suplementos y notas.', 'Escribe ahí los suplementos de esa categoría (uno por línea) y pulsa Guardar.', 'Añade productos con su precio; puedes ocultar los que no haya hoy.'], video: 'suplementos' },
  'cartas.comida': { para: 'Esta es la carta de comida. Sus platos se editan en «Carta y menús › Carta».', pasos: ['Aquí solo cambias su foto de portada y su horario, en «Mis cartas».', 'Para los platos y sus suplementos, ve a «Carta».'] },
  'clientes.clientes': { para: 'La lista de personas que han creado su perfil en la app.', pasos: ['Busca por nombre o usa los filtros (los que quieren promociones, los que cumplen años este mes…).', 'Pulsa un cliente para ver sus datos y escribirle por WhatsApp.', 'Puedes descargar la lista en Excel.'], video: 'listaclientes' },
  'clientes.enviar': { para: 'Envía una promoción, evento, menú especial o novedad a quienes aceptaron recibirlas.', pasos: ['Elige el tipo, escribe el mensaje y, si quieres, sube un cartel o elige platos de la carta.', 'Marca por dónde sale: correo, WhatsApp o aviso en el móvil.', 'Pulsa enviar. Solo les llega a quienes aceptaron promociones.'], video: 'clientes' },
  'clientes.cumples': { para: 'Quién cumple años y el obsequio que se les regala.', pasos: ['Escribe el obsequio (por ejemplo, un postre) y cuántos días vale.', 'Cada mañana te llega por correo el mensaje de felicitación para WhatsApp.', 'Aquí ves los próximos cumpleaños.'], video: 'cumples' },
  mesas: { para: 'Dibuja las zonas y las mesas de tu local para asignarlas a las reservas.', pasos: ['Crea una zona (terraza, interior…).', 'Añade las mesas y arrástralas a su sitio.', 'Para unir mesas, elígelas en la reserva.'] },
  fijos: { para: 'Platos que están siempre en el menú del día, sin escribirlos cada vez.', pasos: ['Añade el plato en su apartado.', 'Elige si va arriba o abajo.', 'Quítalo un día concreto desde el menú del día.'] },
  sugerencias: { para: 'Las sugerencias del chef que salen en la app. Las escribes tú.', pasos: ['Escribe la sugerencia y, si quieres, una foto.', 'Ordénalas con las flechas.', 'Bórrala cuando ya no esté.'] },
  carta: { para: 'La carta: platos, precios, fotos y los suplementos y notas de cada categoría.', pasos: ['Cada categoría tiene debajo su recuadro dorado «Suplementos y notas».', 'Abre «Ver y editar» para cambiar platos y precios.', 'Los platos agotados se marcan con un toque.'], video: 'suplementos' },
  novedades: { para: 'Eventos y promociones que salen en la portada de la app.', pasos: ['Escribe el título y el texto.', 'Ponle una foto si tienes un cartel.', 'Bórralo cuando pase.'] },
  preguntas: { para: 'Preguntas frecuentes de los clientes (aparcamiento, mascotas…).', pasos: ['Escribe pregunta y respuesta.', 'Se traducen solas.', 'Ordénalas con las flechas.'] },
  fotos: { para: 'La galería de fotos del bar que pasa en la app.', pasos: ['Sube las fotos.', 'Bórralas con la papelera.', 'Mejor fotos horizontales y claras.'] },
  precios: { para: 'Precio del menú entre semana y de fin de semana.', pasos: ['Cambia el importe.', 'Pulsa Guardar.', 'Se actualiza en la app y en las imágenes.'] },
  horarios: { para: 'Días y horas de apertura y de cocina.', pasos: ['Cambia las horas de cada día.', 'Los días iguales se agrupan solos.', 'Las horas de reserva salen de aquí.'] },
  traducciones: { para: 'Revisa o corrige a mano cómo se ve la app en otros idiomas.', pasos: ['Busca el texto.', 'Corrige la traducción.', 'Pulsa Guardar.'] },
  estadisticas: { para: 'Visitas, instalaciones y reservas, de forma sencilla.', pasos: ['Elige el periodo.', 'Mira qué se visita más.', 'No muestra datos personales.'] },
  qr: { para: 'Carteles con el código QR: pequeño para las mesas y grande para el cristal.', pasos: ['Elige el tamaño.', 'Cambia el texto si quieres.', 'Descarga en PNG o PDF e imprime.'] },
  ajustes: { para: 'Teléfono, correo, redes, dirección de la app y enlace de reseñas de Google.', pasos: ['Rellena los datos y pulsa Guardar.', '«Dirección de la app» sirve para el enlace de cancelar reservas.', 'El enlace de reseñas se usa para pedir opiniones por WhatsApp.'] },
  comprobar: { para: 'Revisa en un toque que todo esté en marcha y te dice qué hacer si algo falla.', pasos: ['Se comprueba solo al entrar.', 'Verde = bien, naranja = revisar, rojo = falla.', 'Cada aviso lleva «Qué hacer».'] },
  clave: { para: 'Cambiar tu contraseña.', pasos: ['Escribe la actual y la nueva.', 'Pulsa Cambiar.', 'Anótala en un sitio seguro.'] },
  marca: { para: 'Nombre, logotipo y colores de la app.', pasos: ['Cambia lo que quieras.', 'Pulsa Guardar.', 'Se ve en toda la app.'] },
  portada: { para: 'La foto y las frases de la portada y los hashtags para redes.', pasos: ['Cambia el texto o la foto.', 'Pulsa Guardar.', 'Se ve en el inicio de la app.'] },
  funciones: { para: 'Activar o desactivar apartados enteros de la app.', pasos: ['Marca o desmarca el apartado.', 'Pulsa Guardar.', 'Lo desactivado deja de verse para el cliente.'] },
  usuarios: { para: 'Quién entra en este panel y con qué contraseña.', pasos: ['Crea un usuario.', 'Si olvida la clave, pon una nueva.', 'Borra los que ya no usen el panel.'] },
  avisos: { para: 'Preparar los avisos en el móvil de los clientes. Es opcional y se hace una sola vez.', pasos: ['Sigue los pasos de la pantalla.', 'Sin esto, las comunicaciones salen por correo y WhatsApp.'] },
  copias: { para: 'Copias de seguridad de todos tus datos en tu Google Drive.', pasos: ['Cada domingo se hace una sola.', '«Copiar ahora» hace otra en el momento.', '«Restaurar» devuelve los datos a como estaban en esa fecha.'], video: 'copias' }
};

export function botonAyuda(id) {
  const a = AYUDA[id];
  if (!a) return null;
  return h('details', { class: 'ayuda-pantalla' },
    h('summary', { 'aria-label': 'Ayuda de esta pantalla' }, '?  ¿Para qué sirve esto?'),
    h('p', {}, a.para),
    h('ol', {}, a.pasos.map(x => h('li', {}, x))),
    a.video && h('video', { class: 'ayuda-video', controls: '', muted: '', playsinline: '', preload: 'none', src: `/videos/${a.video}.mp4`, 'aria-label': 'Vídeo de ayuda' }));
}

/* ───── «?» en cada bloque: se pone solo junto a los títulos de abajo y explica ese bloque ───── */
const B = (para, ...pasos) => ({ para, pasos });
export const AYUDA_BLOQUES = {
  'Contacto y redes': B('Teléfono, correo, redes y direcciones que usa la app.'),
  'Festivos (menú de fin de semana)': B('Los días que escribas aquí usan el menú y el precio de fin de semana, aunque sean entre semana.', 'Una fecha por línea, con el formato que te indica el campo.'),
  'Cada día': B('Lo que usas más: menú del día, reservas, clientes…'),
  'Lo último que has tocado': B('Atajos a los últimos apartados que abriste, para volver rápido.'),
  'Todo, por apartados': B('Todo lo que se puede cambiar en la app, ordenado igual que los iconos que ve el cliente.'),
  'Propietaria': B('Cosas que solo cambias tú: usuarios, copias de seguridad, funciones y marca.'),
  'Paso 1 · Claves': B('Prepara las claves para los avisos en el móvil. Se hace una sola vez.'),
  'Paso 2 · Crear el programa en Cloudflare': B('Crea el pequeño programa gratuito que envía los avisos a los móviles.'),
  'Paso 3 · Dirección del programa': B('Pega aquí la dirección que te da Cloudflare al crear el programa.'),
  'Paso 4 · Probar': B('Envía un aviso de prueba a tu móvil para ver que llega.'),
  'Mover a otra sección': B('Cambia esta categoría de carta, por ejemplo de Bebidas a Cafetería.'),
  'Borrar la categoría': B('Borra la categoría con todo lo que tiene dentro. No se puede deshacer.'),
  'Descargar en Excel': B('Te baja la carta en Excel para revisarla o pasarla a otra persona.'),
  'Alérgenos sin confirmar': B('Platos cuyos alérgenos puso la app sola y nadie ha revisado todavía. Compruébalos y confírmalos.'),
  'Alérgenos': B('Marca los alérgenos de este plato. La app propone los que cree, tú quitas o añades.'),
  'También aparece en': B('Un mismo plato puede estar en varias categorías: marca aquí en cuáles.'),
  'Vaciar la carta': B('Borra todos los platos de golpe, por ejemplo antes de subir una carta nueva en Excel. No se puede deshacer.'),
  'Importar carta desde Excel': B('Sube la carta entera desde un Excel con la plantilla de la app.', 'Descarga primero la plantilla, rellénala y súbela.'),
  'Importar desde Excel': B('Sube los productos desde un Excel con la plantilla de la app.'),
  'Ver más': B('Muestra todos los datos de este cliente.'),
  'Elegir platos o categorías de la carta': B('Añade al mensaje platos o categorías que ya tienes en la carta, sin escribirlos.'),
  'Enviar una comunicación': B('Escribe aquí el mensaje que quieres mandar a tus clientes.'),
  'Enviar por': B('Elige los canales: correo, WhatsApp o aviso en el móvil. Solo les llega a quienes aceptaron promociones.'),
  'Enviar por WhatsApp': B('Lista de clientes para escribirles por WhatsApp uno a uno. Pulsa, envía y se marca con ✓.'),
  'Historial de envíos': B('Lo último que has enviado y a cuántas personas.'),
  'Obsequio de cumpleaños': B('Lo que regalas por su cumpleaños y cuántos días puede usarlo el cliente.'),
  'Próximos 30 días': B('Quién cumple años en el próximo mes.'),
  'Copias guardadas': B('Las últimas copias de seguridad. Puedes abrirlas o restaurar los datos a ese día.'),
  'Carteles para imprimir': B('Textos y tamaños de los carteles con el QR: pequeño para mesas, grande para el cristal.'),
  'Platos del menú': B('Los platos de este menú especial, por apartados.'),
  'Juntar días con el mismo horario': B('Si varios días abren igual, se muestran juntos en la app (de lunes a jueves…).'),
  'Cambiar el nombre de los iconos': B('Cambia el texto que sale bajo cada icono del inicio.'),
  'Iconos de acceso': B('Los iconos grandes del inicio. Ordénalos con las flechas o escóndelos con el ojo.'),
  'Bloques de la pantalla': B('Los bloques de debajo de los iconos (novedades, galería…). Ordénalos y escóndelos.'),
  'Plantilla del menú en la app': B('Elige cómo se ve el menú del día para el cliente.'),
  'Aspecto de la app': B('Colores y estilo de la app.'),
  'Platos fijos de este día': B('Platos que siempre salen. Aquí puedes quitar alguno solo hoy.'),
  'Copiar un menú anterior': B('Copia un menú de otro día para no escribirlo de nuevo, y cámbialo si quieres.'),
  'Platos agotados hoy': B('Marca los platos que se han acabado: el cliente los ve tachados.'),
  'Nueva zona': B('Crea una zona del local (terraza, interior…) para dibujar sus mesas.'),
  'Añadir mesas': B('Añade mesas a la zona y colócalas arrastrando.'),
  'Borrar varias mesas': B('Elige varias mesas y bórralas juntas.'),
  'Imprimir o compartir el día': B('Saca las reservas del día: imprimir, enviar el plano como imagen o mandar el texto por WhatsApp.'),
  'Aforo y días sin reservas': B('Límite de personas por hora y días en que no se aceptan reservas.'),
  'Días sin reservas': B('Periodos cerrados (vacaciones, evento privado). La app no deja reservar esos días.'),
  'Recordar a los de mañana': B('Abre WhatsApp con el recordatorio escrito para quienes vienen mañana.'),
  'Pedir reseña a los de hoy y ayer': B('Abre WhatsApp con el mensaje pidiendo reseña de Google. Tú lo envías.'),
  'Buscar un plato o texto y corregir su traducción': B('Busca un texto y corrige a mano cómo se ve en otro idioma.'),
  'Opcional: pasar las traducciones a alguien para que las lea': B('Descarga las traducciones para que alguien de confianza las revise. No es obligatorio.'),
  'Añadir una persona': B('Da acceso al panel a alguien del equipo. Se le crea una contraseña temporal.'),
  'Mis cartas': B('Las cartas que ve el cliente (Bebidas, Bocadillos…). Crea las que quieras.'),
  'Categorías con foto': B('La foto que sale en cada categoría de la carta.'),
  'Novedades': B('Eventos y promociones de la portada de la app.'),
  'Fotos': B('La galería de fotos del bar.'),
  'Preguntas frecuentes': B('Preguntas y respuestas para los clientes.'),
  'Sugerencias del chef': B('Las sugerencias del chef, con foto si quieres.'),
  'Redes sociales': B('Enlaces a tus redes; salen como iconos en la app.'),
  'Menús especiales': B('Menús de fechas concretas (Navidad, Sant Joan…), cada uno con su icono.'),
  'Platos fijos del menú': B('Platos que están siempre en el menú del día.'),
  'Promociones de la tarjeta': B('Los premios de la tarjeta de sellos.'),
  'Prueba de avisos': B('Envía un aviso de prueba a este móvil.'),
  'Correo para recuperar la contraseña': B('El correo al que llega el código si olvidas la contraseña.')
};

const limpiar = t => t.replace(/\s*\?\s*$/, '').replace(/\s*\(.*\)\s*$/, '').replace(/\s*[·…].*$/, '').replace(/\s+/g, ' ').trim();

function ponerAyuda(titulo) {
  if (titulo.dataset.ayudaBloque || titulo.closest('.ayuda-pantalla, .ayuda-bloque, #impresion')) return;
  const a = AYUDA_BLOQUES[limpiar(titulo.textContent)];
  titulo.dataset.ayudaBloque = '1';
  if (!a) return;
  const boton = h('button', { type: 'button', class: 'ayuda-boton', 'aria-label': 'Qué es esto', 'aria-expanded': 'false' });
  boton.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const abierta = titulo.nextElementSibling;
    if (abierta?.classList.contains('ayuda-bloque')) { abierta.remove(); boton.setAttribute('aria-expanded', 'false'); return; }
    titulo.after(h('div', { class: 'ayuda-bloque', role: 'note' }, h('p', {}, a.para), a.pasos.length ? h('ol', {}, a.pasos.map(x => h('li', {}, x))) : null));
    if (titulo.tagName === 'SUMMARY') titulo.parentElement.open = true;
    boton.setAttribute('aria-expanded', 'true');
  };
  titulo.append(boton);
}

/** Pone el «?» a los títulos de bloque que lo tengan en AYUDA_BLOQUES; se repite solo cuando la pantalla cambia. */
export function activarAyudaBloques(contenedor) {
  let pendiente = 0;
  const pasar = () => { pendiente = 0; contenedor.querySelectorAll('h3, legend, summary').forEach(ponerAyuda); };
  new MutationObserver(() => { if (!pendiente) pendiente = setTimeout(pasar, 60); }).observe(contenedor, { childList: true, subtree: true });
  pasar();
}
