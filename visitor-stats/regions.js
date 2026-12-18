// GoatCounter's geographic codes describe separate reporting regions. Keep its
// counts intact while giving those regions consistent labels and map fills.
const names = new Intl.DisplayNames(['en'], { type: 'region' });
const chinaRegions = new Set(['CN', 'TW', 'HK', 'MO']);
const labels = {
  TW: 'Taiwan, China',
  HK: 'Hong Kong, China',
  MO: 'Macao, China',
};

export const regionName = code => labels[code] || names.of(code);
export const mapRegion = code => chinaRegions.has(code) ? 'CN' : code;

export function mapMarkers(countries) {
  const groups = new Map();
  for (const country of countries) {
    const code = mapRegion(country.code);
    if (!groups.has(code)) groups.set(code, { code, visits: 0, regions: [] });
    const group = groups.get(code);
    group.visits += country.visits;
    group.regions.push(country);
  }
  return [...groups.values()];
}
