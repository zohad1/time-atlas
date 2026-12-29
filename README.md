# Time Atlas

**Who ruled your city?** Drag through 5,000 years of borders on a globe, or pin any place and see every state that held it.

**[Open time-atlas-peach.vercel.app](https://time-atlas-peach.vercel.app)**

[![CI](https://github.com/zohad1/time-atlas/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/time-atlas/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-1d4257)](LICENSE)

![Dragging the timeline from 600 BCE to 1960 while empires rise and fall on the globe](docs/images/demo.webp)

## What you can do

- **Move through time.** Drag the timeline, press play, or use the arrow keys, from 3400 BCE to 2024 CE.
- **Ask about a place.** Search for a city or click the globe. Islamabad, for example, has 26 entries over 4,324 years.
- **Follow a state.** See when it was largest, how its area changed, and a short description from Wikipedia.
- **Follow a story.** Four short guided tours, from the Indus Valley to the end of the colonial empires.
- **Share what you found.** Every view has its own link.

| Who ruled Islamabad | The Roman Empire at its largest |
| --- | --- |
| ![Islamabad pinned in the year 1700, with its list of rulers](docs/images/place.webp) | ![The Roman Empire outlined in the year 117](docs/images/state.webp) |

## Borders are estimates

The borders come from [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria), a peer-reviewed dataset by the Seshat Global History Databank. Early states often had zones of influence rather than lines, historians disagree, and peoples without a recorded state are missing. The site says so where it matters. [`docs/data.md`](docs/data.md) lists every change made to the source.

## How it works

A build step turns 13,246 historical records into twelve small files, one per era. The browser loads only the era on screen and the ones beside it, then filters by year on the graphics card. A small API answers "who ruled this point?" and search.

- [How it works, step by step](docs/how-it-works.md)
- [Architecture and folder rules](docs/architecture.md)
- [Why static files beat a map database here, with measurements](docs/adr/0001-static-chunks-over-a-map-database.md)
- [Design notes and references](docs/design.md)

Built with Next.js, React, TypeScript, MapLibre GL and Zod.

## Run it

You need Node 22.18 or newer. There are no accounts, keys or databases to set up.

```bash
git clone https://github.com/zohad1/time-atlas.git
cd time-atlas
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests, API tests and checks of the shipped data |
| `npm run build && npm run test:e2e` | Drives the real site on desktop and phone sizes. Needs Chrome |
| `npm run lint` / `npm run typecheck` | Code style and types |
| `npm run data:build` | Rebuilds the borders and relief from their sources |

## API

| Request | Answer |
| --- | --- |
| `GET /api/v1/rulers?lat=33.68&lng=73.05` | Every state that held a point, in order |
| `GET /api/v1/states?year=1600` | States on the map in a year |
| `GET /api/v1/states/mughal-empire` | One state, with its area over time |
| `GET /api/v1/search?q=lahore` | Cities and states by name |
| `GET /api/v1/openapi` | The OpenAPI description |

Negative years are BCE. There is no year 0.

## Licence

Code: [MIT](LICENSE). Borders: Cliopatria, Seshat Global History Databank, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), simplified. Relief, coastline and cities: Natural Earth, public domain. Descriptions: Wikipedia, CC BY-SA 4.0.
