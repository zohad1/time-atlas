# How it works

A walk through the project in the order the data travels, with the reason behind each choice.

## 1. Turning records into files

`pipeline/build.ts` downloads Cliopatria, checks its hash, and produces what the site ships.

- The dataset lists the British Empire as a whole and again by its parts. Only the outermost states are kept, otherwise the same land would be painted several times.
- Borders are simplified to 12% of their points. Each era is simplified as one piece, so neighbours still share an edge and no gaps appear between them.
- The result is cut into **twelve era files**. A single file would be about 22 MB. An era file is at most about 125 KB with Brotli compression.

**Why not a database with map support, such as PostGIS?** The data never changes while the site runs. Files on a CDN are faster, free to host and have nothing to break. The [decision record](adr/0001-static-chunks-over-a-map-database.md) has the measurements.

## 2. Moving through time

Every shape carries its first and last year. Changing the year only changes a filter: "show shapes where `first <= year <= last`". No new data is sent to the graphics card while you stay in one era.

Crossing into another era needs another file. The eras on both sides are fetched ahead of time. If you drag quickly past several, only the last one is drawn, because each load checks that its era is still wanted when it arrives.

**One clock.** The globe, timeline, numerals, background colour and link all read one `year` from one store (`src/features/atlas/store.ts`). They cannot disagree about which year it is.

**No year 0.** 1 BCE is followed by 1 CE. That rule lives in `src/shared/year.ts`, and the tests walk through every year.

## 3. The timeline

5,400 years do not fit evenly on a screen: most of the recorded change is recent. The scale (`src/shared/timeScale.ts`) gives recent centuries more room in six straight segments. It converts both ways, and a test checks that every year returns to itself.

## 4. Who ruled this point?

`GET /api/v1/rulers` tests one point against 9,978 territories.

1. **Compare boxes first.** Each landmass has a bounding box, and four number comparisons rule out most of them.
2. **Ray casting for the rest.** Draw a line from the point and count how often it crosses the border. An odd number means the point is inside.
3. **Join the results.** Consecutive records of one state become one reign. A state that lost a city and took it back is listed twice.

The first version had one box per state. An empire with islands on every ocean has a box around the whole world, so it was never ruled out. Giving **each landmass** its own box cut a typical answer from about 0.26 s to 0.08 s on a laptop.

## 5. Keeping it honest

- API input and output are described once with Zod (`src/shared/api.ts`). The routes, the browser code and the OpenAPI document all come from it.
- Some tests check the shipped data against known history, such as the Maurya Empire in 250 BCE and who held Rome, Karachi and Islamabad over time.
- Browser tests search, drag, play and follow a story on desktop and phone sizes. They also check accessibility and simulate a failing API.

## Known limits

- Clicking close to a frontier can name the neighbour, because borders are simplified to about 1 km and were estimates to begin with.
- After a fast drag into another era, the previous borders stay visible for up to about 0.3 s.
- The first request after the server starts takes longer (about 0.4 s), because it reads the border files into memory.
