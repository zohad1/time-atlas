import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import sharp from 'sharp';

const TILE = 512;
const MAX_ZOOM = 4;
/** Working size of the equirectangular source. Enough detail for zoom 4. */
const WIDTH = 10800;
const HEIGHT = 5400;

/** Land runs from deep shadow to sunlit stone. */
const LAND_DARK = [112, 98, 80] as const;
const LAND_LIGHT = [246, 239, 224] as const;

/**
 * Cuts the Natural Earth shaded relief into web map tiles.
 * Land is opaque stone. Sea is transparent with soft shading, so the page can colour the water.
 */
export async function buildReliefTiles(
  reliefTiff: Buffer,
  land: FeatureCollection<Polygon | MultiPolygon>,
  outputDir: string,
): Promise<number> {
  const options = { limitInputPixels: false } as const;
  const [shade, mask] = await Promise.all([
    sharp(reliefTiff, options).greyscale().resize(WIDTH, HEIGHT).raw().toBuffer(),
    sharp(Buffer.from(landSvg(land)), { ...options, unlimited: true })
      .extractChannel('red')
      .raw()
      .toBuffer(),
  ]);

  let count = 0;
  for (let zoom = 0; zoom <= MAX_ZOOM; zoom++) {
    const size = 2 ** zoom;
    for (let x = 0; x < size; x++) {
      const folder = path.join(outputDir, String(zoom), String(x));
      await mkdir(folder, { recursive: true });
      await Promise.all(
        Array.from({ length: size }, (_, y) =>
          sharp(renderTile(shade, mask, zoom, x, y), {
            raw: { width: TILE, height: TILE, channels: 4 },
          })
            .webp({ quality: 72, alphaQuality: 60, effort: 5 })
            .toFile(path.join(folder, `${y}.webp`)),
        ),
      );
      count += size;
    }
  }
  return count;
}

function renderTile(shade: Buffer, mask: Buffer, zoom: number, tileX: number, tileY: number) {
  const pixels = Buffer.alloc(TILE * TILE * 4);
  const world = TILE * 2 ** zoom;
  // Source pixels per tile pixel. Low zooms average several so they do not shimmer.
  const step = WIDTH / world;
  const samples = Math.max(1, Math.min(8, Math.round(step)));

  for (let row = 0; row < TILE; row++) {
    const mercator = Math.PI * (1 - (2 * (tileY * TILE + row + 0.5)) / world);
    const lat = (Math.atan(Math.sinh(mercator)) * 180) / Math.PI;
    const sourceY = ((90 - lat) / 180) * HEIGHT;
    for (let column = 0; column < TILE; column++) {
      const sourceX = (tileX * TILE + column + 0.5) * step;
      let light = 0;
      let landShare = 0;
      for (let s = 0; s < samples; s++) {
        const offset = samples === 1 ? 0 : (s + 0.5) / samples - 0.5;
        const x = wrap(sourceX + offset * step);
        const y = Math.max(0, Math.min(HEIGHT - 1, Math.floor(sourceY + offset * step)));
        const index = y * WIDTH + x;
        light += shade[index] ?? 0;
        landShare += mask[index] ?? 0;
      }
      light /= samples * 255;
      landShare /= samples * 255;

      const land = smooth(0.35, 0.95, light);
      const seaShade = 0.42 * (1 - smooth(0.3, 0.85, light));
      const at = (row * TILE + column) * 4;
      const alpha = landShare + (1 - landShare) * seaShade;
      for (let channel = 0; channel < 3; channel++) {
        const dark = LAND_DARK[channel] ?? 0;
        const stone = dark + ((LAND_LIGHT[channel] ?? 0) - dark) * land;
        pixels[at + channel] = alpha > 0 ? Math.round((stone * landShare) / alpha) : 0;
      }
      pixels[at + 3] = Math.round(alpha * 255);
    }
  }
  return pixels;
}

const wrap = (x: number) => ((Math.floor(x) % WIDTH) + WIDTH) % WIDTH;

function smooth(low: number, high: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

function landSvg(land: FeatureCollection<Polygon | MultiPolygon>): string {
  const ringPath = (ring: Position[]) =>
    `M${ring
      .map(([lng = 0, lat = 0]) =>
        [(((lng + 180) / 360) * WIDTH).toFixed(1), (((90 - lat) / 180) * HEIGHT).toFixed(1)].join(
          ' ',
        ),
      )
      .join('L')}Z`;
  const paths = land.features.flatMap(({ geometry }) =>
    (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(
      (polygon) => `<path d="${polygon.map(ringPath).join('')}"/>`,
    ),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><rect width="100%" height="100%"/><g fill="#fff" fill-rule="evenodd">${paths.join('')}</g></svg>`;
}
