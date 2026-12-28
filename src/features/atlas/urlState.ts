import { type Selection, useAtlas } from './store';

const round = (value: number) => Number(value.toFixed(3));

/** Reads a shared link such as /?year=1600&at=33.684,73.048&name=Islamabad */
export function parseLink(search: string): { year?: number; selection: Selection } {
  const params = new URLSearchParams(search);
  const rawYear = params.get('year');
  const year = Number(rawYear);
  const link: { year?: number; selection: Selection } = { selection: null };
  if (rawYear && Number.isInteger(year) && year !== 0) link.year = year;

  const [lat = Number.NaN, lng = Number.NaN] = (params.get('at') ?? '')
    .split(',')
    .map((part) => (part.trim() ? Number(part) : Number.NaN));
  const state = params.get('state');
  if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    const name = params.get('name')?.slice(0, 80);
    link.selection = { kind: 'place', place: name ? { lat, lng, name } : { lat, lng } };
  } else if (state && /^[a-z0-9-]{1,120}$/.test(state)) {
    link.selection = { kind: 'state', id: state };
  }
  return link;
}

export function buildLink(year: number, selection: Selection): string {
  const params = new URLSearchParams({ year: String(year) });
  if (selection?.kind === 'state') params.set('state', selection.id);
  if (selection?.kind === 'place') {
    const { lat, lng, name } = selection.place;
    params.set('at', `${round(lat)},${round(lng)}`);
    if (name) params.set('name', name);
  }
  return `?${params.toString().replaceAll('%2C', ',')}`;
}

/** Applies the link once, then keeps the address bar up to date. Returns a clean-up function. */
export function syncWithUrl(): () => void {
  const { year, selection } = parseLink(window.location.search);
  const store = useAtlas.getState();
  if (year !== undefined) store.setYear(year);
  if (selection) store.select(selection);
  if (selection?.kind === 'place') {
    store.flyTo({ center: [selection.place.lng, selection.place.lat], zoom: 3.4 });
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = useAtlas.subscribe((state, previous) => {
    if (state.year === previous.year && state.selection === previous.selection) return;
    // Browsers limit how often the address may change, so wait until things settle.
    clearTimeout(timer);
    timer = setTimeout(() => {
      window.history.replaceState(null, '', buildLink(state.year, state.selection));
    }, 250);
  });
  return () => {
    clearTimeout(timer);
    stop();
  };
}
