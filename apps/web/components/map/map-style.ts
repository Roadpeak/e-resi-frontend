import type { StyleSpecification } from 'maplibre-gl';

/** Free vector map from OpenFreeMap: no key, sharp at any zoom, allowed on commercial sites. */
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

const LAND = '#f3f4f6', BLOCK = '#eaecf0', GREEN = '#cdeed6', WATER = '#97dbef', LOCAL = '#ffffff', LOCAL_EDGE = '#dde2e9', MAIN = '#b3c1d1', MAIN_EDGE = '#9fb0c3', TRUNK = '#8fa6bf', TRUNK_EDGE = '#7e96b0';

/** Plain street tiles, should the vector map be unreachable. */
export const PLAIN: StyleSpecification = {
  version: 8,
  sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors' } },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

/** Colours for one layer, after the Google map people know: pale ground, soft green, blue-grey main roads. */
function paintFor(id: string, type: string): Record<string, unknown> | null {
  if (id === 'background') return { 'background-color': LAND };
  if (id === 'water') return { 'fill-color': WATER };
  if (/^waterway_(river|other|tunnel)/.test(id)) return { 'line-color': WATER };
  if (id === 'landuse_residential') return { 'fill-color': BLOCK };
  if (id === 'park') return { 'fill-color': GREEN, 'fill-outline-color': GREEN };
  if (/^(landcover_(wood|grass)|landuse_(pitch|track|cemetery))$/.test(id)) return { 'fill-color': GREEN };
  if (id === 'landuse_hospital') return { 'fill-color': '#fbe9ec' };
  if (id === 'landuse_school') return { 'fill-color': '#eceff5' };
  if (id === 'building') return { 'fill-color': '#e4e7ec', 'fill-outline-color': '#d8dce3' };
  if (type === 'line' && /^(road|bridge|tunnel)_/.test(id) && !/rail|pattern|arrow|path/.test(id)) {
    const edge = id.includes('casing');
    if (/motorway/.test(id)) return { 'line-color': edge ? TRUNK_EDGE : TRUNK };
    if (/trunk_primary|secondary_tertiary|_link/.test(id)) return { 'line-color': edge ? MAIN_EDGE : MAIN };
    return { 'line-color': edge ? LOCAL_EDGE : LOCAL };
  }
  if (/^highway-name/.test(id)) return { 'text-color': '#4d5a6a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 };
  if (/^label_(other|village)/.test(id)) return { 'text-color': '#4d5a6a', 'text-halo-color': '#ffffff' };
  return null;
}

/** Shops, schools and the like appear a little earlier than the style has them. */
const SOONER: Record<string, number> = { poi_r1: 13.5, poi_r7: 14.5, poi_r20: 15.5, 'highway-name-minor': 14 };

/** Places nobody choosing a home looks for. */
const CLUTTER = ['waste_basket', 'toilets', 'recycling', 'bicycle_parking', 'bollard', 'gate', 'lift_gate', 'cycle_barrier', 'stile', 'drinking_water', 'bench', 'shelter', 'vending_machine', 'telephone'];

let ready: Promise<StyleSpecification> | null = null;

export function mapStyle(): Promise<StyleSpecification> {
  ready ??= fetch(STYLE, { signal: AbortSignal.timeout(8000) }).then(async (res) => {
    if (!res.ok) throw new Error(`map style ${res.status}`);
    const style = (await res.json()) as StyleSpecification;
    style.layers = style.layers.filter((l) => l.id !== 'natural_earth' && l.id !== 'building-3d').map((l) => {
      const paint = paintFor(l.id, l.type);
      if (l.type === 'symbol' && !l.id.startsWith('water')) {
        const font = l.layout?.['text-font'];
        if (Array.isArray(font)) l = { ...l, layout: { ...l.layout, 'text-font': font.map((f) => String(f).replace('Italic', 'Regular')) } };
        if (/^poi_r/.test(l.id)) {
          const useful = ['!', ['any', ['in', ['get', 'subclass'], ['literal', CLUTTER]], ['in', ['get', 'class'], ['literal', CLUTTER]]]];
          l = { ...l, filter: (l.filter ? ['all', l.filter, useful] : useful) as typeof l.filter };
        }
      }
      return { ...l, ...(paint && { paint: { ...l.paint, ...paint } }), ...(SOONER[l.id] && { minzoom: SOONER[l.id] }) } as typeof l;
    });
    return style;
  }).catch(() => { ready = null; return PLAIN; });
  return ready;
}
