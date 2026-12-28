import 'server-only';
import { z } from 'zod';
import * as api from '../shared/api.ts';

const json = (schema: z.ZodType) => ({
  content: { 'application/json': { schema: z.toJSONSchema(schema) } },
});

function queryParameters(schema: z.ZodObject) {
  const { properties = {}, required = [] } = z.toJSONSchema(schema, { io: 'output' });
  return Object.entries(properties).map(([name, property]) => ({
    name,
    in: 'query',
    required: required.includes(name) && !(property as { default?: unknown }).default,
    schema: property,
  }));
}

const operation = (summary: string, parameters: unknown[], response: z.ZodType) => ({
  get: {
    summary,
    parameters,
    responses: {
      200: { description: 'OK', ...json(response) },
      default: { description: 'Error', ...json(api.errorResponse) },
    },
  },
});

/** Generated from the schemas that validate requests, so the documentation cannot go stale. */
export function openApiDocument() {
  const id = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
  return {
    openapi: '3.1.0',
    info: {
      title: 'Time Atlas API',
      version: '1.0.0',
      description: 'Borders from 3400 BCE to 2024 CE. Years are integers, negative for BCE.',
      license: { name: 'Data: CC BY 4.0 (Cliopatria, Seshat Global History Databank)' },
    },
    paths: {
      '/api/v1/states': operation(
        'States that existed in a year, largest first',
        queryParameters(api.statesQuery),
        api.statesResponse,
      ),
      '/api/v1/states/{id}': operation(
        'One state and its territory over time',
        [id],
        api.stateResponse,
      ),
      '/api/v1/rulers': operation(
        'Everyone who ruled a point, oldest first',
        queryParameters(api.rulersQuery),
        api.rulersResponse,
      ),
      '/api/v1/search': operation(
        'Find states and cities by name',
        queryParameters(api.searchQuery),
        api.searchResponse,
      ),
    },
  };
}
