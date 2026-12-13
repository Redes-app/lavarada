/**
 * Textos para redes con plantillas propias, en un tono que mezcla cercano, elegante y marinero.
 * No repite los platos (van en la imagen) ni inventa nada sobre ellos.
 */
import { fechaLarga } from '../../shared/fechas.js';
import { euros, telefono } from '../../shared/formato.js';
import { diaSemana } from '../../shared/menu.js';
import { marca } from '../../shared/marca.js';

export const REDES = [['instagram', 'Instagram'], ['facebook', 'Facebook']];

/** Instagram admite pocas etiquetas por publicación. */
const MAXIMO_ETIQUETAS = 5;

const APERTURAS = [
  d => `⚓ ${d} en el puerto. Sin prisas.`,
  d => `🌊 ${d} con sabor a puerto.`,
  d => `⛵ ${d}: soltamos amarras y ponemos la mesa.`,
  d => `💙 ${d} para regalarte un buen rato junto al mar.`,
  d => `🐚 ${d}. El mar al lado y tu mesa esperando.`,
  d => `🧭 Rumbo al puerto: este ${d.toLowerCase()} se come en ${marca.nombre}.`,
  d => `✨ Que este ${d.toLowerCase()} tenga algo especial.`,
  d => `⚓ ¿Dónde atracas este ${d.toLowerCase()}? Aquí tienes puerto.`
];

const AMBIENTES = [
  'Hay días que piden mesa junto al mar, buena compañía y una sobremesa que se alarga. Este es uno de ellos 🌊',
  'Deja el reloj en tierra. Siéntate, respira puerto y disfruta de comer con calma ⛵',
  'Entre mástiles y brisa marina, las conversaciones saben mejor y las prisas se quedan fuera 💙',
  'Una mesa, tu gente y el Mediterráneo de fondo. A veces no hace falta más ✨',
  'Hemos izado velas para recibirte: ven a disfrutar de ese momento que llevabas días buscando 🐚',
  'Comer junto a los barcos tiene otro ritmo. Ven a comprobarlo, sin mirar la hora ⚓',
  'Cambia la rutina por unas vistas de puerto y date el gusto de una buena sobremesa 🌅'
];

const PROPUESTAS = [
  'Desliza la mirada por la imagen y ve eligiendo 👀',
  'En la imagen tienes todos los platos. ¿Ya sabes por cuál vas a empezar? 😋',
  'En la imagen tienes nuestra carta de navegación 🗺️',
  'La selección completa está en la imagen. Elegir es la parte difícil 👀',
  'Te lo contamos todo en la imagen. Échale un vistazo 📸'
];

const LLAMADAS = [
  '💙 ¿Con quién vienes? Etiquétalo y que se dé por invitado a sentarse contigo.',
  '👇 Cuéntanos en comentarios qué plato te ha llamado.',
  '📌 Guarda esta publicación y reserva antes de que vuele tu mesa.',
  '💬 Compártelo con esa persona que siempre dice «sí» a un plan junto al mar.',
  '⚓ Tripulación completa se come mejor: avisa a los tuyos.',
  '🌊 Si te apetece mar, ya tienes plan. Te guardamos sitio.'
];

const FACEBOOK = [
  d => `Este ${d}, el puerto pone el escenario y nosotros la mesa ⛵`,
  d => `Para este ${d} te proponemos algo sencillo y muy bueno: sentarte junto al mar y disfrutar sin prisas 🌊`,
  d => `En ${marca.nombre} ya miramos hacia el ${d}, y queremos compartirlo contigo ⚓`,
  d => `Hay planes que siempre apetecen, y una buena comida en el puerto es uno de ellos. Te esperamos este ${d} 💙`,
  d => `¿Todavía sin plan para el ${d}? Tenemos mesa, puerto y ganas de verte 🐚`
];

const INVITACIONES = [
  'Ven a disfrutarlo con calma, en familia o con tu gente de siempre.',
  'Trae a quien más te apetezca y alarga la sobremesa.',
  'Reserva tu mesa y deja que del resto nos ocupemos nosotros.',
  'Será un placer recibirte y compartir contigo un buen rato junto al mar.',
  'Súbete a bordo: cuantos más seáis, mejor se disfruta.'
];

const capital = t => t.charAt(0).toUpperCase() + t.slice(1);

export const fechaCorta = iso => fechaLarga(iso).replace(/ de \d{4}$/, '').replace(',', '');

function etiquetas(menu) {
  const finde = [6, 7].includes(diaSemana(menu.fecha));
  const delDia = finde ? '#MenuDeFinDeSemana' : '#MenuDelDia';
  const propias = marca.etiquetas.split(/\s+/).filter(x => x && x.toLowerCase() !== delDia.toLowerCase());
  return [...propias.slice(0, MAXIMO_ETIQUETAS - 1), delDia].join(' ');
}

/** Cada variante cambia todas las frases. La nota del día se copia tal como se escribe. */
export function redactar(menu, ajustes, red, variante = 0, nota = '') {
  const elegir = (lista, salto = 0) => lista[(variante + salto) % lista.length];
  const fecha = fechaCorta(menu.fecha);
  const dia = capital(fecha.split(' ')[0]);
  const condiciones = menu.condiciones && menu.condiciones.replace(/\.?$/, '.');
  const contacto = [
    `📍 ${marca.nombre} · ${ajustes.direccion}`,
    `📲 Reservas por WhatsApp: ${telefono(ajustes.whatsapp)}`
  ].join('\n');
  const partes = red === 'facebook'
    ? [
      elegir(FACEBOOK)(fecha),
      nota.trim(),
      [`🍽️ ${menu.nombre} por ${euros(menu.precio)}. Tienes todos los platos en la imagen.`, condiciones].filter(Boolean).join('\n'),
      elegir(INVITACIONES, 1),
      contacto
    ]
    : [
      elegir(APERTURAS)(dia),
      nota.trim(),
      elegir(AMBIENTES, 1),
      [`🍽️ ${menu.nombre} · ${euros(menu.precio)}`, condiciones, elegir(PROPUESTAS, 2)].filter(Boolean).join('\n'),
      elegir(LLAMADAS, 3),
      contacto,
      etiquetas(menu)
    ];
  return partes.filter(Boolean).join('\n\n');
}
