# Regional Contrail &amp; Energy Forcing Dashboard UI

TypeScript + React single-page application for regional aviation contrail impact
analysis.

## Build and module resolution

The frontend is built with Vite and TypeScript (`index.html` &rarr; `dist/`):

| Stage       | Entry / Output                      | Served by                                                                                                                                                  |
| ----------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development | `index.html`                        | `npm run dev` (Vite dev server on port `3000`)                                                                                                             |
| Production  | `dist/index.html` + `dist/assets/*` | `server/static_assets.py` (FastAPI), or a static file server that also proxies the API routes listed in `vite.config.ts` to the backend on the same origin |

### UI module resolution

The source imports React, React DOM, and Ant Design directly from npm packages.
Vite and TypeScript use React's automatic JSX runtime.

### Runtime library loading

d3, React and Ant Design are bundled from npm by Vite. The sources still read
`const d3Lib = d3 || window.d3`, but the imported `d3` module is always
defined, so the `window.d3` branch is never taken in this build.

### Styling

Shared Sass tokens and global CSS custom properties are defined in
[`styles.scss`](./styles.scss). Import the Sass module with `@use` in component
stylesheets when Sass variables are needed. Keep component-specific rules in
their component stylesheets and Ant Design-wide defaults in
`components/App/customTheme.ts`.

Country and FIR boundaries are not bundled. The dashboard always draws the
boundaries of the most recent published year: it fetches
`/countries/<year>.json` and `/firs/<year>.json` for that year once per page
load (the server serves the GeoJSON files the pipeline published with that
year's run of the active dataset) and reuses them for every year, so switching
years does not re-download them. Runs derived with different boundary files are
therefore drawn with the most recent year's boundaries.

The visible dashboard map is a DeckGL 2D map bundled with the UI. Mapbox style
tiles provide the basemap; the raster heatmap and GeoJSON overlays are rendered
as DeckGL layers.

## Development

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:3000` and proxies backend routes
to the FastAPI server on `http://localhost:9090` (configurable via the
`CONTRAILS_BACKEND_ORIGIN` environment variable). The proxy table in
`vite.config.ts` lists every route the frontend calls; add to it when you add an
endpoint, or the dev server will 404 while production works.

The DeckGL basemap requires `VITE_MAPBOX_TOKEN` and `VITE_MAPBOX_STYLE`. Copy
`.env.example` to `.env.local` for local development and provide a Mapbox
public token. Set both variables in the production and preview build
environments as well. Restrict the token's allowed URLs in Mapbox to the
dashboard's deployed hostnames and local development origins; do not commit
tokens in source files or environment files.

To develop against contrails-api, which serves the API under
`/internal/regional` (on port 8080 with `make serve`), also set
`CONTRAILS_BACKEND_PATH_PREFIX`:

```bash
CONTRAILS_BACKEND_ORIGIN=http://localhost:8080 \
CONTRAILS_BACKEND_PATH_PREFIX=/internal/regional \
npm run dev
```

## Production build

```bash
npm run build
```

Emits `dist/index.html` and hashed bundles under `dist/assets/`. When
`index.html` exists in `ui/dist/` (or in the directory named by
`CONTRAILS_UI_DIST_DIR`), the FastAPI server (`python -m server.server`) serves
the production build at `/` and `/assets/*`. The build is required for the
FastAPI server's `/` to render.

The API address is compiled into the build (`apiBaseUrl` in `vite.config.ts`):

| Build                                       | API                                                              |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `VITE_API_BASE_URL` set                     | That URL, e.g. `https://api.dev.contrails.org/internal/regional` |
| Cloudflare Workers Builds, branch `main`    | `https://api.contrails.org/internal/regional`                    |
| Cloudflare Workers Builds, any other branch | `https://api.dev.contrails.org/internal/regional`                |
| Anywhere else (local builds, `npm run dev`) | The page's own origin                                            |

## Cloudflare deployment

Workers Builds deploys `ui/` with `wrangler.jsonc`: build command
`npm run build`, deploy command `npx wrangler deploy` for `main`, and
`npx wrangler preview` for every other branch, each of which gets its own
Preview URL. The API must allow those origins in its CORS policy.

## Testing and type-checking

```bash
npm run typecheck
npm test
npm run test:run
npm run test:ui
npm run lint
npm run format:check
```

`npm run typecheck` runs `tsc --noEmit` across all application and `*.test.ts`
files with strict unused-local and unused-parameter checks enabled. The tests
run with Vitest in jsdom, with React Testing Library for component rendering.
**Node.js 24** is required, as specified by `.nvmrc` and `package.json`.
`npm test` starts Vitest in watch mode, `npm run test:run` runs the suite once,
and `npm run test:ui` opens the Vitest UI.

