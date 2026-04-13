import { parse } from 'csv-parse/sync';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// Mexico bounding box
const LAT_MIN = 14.0;
const LAT_MAX = 33.0;
const LON_MIN = -118.5;
const LON_MAX = -86.0;

const CSV_URL = 'https://raw.githubusercontent.com/planetsig/ufo-reports/master/csv-data/ufo-scrubbed-geocoded-time-standardized.csv';

async function main() {
  console.log('Fetching NUFORC CSV from GitHub...');
  const res = await fetch(CSV_URL);
  if (!res.ok) throw new Error(`Failed to fetch CSV: ${res.status}`);
  const csvText = await res.text();
  console.log(`Downloaded ${(csvText.length / 1024 / 1024).toFixed(1)} MB`);

  // Parse CSV (no header row)
  const columns = [
    'datetime', 'city', 'state', 'country', 'shape',
    'duration_seconds', 'duration_text', 'comments',
    'date_posted', 'latitude', 'longitude'
  ];
  const records = parse(csvText, {
    columns,
    skip_empty_lines: true,
    relax_column_count: true,
  });
  console.log(`Parsed ${records.length} total records`);

  // Filter by Mexico coordinates
  const mexicoRecords = records.filter(r => {
    const lat = parseFloat(r.latitude);
    const lon = parseFloat(r.longitude);
    if (isNaN(lat) || isNaN(lon)) return false;
    return lat >= LAT_MIN && lat <= LAT_MAX && lon >= LON_MIN && lon <= LON_MAX;
  });
  console.log(`${mexicoRecords.length} records within Mexico bounding box`);

  // Remove US records that fall in the bounding box overlap (southern US states)
  // Keep only records where country is NOT 'us' or where country is empty/mx
  const filtered = mexicoRecords.filter(r => {
    const country = (r.country || '').trim().toLowerCase();
    // If country is explicitly 'us' or 'ca', skip — those are US/Canada records
    // that happen to have coordinates near the border
    if (country === 'us' || country === 'ca') return false;
    return true;
  });
  console.log(`${filtered.length} records after removing US/CA country codes`);

  // Load TopoJSON and convert to GeoJSON for point-in-polygon
  const topoPath = join(ROOT, 'public', 'mexico-states.json');
  const topo = JSON.parse(readFileSync(topoPath, 'utf-8'));

  // Dynamic import for d3-geo and topojson-client (ESM)
  const topojson = await import('topojson-client');
  const d3 = await import('d3-geo');

  const geojson = topojson.feature(topo, topo.objects.states);
  const features = geojson.features;
  console.log(`Loaded ${features.length} state polygons`);

  // Assign each sighting to a state via point-in-polygon
  const sightings = [];
  let unassigned = 0;

  for (const r of filtered) {
    const lat = parseFloat(r.latitude);
    const lon = parseFloat(r.longitude);
    const point = [lon, lat];

    let stateCode = null;
    let stateName = null;

    for (const f of features) {
      if (d3.geoContains(f, point)) {
        stateCode = f.properties.state_code;
        stateName = f.properties.state_name;
        break;
      }
    }

    if (stateCode === null) {
      unassigned++;
      continue; // Skip sightings that don't fall in any state polygon
    }

    // Parse year from datetime (format: "M/D/YYYY HH:MM")
    const dtParts = (r.datetime || '').split(' ')[0];
    const dateParts = dtParts.split('/');
    let year = null;
    if (dateParts.length >= 3) {
      year = parseInt(dateParts[2], 10);
    }

    // Clean up HTML entities in comments
    const comments = (r.comments || '')
      .replace(/&#44/g, ',')
      .replace(/&#39/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();

    sightings.push({
      id: sightings.length + 1,
      datetime: r.datetime || '',
      year,
      city: (r.city || '').trim(),
      state_code: stateCode,
      state_name: stateName,
      shape: (r.shape || '').trim().toLowerCase(),
      duration_seconds: parseInt(r.duration_seconds, 10) || null,
      duration_text: (r.duration_text || '').trim(),
      comments: comments.length > 500 ? comments.slice(0, 500) + '...' : comments,
      lat,
      lon,
    });
  }

  console.log(`${sightings.length} sightings assigned to states`);
  console.log(`${unassigned} sightings fell outside state polygons (skipped)`);

  // Collect metadata
  const years = sightings.map(s => s.year).filter(y => y != null);
  const shapes = [...new Set(sightings.map(s => s.shape).filter(Boolean))].sort();

  const output = {
    sightings,
    metadata: {
      total: sightings.length,
      yearRange: [Math.min(...years), Math.max(...years)],
      shapes,
      generatedAt: new Date().toISOString(),
    },
  };

  const outPath = join(ROOT, 'public', 'mexico-sightings.json');
  writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf-8');
  console.log(`\nWrote ${outPath}`);
  console.log(`Total sightings: ${sightings.length}`);
  console.log(`Year range: ${output.metadata.yearRange.join('–')}`);
  console.log(`Shapes: ${shapes.join(', ')}`);

  // Per-state summary
  const stateCounts = {};
  for (const s of sightings) {
    stateCounts[s.state_name] = (stateCounts[s.state_name] || 0) + 1;
  }
  console.log('\nPer-state counts:');
  Object.entries(stateCounts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([name, count]) => console.log(`  ${name}: ${count}`));
}

main().catch(err => {
  console.error('Preprocessing failed:', err);
  process.exit(1);
});
