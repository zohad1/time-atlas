import { z } from 'zod';
import { FIRST_YEAR, LAST_YEAR } from './year.ts';

/** The HTTP contract. The API validates with these, the browser uses their types. */

export const yearSchema = z.coerce
  .number()
  .int()
  .min(FIRST_YEAR)
  .max(LAST_YEAR)
  .refine((year) => year !== 0, 'There is no year 0. Use -1 for 1 BCE or 1 for 1 CE.');

export const statesQuery = z.object({
  year: yearSchema,
  limit: z.coerce.number().int().min(1).max(300).default(300),
});

export const rulersQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export const searchQuery = z.object({
  q: z.string().trim().min(1).max(80),
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

const stateRef = z.object({ id: z.string(), name: z.string(), pigment: z.number().int() });
const span = z.object({ from: z.number().int(), to: z.number().int() });

export const stateInYear = stateRef.extend({ area: z.number() });
export const statesResponse = z.object({ year: z.number().int(), states: z.array(stateInYear) });

export const stateResponse = stateRef.extend({
  ...span.shape,
  peak: z.object({ year: z.number().int(), area: z.number() }),
  wikipedia: z.string().nullable(),
  spans: z.array(span.extend({ area: z.number() })),
});

export const reign = stateRef.extend(span.shape);
export const rulersResponse = z.object({
  lat: z.number(),
  lng: z.number(),
  /** Closest city within 150 km, or null in the wilderness. */
  nearestCity: z.object({ name: z.string(), country: z.string(), km: z.number() }).nullable(),
  reigns: z.array(reign),
});

export const searchResult = z.discriminatedUnion('kind', [
  stateRef.extend({ kind: z.literal('state'), ...span.shape, peakYear: z.number().int() }),
  z.object({
    kind: z.literal('city'),
    name: z.string(),
    country: z.string(),
    lat: z.number(),
    lng: z.number(),
  }),
]);
export const searchResponse = z.object({ results: z.array(searchResult) });

export const errorResponse = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export type StatesResponse = z.infer<typeof statesResponse>;
export type StateResponse = z.infer<typeof stateResponse>;
export type Reign = z.infer<typeof reign>;
export type RulersResponse = z.infer<typeof rulersResponse>;
export type SearchResult = z.infer<typeof searchResult>;
export type SearchResponse = z.infer<typeof searchResponse>;