`npm run lint:fix` applies ESLint fixes, and `npm run format` formats files with
Prettier. `npm run check-all` runs type-checking, linting, formatting checks,
and tests.

## Module overview

| File                           | Responsibility                                                                                                                                                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app.tsx`                      | Browser entry point mounting `RegionalDashboard` onto `#root`.                                                                                                                                                                                     |
| `RegionalDashboardView.tsx`    | Top-level stateful dashboard component managing year/country/FIR selection and GWP horizon, hosting the metrics panel, and rendering a full-area DeckGL map behind a translucent metrics column.                                                   |
| `RegionalDashboardDeckMap.tsx` | DeckGL 2D map with Mapbox basemap tiles, GeoJSON country/FIR layers, raster grid layer, feature picking, and camera framing.                                                                                                                       |
| `MapControlsOverlay.tsx`       | Map overlay controls, playback timeline scrubber, boundary legend, status/loading banners, and vertical colorbar legend.                                                                                                                           |
| `RegionalFilterDrawer.tsx`     | Filter bar controls for selecting the active year, searchable country/region, and GWP horizon (`FilterState`).                                                                                                                                     |
| `ContrailMetricsPanel.tsx`     | Side panel displaying selected country or FIR climate impact metrics, airspace attribution breakdowns, outgoing flight emissions, and ranking badges, embedding `TemporalImpactHeatmap`, and managing `CountryRankingsPopup` and `YoYSeriesPopup`. |
| `MetricsPanelWidgets.tsx`      | Reusable hero cards, metric rows, FIR chip selector, `ModalShell`, SVG icons, and rank/YoY badges shared by `ContrailMetricsPanel` and both popups.                                                                                                |
| `CountryRankingsPopup.tsx`     | Modal leaderboard comparing countries and FIRs across absolute, density, per-capita, and national-GHG-ratio metrics.                                                                                                                               |
| `YoYSeriesPopup.tsx`           | Multi-year time-series chart modal rendering year-over-year trends and deltas fetched from `GET /series/{metric}`.                                                                                                                                 |
| `TemporalImpactHeatmap.tsx`    | Interactive 24-hour by 12-month heatmap component visualizing diurnal and seasonal daily CO2e impact (`tCO2e/day`), flight distance (`km/day`), and contrail avoidance opportunity index.                                                          |
| `temporal_heatmap_model.ts`    | Pure data model for normalizing `/temporal/{year}` payloads into 24×12 cells, computing percentile ranks and sigmoid impact/congestion scores, building highlight boundary edges, and generating hover/footnote copy.                              |
| `opportunity_scale.ts`         | Sigmoid (logistic) congestion and impact transforms, percentile ranking, RdYlGn/OrRd palettes and interpolation, hover badge status colours, and slider-track gradients behind the avoidance opportunity heatmap.                                  |
| `CountryMetadata.ts`           | Backend fetchers (`/years`, `/countries`, `/firs`, `/country`, `/rankings`, `/series`), bounded caches, payload validators and normalizers, boundary-feature resolvers, and hero/YoY metric aggregation for countries and FIRs.                    |
| `dashboard_geo_utils.ts`       | LRU grid cache and in-flight request helpers, gzip grid decoding (`DecompressionStream`), GeoJSON boundary loaders, antimeridian-safe centroids and bounds, FIR feature matching, initial-country resolution, and year-gate helpers.               |
| `geo_raster_utils.ts`          | IEEE 754 `float16` lookup table (`FLOAT16_TO_FLOAT32_LUT`), WebGL2 (`SharedGridGpuRenderer`) and 2D Canvas (`renderGridOnCpu`) raster renderers, Web Mercator latitude projection, and colorbar legend tick helpers.                               |
| `metric_formatters.ts`         | Client-side number, percentage, CO2e mass and radiative forcing density formatters (`Intl.NumberFormat`), unit labels, YoY change and rank-label helpers.                                                                                          |

## Data architecture

- **Backend is the single source of truth.** FIR and country reference data,
  boundaries and the list of available years are served by the backend in
  [`server/`](../server/README.md), not bundled into the frontend.
- **Years are always explicit.** The dashboard fetches `/years` before it
  renders anything else and shows a loading, error or "no data published" state
  until at least one year is known. The year dropdown then starts on the latest
  year, and every data request names its year; neither the frontend nor the
  server has a fallback year. Year-over-year comparisons use the previous
  calendar year only when `/years` lists it.
- **Large datasets stay server-side.** Full 24&times;12 temporal impact matrices
  are fetched on demand rather than shipped in the bundle.
- **Client-side localization.** Summary and ranking metrics, units, YoY
  deltas, and rank labels are formatted on the client with `Intl.NumberFormat`
  (`metric_formatters.ts`).
