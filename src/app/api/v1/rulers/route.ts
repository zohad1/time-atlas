import { nearestCity, rulersAt } from '@/server/atlas';
import { parseQuery, route } from '@/server/http';
import { rulersQuery } from '@/shared/api';

export const GET = route(async (request) => {
  const { lat, lng } = parseQuery(request, rulersQuery);
  const [reigns, city] = await Promise.all([rulersAt(lat, lng), nearestCity(lat, lng)]);
  return { lat, lng, nearestCity: city, reigns };
});
