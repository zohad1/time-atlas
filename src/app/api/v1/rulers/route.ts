import { rulersAt } from '@/server/atlas';
import { parseQuery, route } from '@/server/http';
import { rulersQuery } from '@/shared/api';

export const GET = route(async (request) => {
  const { lat, lng } = parseQuery(request, rulersQuery);
  return { lat, lng, reigns: await rulersAt(lat, lng) };
});
