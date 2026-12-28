import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const CACHE_DIR = path.join(ROOT, '.cache');
export const BORDERS_DIR = path.join(ROOT, 'public/data/v1');
export const RELIEF_DIR = path.join(ROOT, 'public/relief/v1');
export const SERVER_DATA_DIR = path.join(ROOT, 'data');

/** Every source is pinned to a version and checked against a hash, so builds are repeatable. */
export const SOURCES = {
  borders: {
    url: 'https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.2/cliopatria.geojson.zip',
    file: 'cliopatria-v0.2.2.zip',
    sha256: '20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003',
  },
  cities: {
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places_simple.geojson',
    file: 'ne-cities.geojson',
    sha256: 'fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f',
  },
  land: {
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_land.geojson',
    file: 'ne-land.geojson',
    sha256: 'e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b',
  },
  relief: {
    url: 'https://naciscdn.org/naturalearth/50m/raster/GRAY_50M_SR_OB.zip',
    file: 'ne-relief.zip',
    sha256: '60da5a9845131f0f74e5bd36a904957143bb2faccb9d01cbbb4a1651317df397',
  },
} as const;

export const DATASET = {
  name: 'Cliopatria',
  version: '0.2.2',
  license: 'CC BY 4.0',
  url: 'https://github.com/Seshat-Global-History-Databank/cliopatria',
};

/** Era boundaries, chosen so that every chunk stays near 100 KB compressed. */
export const CHUNK_STARTS = [
  -3400, -1000, -300, 300, 700, 1000, 1250, 1450, 1600, 1750, 1850, 1920,
];

/** Share of vertices kept when borders are simplified. */
export const SIMPLIFY_KEEP = '12%';
/** Decimal places kept in coordinates. 0.01° is about 1 km. */
export const COORDINATE_DECIMALS = 2;
