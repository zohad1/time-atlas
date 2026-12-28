import 'server-only';
import type { z } from 'zod';

/** Answers only change when a new version is deployed, so shared caches can keep them for a day. */
const CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Wraps a handler so that every route caches, validates and fails in the same way. */
export function route<Context>(handler: (request: Request, context: Context) => Promise<unknown>) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      const body = await handler(request, context);
      return Response.json(body, {
        headers: { 'Cache-Control': CACHE, 'Access-Control-Allow-Origin': '*' },
      });
    } catch (error) {
      if (error instanceof ApiError) return failure(error);
      console.error('Unhandled API error', error);
      return failure(new ApiError(500, 'internal_error', 'Something went wrong on our side.'));
    }
  };
}

function failure({ status, code, message }: ApiError): Response {
  return Response.json(
    { error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } },
  );
}

export function parseQuery<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): z.output<Schema> {
  // Empty values count as missing. Otherwise "?lat=" would silently become 0.
  const params = [...new URL(request.url).searchParams].filter(([, value]) => value.trim() !== '');
  const result = schema.safeParse(Object.fromEntries(params));
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue?.path.join('.') ?? '';
  const isMissing = field !== '' && !params.some(([name]) => name === field);
  throw new ApiError(
    400,
    'invalid_query',
    isMissing ? `${field}: This parameter is required.` : `${field}: ${issue?.message}`,
  );
}
