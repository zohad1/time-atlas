import { search } from '@/server/atlas';
import { parseQuery, route } from '@/server/http';
import { searchQuery } from '@/shared/api';

export const GET = route(async (request) => {
  const { q, limit } = parseQuery(request, searchQuery);
  return { results: await search(q, limit) };
});
