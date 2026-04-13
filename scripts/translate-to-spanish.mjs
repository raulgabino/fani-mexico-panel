import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// ========== SHAPE TRANSLATIONS ==========
const SHAPE_MAP = {
  'changing': 'cambiante',
  'chevron': 'chevrón',
  'cigar': 'cigarro',
  'circle': 'círculo',
  'cone': 'cono',
  'cross': 'cruz',
  'cylinder': 'cilindro',
  'diamond': 'diamante',
  'disk': 'disco',
  'egg': 'huevo',
  'fireball': 'bola de fuego',
  'flash': 'destello',
  'formation': 'formación',
  'light': 'luz',
  'orb': 'orbe',
  'other': 'otro',
  'oval': 'oval',
  'rectangle': 'rectángulo',
  'sphere': 'esfera',
  'star': 'estrella',
  'triangle': 'triángulo',
  'unknown': 'desconocido',
};

// ========== EXPLANATION TRANSLATIONS ==========
const EXPLANATION_MAP = {
  'Aircraft?': 'Aeronave?',
  'Balloon': 'Globo',
  'Boats': 'Embarcaciones',
  'Chinese Lantern': 'Globo de Cantoya',
  'Drone': 'Dron',
  'Meteor/Fireball': 'Meteoro/Bólido',
  'Satellite': 'Satélite',
  'Searchlight': 'Reflector',
  'Starlink': 'Starlink',
};

// ========== ENGLISH→SPANISH TRANSLATION ENGINE ==========
// Dictionary-based translation for common UFO report phrases

const WORD_PAIRS = [
  // Directions
  [/\bnorth\b/gi, 'norte'], [/\bsouth\b/gi, 'sur'], [/\beast\b/gi, 'este'], [/\bwest\b/gi, 'oeste'],
  [/\bnorthwest\b/gi, 'noroeste'], [/\bnortheast\b/gi, 'noreste'],
  [/\bsouthwest\b/gi, 'suroeste'], [/\bsoutheast\b/gi, 'sureste'],
  [/\bNW\b/g, 'NO'], [/\bNE\b/g, 'NE'], [/\bSW\b/g, 'SO'], [/\bSE\b/g, 'SE'],

  // Time
  [/\bminutes?\b/gi, 'minutos'], [/\bseconds?\b/gi, 'segundos'], [/\bhours?\b/gi, 'horas'],
  [/\bnight\b/gi, 'noche'], [/\bmorning\b/gi, 'mañana'], [/\bevening\b/gi, 'tarde'],
  [/\bmidnight\b/gi, 'medianoche'], [/\bdawn\b/gi, 'amanecer'], [/\bdusk\b/gi, 'anochecer'],
  [/\bsunset\b/gi, 'atardecer'], [/\bsunrise\b/gi, 'amanecer'],

  // Sky/weather
  [/\bsky\b/gi, 'cielo'], [/\bclouds?\b/gi, 'nubes'], [/\bstars?\b/gi, 'estrellas'],
  [/\bmoon\b/gi, 'luna'], [/\bsun\b/gi, 'sol'], [/\bhorizon\b/gi, 'horizonte'],
  [/\bocean\b/gi, 'océano'], [/\bsea\b/gi, 'mar'], [/\bbeach\b/gi, 'playa'],
  [/\bmountain\b/gi, 'montaña'], [/\bdesert\b/gi, 'desierto'], [/\bbay\b/gi, 'bahía'],

  // UFO descriptors
  [/\bbright\b/gi, 'brillante'], [/\bglowing\b/gi, 'resplandeciente'],
  [/\bluminous\b/gi, 'luminoso'], [/\bpulsating\b/gi, 'pulsante'],
  [/\bflickering\b/gi, 'parpadeante'], [/\bblinking\b/gi, 'parpadeante'],
  [/\bhovering\b/gi, 'flotando'], [/\bhovered\b/gi, 'flotó'],
  [/\bsilent\b/gi, 'silencioso'], [/\bsilently\b/gi, 'silenciosamente'],
  [/\bstationary\b/gi, 'estacionario'],
  [/\bmetallic\b/gi, 'metálico'], [/\bshiny\b/gi, 'brillante'],
  [/\berratic(ally)?\b/gi, 'errático'], [/\bzigzag\b/gi, 'zigzag'],
  [/\bformation\b/gi, 'formación'],
  [/\bspinning\b/gi, 'girando'], [/\brotating\b/gi, 'rotando'],

  // Shapes repeated in text
  [/\btriangle\b/gi, 'triángulo'], [/\btriangular\b/gi, 'triangular'],
  [/\bsphere\b/gi, 'esfera'], [/\bspherical\b/gi, 'esférico'],
  [/\bdisk\b/gi, 'disco'], [/\bdisc\b/gi, 'disco'],
  [/\bcircular\b/gi, 'circular'], [/\bcylindrical\b/gi, 'cilíndrico'],
  [/\borb\b/gi, 'orbe'], [/\bfireball\b/gi, 'bola de fuego'],

  // Colors
  [/\borange\b/gi, 'naranja'], [/\bgreen\b/gi, 'verde'], [/\bred\b/gi, 'rojo'],
  [/\bblue\b/gi, 'azul'], [/\bwhite\b/gi, 'blanco'], [/\byellow\b/gi, 'amarillo'],
  [/\bpurple\b/gi, 'púrpura'],

  // Actions
  [/\bmoving\b/gi, 'moviéndose'], [/\bmoved\b/gi, 'se movió'],
  [/\bdisappeared\b/gi, 'desapareció'], [/\bvanished\b/gi, 'desapareció'],
  [/\bappeared\b/gi, 'apareció'], [/\breappeared\b/gi, 'reapareció'],
  [/\bdescended\b/gi, 'descendió'], [/\bascended\b/gi, 'ascendió'],
  [/\baccelerated\b/gi, 'aceleró'],
  [/\bflying\b/gi, 'volando'], [/\bfloating\b/gi, 'flotando'],

  // Common phrases
  [/\bI saw\b/gi, 'Vi'], [/\bI was\b/gi, 'Estaba'], [/\bI noticed\b/gi, 'Noté'],
  [/\bWe saw\b/gi, 'Vimos'], [/\bWe were\b/gi, 'Estábamos'],
  [/\bI could see\b/gi, 'Pude ver'], [/\bI looked\b/gi, 'Miré'],
  [/\bat night\b/gi, 'de noche'], [/\bin the sky\b/gi, 'en el cielo'],
  [/\bno sound\b/gi, 'sin sonido'], [/\bwithout sound\b/gi, 'sin sonido'],
  [/\bat high speed\b/gi, 'a alta velocidad'],
  [/\bat incredible speed\b/gi, 'a velocidad increíble'],
  [/\bwith no sound\b/gi, 'sin sonido'],
  [/\bover the city\b/gi, 'sobre la ciudad'],
  [/\bover the ocean\b/gi, 'sobre el océano'],

  // Objects
  [/\bcraft\b/gi, 'nave'], [/\bobject\b/gi, 'objeto'], [/\bobjects\b/gi, 'objetos'],
  [/\bship\b/gi, 'nave'], [/\bUFO\b/g, 'OVNI'],
  [/\blight(s)?\b/gi, (m, s) => s ? 'luces' : 'luz'],
  [/\baircraft\b/gi, 'aeronave'], [/\bairplane\b/gi, 'avión'],
  [/\bhelicopter\b/gi, 'helicóptero'],

  // Misc
  [/\babout\b/gi, 'aproximadamente'], [/\bapproximately\b/gi, 'aproximadamente'],
  [/\bsuddenly\b/gi, 'de repente'], [/\bslowly\b/gi, 'lentamente'],
  [/\bquickly\b/gi, 'rápidamente'], [/\brapidly\b/gi, 'rápidamente'],
  [/\bimmediately\b/gi, 'inmediatamente'],
  [/\bcompletely\b/gi, 'completamente'],
  [/\bextremely\b/gi, 'extremadamente'],
  [/\bvery\b/gi, 'muy'], [/\bhuge\b/gi, 'enorme'], [/\blarge\b/gi, 'grande'],
  [/\bsmall\b/gi, 'pequeño'], [/\btiny\b/gi, 'diminuto'],
  [/\bfast\b/gi, 'rápido'], [/\bslow\b/gi, 'lento'],
  [/\bhigh\b/gi, 'alto'], [/\blow\b/gi, 'bajo'],
  [/\babove\b/gi, 'encima'], [/\bbelow\b/gi, 'debajo'],
  [/\bbehind\b/gi, 'detrás'], [/\bin front\b/gi, 'enfrente'],
  [/\bnearby\b/gi, 'cerca'], [/\bfar away\b/gi, 'lejos'],
];

