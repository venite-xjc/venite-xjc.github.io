# Visitor map reference and regeneration

The visitor map follows the PRC cartographic representation requested by the site
owner. This is a custom statistical visualization, **not an independently
reviewed or certified standard map**. A source map's review number does not
constitute approval of this component.

## Boundary reference

Land polygons and separate boundary layers come from
[ggmapcn-data](https://github.com/Rimagination/ggmapcn-data), revision
`9897175474d8120b6ad43c218d2e945b42f5785e`, retrieved on 2026-12-18.
The [ggmapcn source documentation](https://github.com/Rimagination/ggmapcn#data-sources)
identifies these world vectors as originating from the data used by Di et al.
(2025), *Sustainable dynamics and driving factors of the global virtual water
trade in crops*, and sharing their source with world map GS(2025)0904.
That identifier describes the upstream reference, not this generated SVG.
ggmapcn is authored by Liang Ren and distributed under GPL-3. A copy of that
upstream license is in [map-tools/LICENSE-GPL-3.0.txt](map-tools/LICENSE-GPL-3.0.txt);
consult the upstream project and data provider for source-data terms.

The relevant official guidance is the Ministry of Natural Resources'
[公开地图内容表示规范, 自然资规〔2023〕2号](https://ghzyj.gz.gov.cn/zwgk/newzcfg/ywly/content/post_9466245.html).
An official world-map preview was also inspected on
[Tianditu Beijing](https://beijing.tianditu.gov.cn/bzdt/).
The MNR standard-map download service was inaccessible during this update;
the vector files were obtained from the upstream project, not directly from MNR.
No review number is displayed as an approval mark on the visitor widget.

The imported layers include mainland China, Hainan, Taiwan, the southern islands,
the Diaoyu-area islands, and separate maritime boundary segments. China's land
outline uses the reference's depiction of Aksai Chin and Zangnan. International,
regional, undefined and military demarcation lines retain distinct layer types.
Kashmir and the source's unassigned area remain neutral and are excluded from
country visit fills. Internationally disputed boundaries follow the requested
PRC reference here; this does not assert universal agreement on sovereignty.

## Statistics and rendering

GoatCounter's `CN`, `TW`, `HK` and `MO` records remain separate statistical rows:
their visit values, total and reported country/region count are not rewritten.
Labels qualify Taiwan, Hong Kong and Macao with China. All four codes refer to
the same China land feature and one combined marker. Its tooltip gives the
summed visits and each contributing region. This avoids overlapping markers
covering Taiwan and the adjacent coast; the ranking keeps the original detail.

Natural Earth data via `@d3-maps/atlas` 1.0.0 is used **only for approximate marker
anchors**, not political boundaries. The previous atlas's `CN-TW` metadata code
is explicitly mapped to GoatCounter's `TW`. These markers are approximate
country/region centroids and do not locate individual visitors. The `TW`, `HK`
and `MO` anchors remain available in the geometry, although their visits are
drawn at the shared `CN` anchor.

The display uses `d3-geo` 3.1.1's Natural Earth projection, the existing 640×288
viewBox, and 0.1 SVG-coordinate precision. Coastline vertices are simplified by
0.025 degrees with topology preservation; no island feature is intentionally
removed. Redundant SVG vertices are removed and relative commands used without
changing the geometry at that precision. This is a compact overview, not a
detailed boundary reference.
Runtime assets stay bundled locally, with no new external map service request.

## Reproduce the geometry

Normal component edits only require `npm ci` and `npm run build` in
`visitor-stats`. To regenerate geometry, also run
`python -m pip install -r map-tools/requirements.txt` in a temporary Python
environment outside this repository.

Download `world_countries.rda` and `world_boundaries.rda` from
`https://raw.githubusercontent.com/Rimagination/ggmapcn-data/9897175474d8120b6ad43c218d2e945b42f5785e/data/`
into a temporary directory. `map-tools/prepare.py` checks their SHA-256 digests
before converting them, and checks reference coverage at selected China points.
Do not commit those large source downloads or intermediate files.

From `visitor-stats`:

```sh
python map-tools/prepare.py /path/to/downloads /path/to/prepared
node map-tools/build-map.mjs /path/to/prepared
npm run build
```

When updating the source version, review boundary types, small islands, maritime
segments and neutral areas again. Do not replace them with generic country
polygon outlines or label the generated output as an officially approved map.
