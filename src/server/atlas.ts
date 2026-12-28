import 'server-only';
import type {
  Reign,
  RulersResponse,
  SearchResult,
  StateResponse,
  StatesResponse,
} from '../shared/api.ts';
import { containsPoint, distanceKm } from './geometry.ts';
import { fillGaps, mergeReigns } from './reigns.ts';
import { getCities, getPolities, getTerritories, type IndexedTerritory } from './repository.ts';
import { type Candidate, rank } from './search.ts';

/**
 * Simplified coastlines can leave a harbour city just offshore.
 * When no state covers the exact point, look this many degrees (about 15 km) around it.
 */
const SHORE_TOLERANCE = 0.14;
const NEAREST_CITY_KM = 150;

export async function statesInYear(year: number, limit: number): Promise<StatesResponse> {
  const { all } = await getPolities();
  const states = all
    .flatMap(({ id, name, pigment, spans }) => {
      const span = spans.find((candidate) => candidate.from <= year && candidate.to >= year);
      return span ? [{ id, name, pigment, area: span.area }] : [];
    })
    .sort((a, b) => b.area - a.area)
    .slice(0, limit);
  return { year, states };
}

export async function stateById(id: string): Promise<StateResponse | undefined> {
  return (await getPolities()).byId.get(id);
}

export async function rulersAt(lat: number, lng: number): Promise<Reign[]> {
  const territories = await getTerritories();
  const direct = mergeReigns(reignsCovering(territories, lat, lng));

  const d = SHORE_TOLERANCE;
  const around = [
    [d, 0],
    [-d, 0],
    [0, d],
    [0, -d],
    [d, d],
    [d, -d],
    [-d, d],
    [-d, -d],
  ] as const;
  const nearby = around.flatMap(([north, east]) =>
    reignsCovering(territories, lat + north, lng + east),
  );
  return fillGaps(direct, mergeReigns(nearby));
}

export async function nearestCity(
  lat: number,
  lng: number,
): Promise<RulersResponse['nearestCity']> {
  let best: RulersResponse['nearestCity'] = null;
  for (const city of await getCities()) {
    const km = distanceKm(lat, lng, city.lat, city.lng);
    if (km <= (best?.km ?? NEAREST_CITY_KM)) best = { name: city.name, country: city.country, km };
  }
  return best && { ...best, km: Math.round(best.km) };
}

function reignsCovering(territories: IndexedTerritory[], lat: number, lng: number): Reign[] {
  return territories
    .filter(({ parts }) => containsPoint(parts, lng, lat))
    .map(({ properties: { id, n, p, f, t } }) => ({ id, name: n, pigment: p, from: f, to: t }));
}

export async function search(query: string, limit: number): Promise<SearchResult[]> {
  const [{ all }, cities] = await Promise.all([getPolities(), getCities()]);
  const candidates: Candidate<SearchResult>[] = [
    ...all.map(({ id, name, pigment, from, to, peak }) => ({
      text: name,
      // Puts a large empire on the same scale as a large city.
      importance: peak.area,
      value: { kind: 'state' as const, id, name, pigment, from, to, peakYear: peak.year },
    })),
    ...cities.map(({ name, country, lat, lng, population }) => ({
      text: name,
      importance: population,
      value: { kind: 'city' as const, name, country, lat, lng },
    })),
  ];
  return rank(query, candidates, limit);
}
