import { stateById } from '@/server/atlas';
import { ApiError, route } from '@/server/http';

export const GET = route(async (_request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const state = await stateById(id);
  if (!state) throw new ApiError(404, 'state_not_found', `No state has the id "${id}".`);
  return state;
});
