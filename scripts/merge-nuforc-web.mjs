import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// State name mapping: NUFORC.org names → TopoJSON state_code + state_name
const STATE_MAP = {
  'aguascalientes': { code: 1, name: 'Aguascalientes' },
  'baja california': { code: 2, name: 'Baja California' },
  'baja california sur': { code: 3, name: 'Baja California Sur' },
  'campeche': { code: 4, name: 'Campeche' },
  'chiapas': { code: 7, name: 'Chiapas' },
  'chihuahua': { code: 8, name: 'Chihuahua' },
  'coahuila': { code: 5, name: 'Coahuila de Zaragoza' },
  'colima': { code: 6, name: 'Colima' },
  'distrito federal': { code: 9, name: 'Distrito Federal' },
  'ciudad de méxico': { code: 9, name: 'Distrito Federal' },
  'cdmx': { code: 9, name: 'Distrito Federal' },
  'durango': { code: 10, name: 'Durango' },
  'guanajuato': { code: 11, name: 'Guanajuato' },
  'guerrero': { code: 12, name: 'Guerrero' },
  'hidalgo': { code: 13, name: 'Hidalgo' },
  'jalisco': { code: 14, name: 'Jalisco' },
  'estado de méxico': { code: 15, name: 'México' },
  'state of mexico': { code: 15, name: 'México' },
  'méxico': { code: 15, name: 'México' },
  'michoacán': { code: 16, name: 'Michoacán de Ocampo' },
  'morelos': { code: 17, name: 'Morelos' },
  'nayarit': { code: 18, name: 'Nayarit' },
  'nuevo león': { code: 19, name: 'Nuevo León' },
  'oaxaca': { code: 20, name: 'Oaxaca' },
  'puebla': { code: 21, name: 'Puebla' },
  'querétaro': { code: 22, name: 'Querétaro' },
  'quintana roo': { code: 23, name: 'Quintana Roo' },
  'san luis potosí': { code: 24, name: 'San Luis Potosí' },
  'sinaloa': { code: 25, name: 'Sinaloa' },
  'sonora': { code: 26, name: 'Sonora' },
  'tabasco': { code: 27, name: 'Tabasco' },
  'tamaulipas': { code: 28, name: 'Tamaulipas' },
  'tlaxcala': { code: 29, name: 'Tlaxcala' },
  'veracruz': { code: 30, name: 'Veracruz de Ignacio de la Llave' },
  'yucatán': { code: 31, name: 'Yucatán' },
  'zacatecas': { code: 32, name: 'Zacatecas' },
};

function matchState(rawState) {
  const lower = rawState.toLowerCase().trim();
  if (STATE_MAP[lower]) return STATE_MAP[lower];
  // Fuzzy: try removing accents
  const normalized = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const [key, val] of Object.entries(STATE_MAP)) {
    const keyNorm = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (keyNorm === normalized) return val;
  }
  return null;
}

function parseYear(dateStr) {
  // Format: "MM/DD/YYYY HH:MM"
  const parts = dateStr.split(' ')[0]?.split('/');
  if (parts && parts.length >= 3) return parseInt(parts[2], 10);
  return null;
}

// Load existing sightings
const existingPath = join(ROOT, 'public', 'mexico-sightings.json');
const existing = JSON.parse(readFileSync(existingPath, 'utf-8'));
console.log(`Existing sightings: ${existing.sightings.length}`);

// Load scraped data
const rawPath = join(ROOT, 'scripts', 'nuforc-scraped-raw.json');
const raw = JSON.parse(readFileSync(rawPath, 'utf-8'));
console.log(`Scraped records: ${raw.length}`);

// Process scraped records
// Columns: [occurred, city, state, shape, summary, reported, media, explanation]
let matched = 0;
let unmatched = 0;
const newSightings = [];

const startId = existing.sightings.length + 1;

for (let i = 0; i < raw.length; i++) {
  const [occurred, city, state, shape, summary, reported, media, explanation] = raw[i];

  const stateInfo = matchState(state);
  if (!stateInfo) {
    console.log(`  UNMATCHED state: "${state}" (${city})`);
    unmatched++;
    continue;
  }

  const year = parseYear(occurred);

  newSightings.push({
    id: startId + matched,
    datetime: occurred,
    year,
    city: city.trim(),
    state_code: stateInfo.code,
    state_name: stateInfo.name,
    shape: shape.toLowerCase().trim(),
    duration_seconds: null,
    duration_text: '',
    comments: summary.trim(),
    lat: null,
    lon: null,
    source: 'nuforc-web',
    media: media === 'Y',
    explanation: explanation || null,
  });
  matched++;
}

console.log(`\nMatched: ${matched}, Unmatched: ${unmatched}`);

// Merge: add source field to existing records
const mergedSightings = existing.sightings.map(s => ({
  ...s,
  source: s.source || 'nuforc-csv',
  media: s.media || false,
  explanation: s.explanation || null,
}));

// Add new sightings
mergedSightings.push(...newSightings);

// Re-assign IDs
mergedSightings.forEach((s, i) => s.id = i + 1);

// Rebuild metadata
const allYears = mergedSightings.map(s => s.year).filter(y => y != null);
const allShapes = [...new Set(mergedSightings.map(s => s.shape).filter(Boolean))].sort();

const output = {
  sightings: mergedSightings,
  metadata: {
    total: mergedSightings.length,
    yearRange: [Math.min(...allYears), Math.max(...allYears)],
    shapes: allShapes,
    sources: {
      'nuforc-csv': existing.sightings.length,
      'nuforc-web': matched,
    },
    generatedAt: new Date().toISOString(),
  },
};

writeFileSync(existingPath, JSON.stringify(output, null, 2), 'utf-8');
console.log(`\nWrote ${existingPath}`);
console.log(`Total sightings: ${mergedSightings.length}`);
console.log(`Year range: ${output.metadata.yearRange.join('–')}`);
console.log(`Shapes: ${allShapes.join(', ')}`);

// Per-state summary for new records
const stateCounts = {};
for (const s of newSightings) {
  stateCounts[s.state_name] = (stateCounts[s.state_name] || 0) + 1;
}
console.log('\nNew records per state:');
Object.entries(stateCounts)
  .sort((a, b) => b[1] - a[1])
  .forEach(([name, count]) => console.log(`  ${name}: ${count}`));
