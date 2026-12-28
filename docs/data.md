# Data

## Sources

| What | Source | Licence |
| --- | --- | --- |
| Borders, 3400 BCE to 2024 CE | [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) v0.2.2, Seshat Global History Databank ([paper](https://doi.org/10.1038/s41597-025-04516-9)) | CC BY 4.0 |
| Shaded relief, coastline, cities | [Natural Earth](https://www.naturalearthdata.com/) | Public domain |

Every download is pinned to a version and checked against a SHA-256 hash.

## What we change

1. **Keep only outermost states.** The dataset lists the British Empire as a whole, by its parts, and in relations such as alliances. Drawing all of them would paint the same land several times. 13,246 records become 9,980.
2. **Join records whose borders did not change.**
3. **Read "year 0" as 1 BCE or 1 CE.** The calendar has no year 0.
4. **Correct known mistakes**, listed with reasons in [`pipeline/corrections.ts`](../pipeline/corrections.ts). For example, the source labels Alexander the Great's empire as the Ptolemaic Kingdom from 331 to 324 BCE.
5. **Simplify borders** to 12% of their vertices and round to 0.01° (about 1 km). Each era is simplified as one piece so neighbours still touch.

## What it cannot tell you

- **Borders are estimates**, more so the further back you go. Many early states had zones of influence, not lines.
- **Empty land was not empty.** Peoples without a recorded state are missing.
- **One view is shown.** Historians disagree about names, dates and extent. The dataset picks one version.
- Present-day borders follow the dataset and are not a position on any dispute.

## Rebuild

```bash
npm run data:build              # everything, about 20 seconds after the first download
npm run data:build -- borders   # borders, states, cities, timeline
npm run data:build -- relief    # background tiles
```
