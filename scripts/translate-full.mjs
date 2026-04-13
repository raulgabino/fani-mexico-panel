import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// Full sentence-level translation patterns (order matters - longer/specific first)
const SENTENCE_PATTERNS = [
  // Common full phrases
  [/I was working by the window,? I saw/gi, 'Estaba trabajando junto a la ventana, vi'],
  [/I was (sitting|standing|looking|watching|driving|walking|chatting)/gi, 'Estaba $1'],
  [/I was on the beach/gi, 'Estaba en la playa'],
  [/I was outside/gi, 'Estaba afuera'],
  [/We were casually looking at the stars/gi, 'Estábamos mirando las estrellas casualmente'],
  [/We were on vacation/gi, 'Estábamos de vacaciones'],
  [/We look(ed)? at/gi, 'Vimos'],
  [/I noticed a/gi, 'Noté un(a)'],
  [/I could see/gi, 'Pude ver'],
  [/I looked up and saw/gi, 'Miré hacia arriba y vi'],
  [/I saw (a|an|the|what)/gi, 'Vi $1'],
  [/We saw (a|an|the|what)/gi, 'Vimos $1'],
  [/I can see/gi, 'Puedo ver'],
  [/it was very obvious/gi, 'era muy obvio'],
  [/I know they are real/gi, 'sé que son reales'],
  [/no one will ever be able to tell me/gi, 'nadie podrá convencerme'],

  // Shape descriptions
  [/shape changing/gi, 'forma cambiante'],
  [/ball of (light|fire|blue light)/gi, 'bola de $1'],
  [/point of light/gi, 'punto de luz'],
  [/a (small|large|bright|glowing|metallic|circular|round|triangular|cylindrical|huge|enormous) (object|craft|ship|light|sphere|disk|disc|orb|circle|triangle)/gi,
    (m, adj, noun) => `un(a) ${translateWord(adj)} ${translateWord(noun)}`],
  [/unidentified (flying )?object/gi, 'objeto volador no identificado'],
  [/UFO/g, 'OVNI'],

  // Movement
  [/moved? (from|across|slowly|quickly|rapidly|smoothly|erratically)/gi, (m, w) => `se movió ${translateWord(w)}`],
  [/moving (from|across|slowly|quickly|rapidly|smoothly|erratically|at|in)/gi, (m, w) => `moviéndose ${translateWord(w)}`],
  [/remained stationary/gi, 'permaneció estacionario'],
  [/it (sped|shot) off/gi, 'salió disparado'],
  [/sped off into the sky/gi, 'salió disparado hacia el cielo'],
  [/shot (up|upward|back up)/gi, 'salió disparado hacia arriba'],
  [/disappeared (into|to|from|twice|and)/gi, 'desapareció $1'],
  [/then disappeared/gi, 'luego desapareció'],
  [/and then disappeared/gi, 'y luego desapareció'],
  [/and disappeared/gi, 'y desapareció'],
  [/vanished/gi, 'desapareció'],
  [/appeared (above|over|in|from|inside|out)/gi, 'apareció $1'],
  [/reappeared/gi, 'reapareció'],
  [/descended (slowly|rapidly|at)/gi, (m, w) => `descendió ${translateWord(w)}`],
  [/hovering (over|above|for)/gi, 'flotando $1'],
  [/hovered (over|above|for)/gi, 'flotó $1'],
  [/flying (over|above|across|in)/gi, 'volando $1'],
  [/at (incredible|impossible|high|very high|fast|great|strange) speed/gi, (m, w) => `a velocidad ${translateWord(w)}`],
  [/at a (very )?fast speed/gi, 'a gran velocidad'],
  [/with no sound/gi, 'sin sonido'],
  [/without (any )?sound/gi, 'sin sonido'],
  [/made no (sound|noise)/gi, 'no hacía ruido'],

  // Location/position
  [/in the sky/gi, 'en el cielo'],
  [/across the sky/gi, 'a través del cielo'],
  [/over the (ocean|sea|city|town|bay|beach|hotel zone|lagoon|mountains?|volcano|desert|border|valley|Caribbean)/gi,
    (m, w) => `sobre ${translateWord('the ' + w)}`],
  [/from the (sea|sky|ocean|horizon|clouds?)/gi, (m, w) => `desde ${translateWord('the ' + w)}`],
  [/into the (sky|ocean|sea|clouds?|crater)/gi, (m, w) => `hacia ${translateWord('the ' + w)}`],
  [/above the (clouds?|city|summit|mountain)/gi, (m, w) => `encima de ${translateWord('the ' + w)}`],
  [/in (one|the same) spot/gi, 'en un mismo punto'],
  [/from (east|west|north|south) to (east|west|north|south)/gi,
    (m, a, b) => `de ${translateWord(a)} a ${translateWord(b)}`],
  [/from (NW|NE|SW|SE) to (NW|NE|SW|SE)/gi, (m, a, b) => `de ${a} a ${b}`],

  // Time references
  [/for about (\d+) (minutes?|seconds?|hours?)/gi, (m, n, u) => `durante unos ${n} ${translateWord(u)}`],
  [/for (\d+) (minutes?|seconds?|hours?)/gi, (m, n, u) => `durante ${n} ${translateWord(u)}`],
  [/after (\d+) (minutes?|seconds?|hours?)/gi, (m, n, u) => `después de ${n} ${translateWord(u)}`],
  [/After (\d+) seconds/gi, 'Después de $1 segundos'],
  [/at night/gi, 'de noche'],
  [/during (sunset|sunrise|golden hour)/gi, (m, w) => `durante el ${translateWord(w)}`],
  [/(\d+) nights? in a row/gi, '$1 noches seguidas'],

  // Descriptions
  [/with (lights?|rotating lights?|blue and white lights?|red and blue lights?|multicolored lights?|blue lights?)/gi,
    (m, w) => `con ${translateWord(w)}`],
  [/with a tail/gi, 'con una cola'],
  [/with no wings/gi, 'sin alas'],
  [/at low altitude/gi, 'a baja altitud'],
  [/at each corner/gi, 'en cada esquina'],
  [/at both ends/gi, 'en ambos extremos'],
  [/lights? at (each )?corner/gi, 'luces en cada esquina'],
  [/changed colou?rs? (from|to)/gi, 'cambió de color $1'],
  [/left a trail of light/gi, 'dejó una estela de luz'],
  [/reflecting (sun)?light/gi, 'reflejando la luz (del sol)'],
  [/emitting light/gi, 'emitiendo luz'],
  [/a red center light/gi, 'una luz roja central'],
  [/split into two/gi, 'se dividió en dos'],
  [/then recombined/gi, 'luego se recombinó'],
  [/broke apart into pieces/gi, 'se rompió en pedazos'],

  // Common endings/connectors
  [/and then/gi, 'y luego'],
  [/but then/gi, 'pero luego'],
  [/It was/gi, 'Era/Estaba'],
  [/it was/gi, 'era'],
  [/There (was|were)/gi, 'Había'],
  [/there (was|were)/gi, 'había'],
  [/that (thing|object|light)/gi, (m, w) => `ese ${translateWord(w)}`],
  [/the same/gi, 'el mismo'],
  [/once again/gi, 'otra vez'],
  [/some (ships|objects|lights)/gi, (m, w) => `algunos ${translateWord(w)}`],
  [/what I thought was/gi, 'lo que creí que era'],
  [/Noticed the/gi, 'Noté el/la'],
  [/I know the shape of planes/gi, 'conozco la forma de los aviones'],
  [/now i know/gi, 'ahora sé'],

  // Remaining common words (applied last)
  [/\blight\b/gi, 'luz'], [/\blights\b/gi, 'luces'],
  [/\bobject\b/gi, 'objeto'], [/\bobjects\b/gi, 'objetos'],
  [/\bcraft\b/gi, 'nave'], [/\bship\b/gi, 'nave'],
  [/\bsky\b/gi, 'cielo'], [/\bclouds?\b/gi, 'nubes'],
  [/\bstars?\b/gi, 'estrellas'], [/\bmoon\b/gi, 'luna'],
  [/\bocean\b/gi, 'océano'], [/\bsea\b/gi, 'mar'],
  [/\bbeach\b/gi, 'playa'], [/\bmountain\b/gi, 'montaña'],
  [/\bnight\b/gi, 'noche'], [/\bmorning\b/gi, 'mañana'],
  [/\bevening\b/gi, 'tarde'], [/\bsunset\b/gi, 'atardecer'],
  [/\bbright\b/gi, 'brillante'], [/\bglowing\b/gi, 'resplandeciente'],
  [/\bsilent\b/gi, 'silencioso'], [/\bsilently\b/gi, 'silenciosamente'],
  [/\bmetallic\b/gi, 'metálico'], [/\bpulsating\b/gi, 'pulsante'],
  [/\bhovering\b/gi, 'flotando'], [/\bhovered\b/gi, 'flotó'],
  [/\bspinning\b/gi, 'girando'], [/\brotating\b/gi, 'rotando'],
  [/\borange\b/gi, 'naranja'], [/\bgreen\b/gi, 'verde'],
  [/\bred\b/gi, 'rojo'], [/\bblue\b/gi, 'azul'],
  [/\bwhite\b/gi, 'blanco'], [/\byellow\b/gi, 'amarillo'],
  [/\bnorth\b/gi, 'norte'], [/\bsouth\b/gi, 'sur'],
  [/\beast\b/gi, 'este'], [/\bwest\b/gi, 'oeste'],
  [/\bminutes?\b/gi, 'minutos'], [/\bseconds?\b/gi, 'segundos'],
  [/\bhuge\b/gi, 'enorme'], [/\blarge\b/gi, 'grande'],
  [/\bsmall\b/gi, 'pequeño'], [/\bfast\b/gi, 'rápido'],
  [/\bslowly\b/gi, 'lentamente'], [/\bquickly\b/gi, 'rápidamente'],
  [/\brapidly\b/gi, 'rápidamente'], [/\bsuddenly\b/gi, 'de repente'],
  [/\bvery\b/gi, 'muy'], [/\babout\b/gi, 'aprox.'],
  [/\bstrange\b/gi, 'extraño'], [/\bweird\b/gi, 'extraño'],
  [/\bincredible\b/gi, 'increíble'], [/\bimpossible\b/gi, 'imposible'],
];

