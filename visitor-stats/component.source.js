import { startTracking } from './tracker.js';
import configuration from './config.json';
import geometry from './world-map.json';
import styles from './component.css';
import { regionName, mapRegion, mapMarkers } from './regions.js';

const MAX_SAVED_AGE = 24 * 60 * 60 * 1000;
const SVG = 'http://www.w3.org/2000/svg';
const number = new Intl.NumberFormat('en');

async function readJSON(url) {
  const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('Unavailable');
  return response.json();
}

function svgElement(tag, attributes) {
  const el = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  return el;
}

function validate(data) {
  if (data.version !== 1 || data.period !== 'all-time' || data.metric !== 'visits' ||
      !Number.isSafeInteger(data.totalVisits) || data.totalVisits < 0 ||
      !Number.isSafeInteger(data.unknownVisits) || data.unknownVisits < 0 ||
      !Array.isArray(data.countries) || data.countries.length > 300) throw new Error('Invalid data');
  const seen = new Set();
  for (const row of data.countries) {
    if (!/^[A-Z]{2}$/.test(row.code) || seen.has(row.code) || !Number.isSafeInteger(row.visits) || row.visits <= 0) throw new Error('Invalid country');
    seen.add(row.code);
  }
  if (data.countryCount !== seen.size || !Number.isFinite(Date.parse(data.updatedAt))) throw new Error('Invalid summary');
  return data;
}

