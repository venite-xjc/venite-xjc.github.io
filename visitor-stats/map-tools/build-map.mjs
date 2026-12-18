// Run npm ci in visitor-stats before regenerating the map.
// node build-map.mjs /path/to/prepared/geojson
import fs from 'node:fs';
import { geoNaturalEarth1, geoPath, geoCentroid } from 'd3-geo';
import { feature } from 'topojson-client';
import anchors from '@d3-maps/atlas/world/countries/countries-50m';
import metadata from '@d3-maps/atlas/metadata/countries';

const input = process.argv[2];
const countries = JSON.parse(fs.readFileSync(`${input}/countries.geojson`, 'utf8'));
const boundaries = JSON.parse(fs.readFileSync(`${input}/boundaries.geojson`, 'utf8'));
const projection = geoNaturalEarth1().fitExtent([[8, 8], [632, 280]], countries);
const path = geoPath(projection).digits(1);
// Lossless at the chosen SVG precision: remove duplicate/collinear vertices and
// use shorter relative commands. Do not drop rings, islands, or boundary parts.
const n = value => String(value / 10).replace(/^(-?)0\./, '$1.');
function compactPath(value) {
  return value.split(/(?=M)/).map(part => {
    const closed = part.endsWith('Z');
    const raw = part.slice(1).replace(/Z$/, '').split('L').map(pair => pair.split(',').map(v => Math.round(Number(v) * 10)));
    const points = [];
    for (const point of raw) {
      if (points.length && points.at(-1).every((v, i) => v === point[i])) continue;
      while (points.length > 1) {
        const a = points.at(-2), b = points.at(-1);
        const cross = (b[0]-a[0])*(point[1]-b[1])-(b[1]-a[1])*(point[0]-b[0]);
        const forward = (b[0]-a[0])*(point[0]-b[0])+(b[1]-a[1])*(point[1]-b[1]);
        if (cross || forward < 0) break;
        points.pop();
      }
      points.push(point);
    }
    if (closed && points.length > 1 && points[0].every((v, i) => v === points.at(-1)[i])) points.pop();
    let result = `M${n(points[0][0])},${n(points[0][1])}`;
    for (let i = 1; i < points.length; i++) {
      const [x,y] = points[i], dx = x-points[i-1][0], dy = y-points[i-1][1];
      const relative = dx === 0 ? `v${n(dy)}` : dy === 0 ? `h${n(dx)}` : `l${n(dx)},${n(dy)}`;
      const absolute = `L${n(x)},${n(y)}`;
      result += relative.length < absolute.length ? relative : absolute;
    }
    return result + (closed ? 'Z' : '');
  }).join('');
}
const lookup = new Map();
for (const country of metadata) {
  if (!country.isoA2) continue;
  const code = country.isoA2 === 'CN-TW' ? 'TW' : country.isoA2;
  lookup.set(country.adm0A3, code);
  lookup.set(country.isoA3, code);
}
for (const [id, code] of [['FRA', 'FR'], ['NOR', 'NO'], ['KOS', 'XK']]) lookup.set(id, code);
const points = {};
for (const country of feature(anchors, anchors.objects.features).features) {
  const code = lookup.get(country.properties.id);
  if (!code || code === 'AQ') continue;
  const point = projection(geoCentroid(country));
  if (point?.every(Number.isFinite)) points[code] = point.map(v => +v.toFixed(1));
}
const types = {
  'International boundary': 'international',
  'Regional boundary': 'regional',
  'Undefined international boundary': 'undefined',
  'Military demarcation line': 'military',
};
const result = {
  projection: 'Natural Earth',
  source: 'ggmapcn world reference layers; see MAP-SOURCES.md. Not an independently reviewed map.',
  sourceRevision: '9897175474d8120b6ad43c218d2e945b42f5785e',
  features: countries.features.map(f => ({ ...f.properties, path: compactPath(path(f)) })),
  boundaries: boundaries.features.map(f => ({
    type: types[f.properties.type], maritime: f.properties.maritime, path: compactPath(path(f)),
  })),
  points,
};
for (const code of ['CN', 'TW', 'HK', 'MO']) {
  if (!points[code]) throw new Error(`Missing visitor anchor: ${code}`);
}
fs.writeFileSync(new URL('../world-map.json', import.meta.url), `${JSON.stringify(result)}\n`);
console.log(`Built ${result.features.length} land features, ${result.boundaries.length} boundaries and ${Object.keys(points).length} anchors.`);