function translateWord(w) {
  const map = {
    'small': 'pequeño', 'large': 'grande', 'bright': 'brillante', 'glowing': 'resplandeciente',
    'metallic': 'metálico', 'circular': 'circular', 'round': 'redondo',
    'triangular': 'triangular', 'cylindrical': 'cilíndrico', 'huge': 'enorme', 'enormous': 'enorme',
    'object': 'objeto', 'craft': 'nave', 'ship': 'nave', 'light': 'luz', 'lights': 'luces',
    'sphere': 'esfera', 'disk': 'disco', 'disc': 'disco', 'orb': 'orbe',
    'circle': 'círculo', 'triangle': 'triángulo',
    'slowly': 'lentamente', 'quickly': 'rápidamente', 'rapidly': 'rápidamente',
    'smoothly': 'suavemente', 'erratically': 'erráticamente',
    'from': 'desde', 'across': 'a través', 'at': 'a', 'in': 'en',
    'east': 'este', 'west': 'oeste', 'north': 'norte', 'south': 'sur',
    'minute': 'minuto', 'minutes': 'minutos', 'second': 'segundo', 'seconds': 'segundos',
    'hour': 'hora', 'hours': 'horas',
    'the ocean': 'el océano', 'the sea': 'el mar', 'the city': 'la ciudad',
    'the town': 'el pueblo', 'the bay': 'la bahía', 'the beach': 'la playa',
    'the hotel zone': 'la zona hotelera', 'the lagoon': 'la laguna',
    'the mountain': 'la montaña', 'the mountains': 'las montañas',
    'the volcano': 'el volcán', 'the desert': 'el desierto',
    'the border': 'la frontera', 'the valley': 'el valle',
    'the Caribbean': 'el Caribe',
    'the sky': 'el cielo', 'the horizon': 'el horizonte',
    'the clouds': 'las nubes', 'the cloud': 'la nube',
    'the crater': 'el cráter',
    'sunset': 'atardecer', 'sunrise': 'amanecer', 'golden hour': 'hora dorada',
    'incredible': 'increíble', 'impossible': 'imposible', 'high': 'alta',
    'very high': 'muy alta', 'fast': 'alta', 'great': 'gran', 'strange': 'extraña',
    'rotating lights': 'luces rotatorias', 'blue and white lights': 'luces azules y blancas',
    'red and blue lights': 'luces rojas y azules', 'multicolored lights': 'luces multicolores',
    'blue lights': 'luces azules',
    'thing': 'cosa', 'ships': 'naves', 'objects': 'objetos',
  };
  return map[w] || w;
}

