import { statesInYear } from '@/server/atlas';
import { parseQuery, route } from '@/server/http';
import { statesQuery } from '@/shared/api';

export const GET = route(async (request) => {
  const { year, limit } = parseQuery(request, statesQuery);
  return statesInYear(year, limit);
});
