import type { FeatureCollection, Point } from 'geojson';
import type { City } from '../../src/shared/types.ts';

interface SourceCity {
  name: string;
  adm0name: string;
  pop_max: number;
}

export function buildCities(source: FeatureCollection<Point, SourceCity>): City[] {
  return source.features
    .map(({ properties, geometry }) => {
      const [lng = 0, lat = 0] = geometry.coordinates;
      return {
        name: properties.name,
        country: properties.adm0name,
        lng: Number(lng.toFixed(3)),
        lat: Number(lat.toFixed(3)),
        population: Math.max(0, properties.pop_max),
      };
    })
    .sort((a, b) => b.population - a.population);
}
