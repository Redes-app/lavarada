/**
 * Alérgenos de declaración obligatoria y asistente gratuito que los sugiere por el texto del plato.
 * Es una ayuda: no conoce salsas ni productos preparados, por eso el equipo debe comprobarlo.
 * Para usar otro asistente basta con sustituir `sugerir`.
 */
const REGLAS = {
  'Gluten': 'pan panecillo tostada pasta espagueti spaghetti macarron tallarin lasana lasagna canelon pizza croqueta rebozad empanad empanadilla harina bocadillo brioche hamburguesa tarta bizcocho galleta crep trigo cebada centeno fideo fideua cuscus bechamel focaccia picatoste cerveza torrija',
  'Crustáceos': 'gamba gambon langostino cangrejo cigala bogavante langosta camaron carabinero marisco mariscada necora',
  'Huevos': 'huevo tortilla mayonesa alioli allioli flan merengue carbonara natillas tiramisu bizcocho revuelto crema-catalana',
  'Pescado': 'pescado pescadito atun salmon bacalao merluza anchoa boqueron sardina lubina dorada rape caballa bonito emperador pez-espada trucha ventresca rodaballo lenguado',
  'Cacahuetes': 'cacahuete cacahuet mani',
  'Soja': 'soja tofu edamame teriyaki miso',
  'Leche': 'leche queso quesos nata mantequilla yogur mozzarella parmesano burrata helado bechamel flan natillas tiramisu croqueta cheesecake brie roquefort cabrales lacteo crema-catalana',
  'Frutos de cáscara': 'nuez nueces almendra avellana pistacho anacardo pecana macadamia frutos-secos romesco pesto turron',
  'Apio': 'apio',
  'Mostaza': 'mostaza',
  'Sésamo': 'sesamo tahini hummus humus ajonjoli',
  'Sulfitos': 'vino cava sangria vinagre vinagreta champan sidra tinto',
  'Altramuces': 'altramuz altramuces',
  'Moluscos': 'mejillon almeja calamar calamares sepia pulpo chipiron ostra vieira zamburina navaja berberecho caracol marisco mariscada'
};

/** Platos habituales cuyo nombre no menciona los ingredientes: alérgenos que suelen llevar. */
const PLATOS = {
  'croqueta,croquetas': ['Huevos'],
  'rebozado,rebozada,rebozados,romana,milanesa,nuggets': ['Gluten', 'Huevos'],
  'san jacobo,cordon bleu': ['Gluten', 'Huevos', 'Leche'],
  'carbonara': ['Gluten', 'Huevos', 'Leche'],
  'canelon,canelones,lasana,lasanya': ['Gluten', 'Leche'],
  'ravioli,raviolis,tortellini': ['Gluten', 'Huevos'],
  'gnocchi,noquis,churros': ['Gluten'],
  'quiche,crepe,crepes,gofre,profiteroles,coulant,brownie,tarta,pastel,bizcocho': ['Gluten', 'Huevos', 'Leche'],
  'brownie': ['Frutos de cáscara'],
  'mousse,tiramisu,flan,crema catalana,natillas': ['Huevos', 'Leche'],
  'pannacotta,panna cotta,arroz con leche,helado,batido,risotto,vichyssoise,caprese,gratinado,gratinada': ['Leche'],
  'ensalada cesar,salsa cesar': ['Gluten', 'Huevos', 'Leche', 'Pescado'],
  'gazpacho': ['Gluten', 'Sulfitos'],
  'salmorejo': ['Gluten', 'Huevos', 'Sulfitos'],
  'fideua': ['Gluten', 'Pescado', 'Crustáceos', 'Moluscos'],
  'zarzuela,marinera': ['Pescado', 'Crustáceos', 'Moluscos'],
  'suquet,esqueixada,ceviche,pil pil,fritura': ['Pescado'],
  'fritura,andaluza': ['Gluten'],
  'brandada': ['Pescado', 'Leche'],
  'xato': ['Pescado', 'Frutos de cáscara'],
  'sushi,tataki,poke': ['Pescado', 'Soja', 'Sésamo'],
  'burger,hamburguesa,sandwich,biquini,montadito,pincho de tortilla,coca': ['Gluten']
};

export const ALERGENOS = Object.keys(REGLAS);

const normalizar = texto => String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const PATRONES = Object.entries(REGLAS).map(([nombre, palabras]) => [nombre,
  new RegExp(`\\b(${palabras.split(' ').map(p => p.replace(/-/g, ' ')).join('|')})(s|es|o|a|os|as)?\\b`)]);

const HABITUALES = Object.entries(PLATOS).map(([platos, alergenos]) =>
  [new RegExp(`\\b(${platos.replaceAll(',', '|')})\\b`), alergenos]);

export function sugerir(texto) {
  const t = normalizar(texto);
  const encontrados = new Set(PATRONES.filter(([, patron]) => patron.test(t)).map(([nombre]) => nombre));
  HABITUALES.filter(([patron]) => patron.test(t)).forEach(([, lista]) => lista.forEach(x => encontrados.add(x)));
  return ALERGENOS.filter(x => encontrados.has(x));
}

export const separar = texto => String(texto || '').split(',').map(x => x.trim()).filter(Boolean);

/** Alérgenos guardados en un menú, por nombre de plato. */
export function delMenu(menu) {
  try { return JSON.parse(menu.alergenos || '{}'); } catch { return {}; }
}