class VisitorStats extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    this.hidden = true;
    this.initialize();
  }
  initialize() {
    try {
      this.config = configuration;
      if (!this.config.enabled) return;
      // Collection can start before the read-only dashboard adapter is deployed.
      startTracking(this.config);
      if (!this.config.statsEndpoint) return;
      const endpoint = new URL(this.config.statsEndpoint);
      if (endpoint.protocol !== 'https:') return;
      this.shadowRoot.innerHTML = `
        <style></style>
        <section class="panel" aria-labelledby="visitors-title">
          <div class="header">
            <div class="heading"><h2 id="visitors-title">Visitors</h2><span class="period">Since 2026.11.25</span></div>
            <div class="summary"><span><strong data-total>—</strong>visits</span><span><strong data-countries>—</strong>countries / regions</span></div>
          </div>
          <div class="body">
            <div class="map"><svg viewBox="0 0 640 288" role="img" aria-label="Visitor distribution by country or region"><g data-land></g><g data-boundaries></g><g data-markers></g></svg></div>
            <div><ol class="ranking" aria-label="Top visitor countries"></ol><p class="message" role="status">Loading visitor statistics…</p><button type="button" class="retry" hidden>Retry</button></div>
          </div>
          <div class="footer">
            <details hidden><summary></summary><ol class="all-countries" aria-label="More visitor countries"></ol></details>
            <p class="status" hidden></p>
          </div>
        </section>`;
      this.shadowRoot.querySelector('style').textContent = styles;
      this.shadowRoot.querySelector('.retry').addEventListener('click', () => this.refresh());
      this.geometry = geometry;
      const land = this.shadowRoot.querySelector('[data-land]');
      for (const feature of this.geometry.features) {
        land.append(svgElement('path', { d: feature.path, class: feature.neutral ? 'land neutral' : 'land', 'data-country': feature.code }));
      }
      const boundaries = this.shadowRoot.querySelector('[data-boundaries]');
      for (const boundary of this.geometry.boundaries) {
        boundaries.append(svgElement('path', {
          d: boundary.path,
          class: `boundary ${boundary.type}${boundary.maritime ? ' maritime' : ''}`,
        }));
      }
      this.hidden = false;
      const saved = this.readSaved();
      if (saved) this.render(saved);
      this.refresh();
    } catch {
      if (this.shadowRoot.querySelector('.message')) this.fail();
    }
  }
  fail() {
    const message = this.shadowRoot.querySelector('.message');
    message.hidden = false;
    message.textContent = this.data ? 'Showing saved statistics.' : 'Visitor statistics are temporarily unavailable.';
    this.shadowRoot.querySelector('.retry').hidden = false;
  }
  get cacheKey() { return `visitor-stats:v1:${this.config.statsEndpoint}`; }
  readSaved() {
    try {
      const data = validate(JSON.parse(localStorage.getItem(this.cacheKey)));
      const age = Date.now() - Date.parse(data.updatedAt);
      return age >= -60000 && age <= MAX_SAVED_AGE ? data : null;
    } catch { return null; }
  }
  save(data) {
    try { localStorage.setItem(this.cacheKey, JSON.stringify(data)); }
    catch { /* Storage may be unavailable in private browsing. */ }
  }
  async refresh() {
    if (this.loading) return;
    this.loading = true;
    const root = this.shadowRoot;
    root.querySelector('.retry').hidden = true;
    root.querySelector('.panel').setAttribute('aria-busy', this.data ? 'false' : 'true');
    if (!this.data) root.querySelector('.message').textContent = 'Loading visitor statistics…';
    try {
      const data = validate(await readJSON(this.config.statsEndpoint));
      this.render(data);
      this.save(data);
    } catch { this.fail(); }
    finally {
      this.loading = false;
      root.querySelector('.panel').setAttribute('aria-busy', 'false');
    }
  }
  render(data) {
    this.data = data;
    const root = this.shadowRoot;
    root.querySelector('[data-total]').textContent = number.format(data.totalVisits);
    root.querySelector('[data-countries]').textContent = number.format(data.countryCount);
    root.querySelector('.period').title = `Updated ${new Date(data.updatedAt).toLocaleString()}`;
    const countries = [...data.countries].sort((a,b) => b.visits - a.visits || a.code.localeCompare(b.code));
    const rows = countries.map(country => {
      const row = document.createElement('li');
      const label = document.createElement('div'); label.className = 'country-label';
      const name = document.createElement('span'); name.textContent = regionName(country.code);
      const value = document.createElement('span'); value.textContent = number.format(country.visits);
      label.append(name, value);
      const track = document.createElement('div'); track.className = 'track'; track.setAttribute('aria-hidden','true');
      const fill = document.createElement('div'); fill.className = 'fill'; fill.style.width = `${country.visits / countries[0].visits * 100}%`;
      track.append(fill); row.append(label,track); return row;
    });
    root.querySelector('.ranking').replaceChildren(...rows.slice(0,6));
    root.querySelector('.all-countries').replaceChildren(...rows.slice(6));
    const details = root.querySelector('details');
    details.hidden = countries.length <= 6;
    details.querySelector('summary').textContent = `Show ${Math.max(0,countries.length - 6)} more`;
    const visits = new Set(countries.map(c => mapRegion(c.code)));
    root.querySelectorAll('.land').forEach(el => el.classList.toggle('visited',visits.has(el.dataset.country)));
    const markers = root.querySelector('[data-markers]'); markers.replaceChildren();
    // A shared China marker avoids overlapping dots over Taiwan and the coast.
    // The ranking above still reports every original region and visit count.
    const mapped = mapMarkers(countries);
    const max = Math.max(1, ...mapped.map(country => country.visits));
    for (const country of mapped) {
      const point = this.geometry.points[country.code];
      if (!point) continue;
      const radius = 3 + 4 * Math.sqrt(country.visits / max);
      const halo = svgElement('circle',{cx:point[0],cy:point[1],r:radius*1.8,class:'halo'});
      const marker = svgElement('circle',{cx:point[0],cy:point[1],r:radius,class:'marker'});
      const title = svgElement('title',{}); title.textContent = `${regionName(country.code)}: ${number.format(country.visits)} visits`;
      if (country.regions.length > 1 || country.regions[0].code !== country.code) {
        title.textContent += ` (${country.regions.map(region => `${regionName(region.code)}: ${number.format(region.visits)}`).join('; ')})`;
      }
      marker.append(title); markers.append(halo,marker);
    }
    const message = root.querySelector('.message');
    message.hidden = countries.length > 0;
    message.textContent = data.totalVisits ? 'No geographic data available yet.' : 'No visits recorded yet.';
    const status = root.querySelector('.status');
    status.hidden = !data.unknownVisits;
    status.textContent = `${number.format(data.unknownVisits)} visits with unknown location`;
  }
}

if (!customElements.get('visitor-stats')) customElements.define('visitor-stats', VisitorStats);
