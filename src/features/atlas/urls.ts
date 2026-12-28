import type { Place } from './store';

/** Rounded to about 100 m, so nearby clicks can share a cached answer. */
export const rulersUrl = ({ lat, lng }: Place) =>
  `/api/v1/rulers?lat=${lat.toFixed(3)}&lng=${lng.toFixed(3)}`;

export const stateUrl = (id: string) => `/api/v1/states/${encodeURIComponent(id)}`;

export const searchUrl = (query: string) => `/api/v1/search?q=${encodeURIComponent(query)}`;
