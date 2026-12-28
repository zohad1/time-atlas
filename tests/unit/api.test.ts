import { describe, expect, it } from 'vitest';
import { GET as getOpenApi } from '@/app/api/v1/openapi/route';
import { GET as getRulers } from '@/app/api/v1/rulers/route';
import { GET as getSearch } from '@/app/api/v1/search/route';
import { GET as getState } from '@/app/api/v1/states/[id]/route';
import { GET as getStates } from '@/app/api/v1/states/route';
import {
  errorResponse,
  rulersResponse,
  searchResponse,
  stateResponse,
  statesResponse,
} from '@/shared/api';

type Handler = (request: Request, context: undefined) => Promise<Response>;
const call = (handler: Handler, query: string) =>
  handler(new Request(`http://test.local/?${query}`), undefined);
const state = (id: string) =>
  getState(new Request('http://test.local/'), { params: Promise.resolve({ id }) });

describe('GET /states', () => {
  it('lists the states of a year, largest first', async () => {
    const response = await call(getStates, 'year=1600&limit=5');
    const { states } = statesResponse.parse(await response.json());
    expect(states).toHaveLength(5);
    expect(states.map(({ area }) => area)).toEqual(
      states.map(({ area }) => area).sort((a, b) => b - a),
    );
    expect(response.headers.get('Cache-Control')).toContain('s-maxage');
  });
});

describe('GET /states/{id}', () => {
  it('returns one state', async () => {
    const body = stateResponse.parse(await (await state('mughal-empire')).json());
    expect(body.name).toBe('Mughal Empire');
  });

  it('answers 404 for an unknown id, including names built into JavaScript', async () => {
    expect((await state('atlantis')).status).toBe(404);
    expect((await state('__proto__')).status).toBe(404);
    expect((await state('constructor')).status).toBe(404);
  });
});

describe('GET /rulers', () => {
  const rulersOf = async (lat: number, lng: number) =>
    rulersResponse.parse(await (await call(getRulers, `lat=${lat}&lng=${lng}`)).json()).reigns;

  it.each([
    [
      'Islamabad',
      33.684,
      73.048,
      ['maurya-empire', 'mughal-empire', 'sikh-empire', 'british-empire'],
    ],
    ['Rome', 41.89, 12.49, ['roman-republic', 'roman-empire', 'papal-states']],
    ['Karachi, on the coast', 24.86, 67.01, ['mughal-empire', 'islamic-republic-of-pakistan']],
  ])('knows who ruled %s', async (_city, lat, lng, expected) => {
    const ids = (await rulersOf(lat, lng)).map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(expected));
  });

  it('is sorted by time', async () => {
    const starts = (await rulersOf(41.01, 28.97)).map(({ from }) => from);
    expect(starts).toEqual(starts.toSorted((a, b) => a - b));
  });

  it('finds nobody in the middle of the ocean', async () => {
    expect(await rulersOf(-40, -120)).toEqual([]);
  });
});

describe('GET /search', () => {
  it('finds states and cities together', async () => {
    const { results } = searchResponse.parse(await (await call(getSearch, 'q=delhi')).json());
    expect(results.map(({ kind }) => kind)).toEqual(expect.arrayContaining(['state', 'city']));
  });

  it('returns an empty list when nothing matches', async () => {
    expect(await (await call(getSearch, 'q=zzzzzz')).json()).toEqual({ results: [] });
  });
});

describe('bad input', () => {
  it.each([
    ['year 0', getStates, 'year=0'],
    ['no year', getStates, ''],
    ['a year out of range', getStates, 'year=9999'],
    ['a fraction of a year', getStates, 'year=1600.5'],
    ['a limit of 0', getStates, 'year=1600&limit=0'],
    ['an empty latitude', getRulers, 'lat=&lng=5'],
    ['an impossible latitude', getRulers, 'lat=91&lng=5'],
    ['text for a number', getRulers, 'lat=north&lng=5'],
    ['a blank search', getSearch, 'q=%20%20'],
    ['a very long search', getSearch, `q=${'a'.repeat(81)}`],
  ] as [string, Handler, string][])('explains %s', async (_label, handler, query) => {
    const response = await call(handler, query);
    expect(response.status).toBe(400);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const { error } = errorResponse.parse(await response.json());
    expect(error.code).toBe('invalid_query');
    expect(error.message).not.toContain('undefined');
  });
});

it('publishes an OpenAPI document that covers every route', async () => {
  const document = await (await getOpenApi(new Request('http://test.local/'), undefined)).json();
  expect(document.openapi).toBe('3.1.0');
  expect(Object.keys(document.paths)).toHaveLength(4);
  const [year] = document.paths['/api/v1/states'].get.parameters;
  expect(year).toMatchObject({ name: 'year', required: true });
});