function translateComment(text) {
  if (!text) return '';
  let result = text;
  for (const [pattern, replacement] of SENTENCE_PATTERNS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// ========== MAIN ==========
const sightingsPath = join(ROOT, 'public', 'mexico-sightings.json');
const data = JSON.parse(readFileSync(sightingsPath, 'utf-8'));

console.log(`Processing ${data.sightings.length} sightings...`);

let fullyTranslated = 0;
let partiallyTranslated = 0;

for (const s of data.sightings) {
  const before = s.comments;
  s.comments = translateComment(s.comments);

  // Check if most English words are gone
  const englishWords = (s.comments.match(/\b[a-zA-Z]{4,}\b/g) || [])
    .filter(w => !['OVNI', 'aprox', 'FLIR', 'from', 'with', 'into', 'that', 'this', 'then', 'they', 'them', 'were', 'some', 'also'].includes(w));
  const spanishIndicators = (s.comments.match(/[áéíóúñ¿¡]/g) || []).length;

  if (englishWords.length <= 3) fullyTranslated++;
  else partiallyTranslated++;
}

console.log(`Fully translated: ${fullyTranslated}`);
console.log(`Partially translated: ${partiallyTranslated}`);

writeFileSync(sightingsPath, JSON.stringify(data, null, 2), 'utf-8');
console.log('\nWrote translated sightings.');

// Show samples
console.log('\nSample results:');
for (const s of data.sightings.slice(227, 235)) {
  console.log(`  [${s.shape}] ${s.comments.substring(0, 120)}`);
}