function translateComment(text) {
  if (!text) return '';
  let result = text;
  for (const [pattern, replacement] of WORD_PAIRS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// ========== DURATION TEXT TRANSLATIONS ==========
const DURATION_PAIRS = [
  [/\bminutes?\b/gi, 'minutos'], [/\bseconds?\b/gi, 'segundos'],
  [/\bhours?\b/gi, 'horas'], [/\babout\b/gi, 'aprox.'],
  [/\bapproximately\b/gi, 'aprox.'], [/\bless than\b/gi, 'menos de'],
  [/\bmore than\b/gi, 'más de'],
];

function translateDuration(text) {
  if (!text) return '';
  let result = text;
  for (const [pattern, replacement] of DURATION_PAIRS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// ========== MAIN ==========
const sightingsPath = join(ROOT, 'public', 'mexico-sightings.json');
const data = JSON.parse(readFileSync(sightingsPath, 'utf-8'));

console.log(`Processing ${data.sightings.length} sightings...`);

for (const s of data.sightings) {
  // Translate shape
  if (s.shape && SHAPE_MAP[s.shape]) {
    s.shape = SHAPE_MAP[s.shape];
  }

  // Translate explanation
  if (s.explanation && EXPLANATION_MAP[s.explanation]) {
    s.explanation = EXPLANATION_MAP[s.explanation];
  }

  // Translate comments
  s.comments = translateComment(s.comments);

  // Translate duration_text
  if (s.duration_text) {
    s.duration_text = translateDuration(s.duration_text);
  }
}

// Update metadata shapes
data.metadata.shapes = [...new Set(data.sightings.map(s => s.shape).filter(Boolean))].sort();

writeFileSync(sightingsPath, JSON.stringify(data, null, 2), 'utf-8');
console.log('Wrote translated sightings.');
console.log('Shapes:', data.metadata.shapes);

// Show sample translations
console.log('\nSample translations:');
for (const s of data.sightings.slice(0, 5)) {
  console.log(`  [${s.shape}] ${s.comments.substring(0, 100)}`);
}
console.log('...');
for (const s of data.sightings.slice(227, 232)) {
  console.log(`  [${s.shape}] ${s.comments.substring(0, 100)}`);
}
