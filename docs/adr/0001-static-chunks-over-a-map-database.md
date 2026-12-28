# ADR 1: Ship borders as static time chunks, not from a map database

**Status:** accepted, 29 December 2026

## Context

The atlas shows 5,424 years of borders. The source, [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) v0.2.2,
is a 177 MB GeoJSON file with 13,246 records and 3.9 million vertices. It changes a few times a year.

Dragging the timeline must feel instant, on a phone, on free hosting.

## Options

| Option                   | For                                                       | Against                                                                                                        |
| ------------------------ | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| PostGIS behind an API    | Flexible queries                                          | A network round trip per year. A database to run and pay for, holding data that never changes between releases |
| Vector tiles (PMTiles)   | Scales to any size                                        | Needs Tippecanoe or similar in the build. Many requests for a small total                                      |
| One simplified file      | Simplest                                                  | 22 MB of JSON to parse on every phone                                                                          |
| **Static chunks by era** | One small request per era, cached forever, no server work | Records that span two eras are stored twice                                                                    |

## Measurements

Taken on the real dataset, keeping only top-level states, simplified and rounded to 0.01°:

|                           | Raw              | Brotli                                |
| ------------------------- | ---------------- | ------------------------------------- |
| Everything in one GeoJSON | 21.8 MB          | 659 KB                                |
| 12 era chunks, GeoJSON    | 20.5 MB in total | **936 KB in total, 9 to 125 KB each** |
| 12 era chunks, TopoJSON   | 5.8 MB in total  | 1,055 KB in total                     |

TopoJSON was expected to win and did not. Brotli already removes the repetition between years,
and GeoJSON needs no decoder in the browser.

## Decision

Static GeoJSON chunks by era. The browser holds the current chunk and filters it by year.

A small API covers what files cannot do well: finding everyone who ruled a point, and search.
It reads the same borders into memory, so there is one source of truth and no database.

## Consequences

- Scrubbing inside an era makes no network requests.
- Crossing into a new era loads one chunk. Neighbouring chunks are fetched ahead of time.
- A dataset update means running `npm run data:build` and committing the result.
