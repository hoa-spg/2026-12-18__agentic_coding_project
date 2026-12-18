import { mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://data.wien.gv.at/csv/wienerlinien-ogd-';
const OUT = new URL('../src/data/stations.json', import.meta.url);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ';') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const [header, ...data] = rows;
  return data
    .filter((cells) => cells.length === header.length)
    .map((cells) => Object.fromEntries(header.map((key, index) => [key, cells[index]])));
}

async function readCsv(name) {
  const response = await fetch(`${BASE}${name}.csv`);
  if (!response.ok) {
    throw new Error(`${name}.csv: HTTP ${response.status}`);
  }
  return parseCsv(await response.text());
}

const [stops, platforms, lines] = await Promise.all([
  readCsv('haltestellen'),
  readCsv('steige'),
  readCsv('linien'),
]);

const metroLines = new Map(
  lines
    .filter((line) => line.VERKEHRSMITTEL === 'ptMetro')
    .map((line) => [line.LINIEN_ID, line.BEZEICHNUNG]),
);
const nameByStopId = new Map(stops.map((stop) => [stop.HALTESTELLEN_ID, stop]));
const collected = new Map();

for (const platform of platforms) {
  const line = metroLines.get(platform.FK_LINIEN_ID);
  if (!line) continue;

  const stop = nameByStopId.get(platform.FK_HALTESTELLEN_ID);
  if (!stop) continue;

  const diva = stop.DIVA;
  const entry = collected.get(diva) ?? {
    diva,
    name: stop.NAME,
    lat: Number(stop.WGS84_LAT),
    lon: Number(stop.WGS84_LON),
    lines: new Set(),
    rbls: new Set(),
  };
  entry.lines.add(line);
  entry.rbls.add(Number(platform.RBL_NUMMER));
  collected.set(diva, entry);
}

const stations = [...collected.values()]
  .map((entry) => ({
    diva: entry.diva,
    name: entry.name,
    lat: entry.lat,
    lon: entry.lon,
    lines: [...entry.lines].sort(),
    rbls: [...entry.rbls].sort((a, b) => a - b),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'de'));

// Grober Bereich um Wien, damit auch vertauschte Koordinaten auffallen.
for (const { name, lat, lon } of stations) {
  if (!(lat > 47.9 && lat < 48.5 && lon > 16 && lon < 16.8)) {
    throw new Error(`Ungültige Koordinaten für ${name}: ${lat}, ${lon}`);
  }
}

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
await writeFile(OUT, `${JSON.stringify(stations, null, 2)}\n`, 'utf8');
console.log(`${stations.length} U-Bahn-Stationen nach ${OUT.pathname} geschrieben`);
