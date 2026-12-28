import type { FeatureCollection, MultiPolygon } from 'geojson';

/** A stretch of years during which a state held one territory. Both ends are included. */
export interface Span {
  from: number;
  to: number;
  /** Square kilometres, from the source dataset. */
  area: number;
}

export interface Polity {
  id: string;
  name: string;
  /** Index into PIGMENTS. */
  pigment: number;
  from: number;
  to: number;
  peak: { year: number; area: number };
  /** Wikipedia page title, or null when the dataset has none. */
  wikipedia: string | null;
  spans: Span[];
}

export interface City {
  name: string;
  country: string;
  lng: number;
  lat: number;
  population: number;
}

/** Short keys, because these repeat thousands of times in the border files. */
export interface TerritoryProperties {
  /** Polity id. */
  id: string;
  /** Polity name. */
  n: string;
  /** Pigment index. */
  p: number;
  /** First year. */
  f: number;
  /** Last year. */
  t: number;
  /** Area in km². */
  a: number;
  /** Label position. */
  x: number;
  y: number;
}

export type TerritoryCollection = FeatureCollection<MultiPolygon, TerritoryProperties>;

export interface BorderChunk {
  from: number;
  to: number;
  file: string;
}

export interface Manifest {
  dataset: { name: string; version: string; license: string; url: string };
  chunks: BorderChunk[];
}

/** Areas of the largest states, sampled over time, for the timeline chart. */
export interface TimelineData {
  years: number[];
  series: { id: string; name: string; pigment: number; areas: number[] }[];
}
