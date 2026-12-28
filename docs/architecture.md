# Architecture

```
            build time                              run time
┌───────────────────────────────┐   ┌──────────────────────────────────────┐
│ pipeline/                     │   │ Browser                              │
│  Cliopatria (borders)         │   │  features/globe     MapLibre globe   │
│  Natural Earth (relief,cities)│──▶│  features/timeline  canvas timeline  │
│        │                      │   │  features/…         panels, search   │
│        ▼                      │   └───────┬──────────────────┬───────────┘
│  public/data   era chunks     │           │ static files     │ JSON
│  public/relief map tiles      │           ▼                  ▼
│  data/         server index   │       public/*         app/api/v1 → server/
└───────────────────────────────┘
```

## Folders

| Folder          | Holds                                                    | May import from                                  |
| --------------- | -------------------------------------------------------- | ------------------------------------------------ |
| `pipeline/`     | Turns raw datasets into the files the site ships         | `src/shared`                                     |
| `src/shared/`   | Types, year arithmetic, API contracts. No React, no Node | nothing                                          |
| `src/server/`   | Data access and queries behind the API                   | `src/shared`                                     |
| `src/app/`      | Routes: the page and the HTTP API. Thin                  | everything in `src`                              |
| `src/features/` | One folder per part of the interface                     | `src/shared`, own folder, `features/atlas` state |
| `tests/`        | `unit` (Vitest) and `e2e` (Playwright)                   |                                                  |

## Rules

1. **The year is the only clock.** Everything on screen derives from one `year` value in the store.
2. **Routes do not contain logic.** They validate input, call `src/server`, and format the reply.
3. **There is no year 0.** 1 BCE is followed by 1 CE. All conversions live in `src/shared/year.ts`.
4. **Borders are estimates.** The interface says so wherever a claim about territory is made.

Decisions with alternatives are recorded in [`adr/`](adr).
