# MapLibre to DeckGL migration plan

## Agreed scope

Replace the remaining MapLibre map rendering with DeckGL while preserving the
map data and interactions. The target is a 2D Web Mercator map using the dark
Mapbox basemap already shown by the DeckGL prototype.

- Preserve the current global grid coverage beneath country and FIR boundaries;
  do not clip grids to the selected country or FIR.
- Keep the existing grid decoder, WebGL2 renderer, CPU fallback, and cached
  image output. A native DeckGL grid shader is not part of this migration.
- Preserve country/FIR selection, overlapping-FIR resolution, country-change
  camera movement, cursor hover, zoom controls, and zoom-driven grid LOD.
- Start by fitting the selected country/FIRs. Later country changes fly to the
  new country/FIRs; selecting a FIR alone does not move the camera.
- Preserve annual total as the default grid, plus impact/density, monthly, and
  hourly views and their progress/status/legend controls.
- Migrate in stages. Remove the MapLibre renderer and CDN after DeckGL parity
  is verified.
- Defer narrow-screen-specific layout work. Keep the current full-area map,
  translucent metrics overlay, and pointer-event pass-through on desktop.
- Data and interaction parity are required; pixel-for-pixel styling parity is
  not.

## Implementation progress

- [x] Raster bridge: the existing WebGL2/Canvas output is displayed through a
      DeckGL `BitmapLayer`, and active grid requests use DeckGL's 2D zoom. Build and
      focused grid/map-helper tests pass; annual rendering and monthly preload have
      been exercised in the browser.
- [x] Vector presentation and interaction wiring: country fill duplication is
      removed; a border-only GeoJSON layer keeps all country boundaries visible
      above the raster, while country geometry remains available for picking and
      camera fitting. FIR/country clicks use DeckGL multi-picking and existing
      selection helpers, and initial/country-change camera transitions fit the
      selected FIRs or country geometry.
- [ ] Finish live interaction checks: a map click returned overlapping FIR and
      country candidates, but verify selected-FIR/country changes, cursor feedback,
      and camera behavior. Browser rendering and map pan/zoom are available.
- [ ] Finish temporal/LOD validation. The live backend showed the monthly
      timeline with 11/12 grids loaded before switching; hourly selection and
      playback also ran. Then remove the legacy MapLibre path.

## Current implementation

- The visible map prototype is
  [RegionalDashboardDeckMap.tsx](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx).
  It uses a 2D `MapView`, dark Mapbox raster tiles, country geometry, the
  selected-country outline, selected-country domestic/international FIRs, and
  the selected-FIR highlight. A border-only GeoJSON layer draws country borders
  above the grid; transparent country hit geometry supports selection. DeckGL multi-
  picking routes FIR candidates through the existing overlap-priority helper.
  Initial and country-change camera transitions fit controlled FIR geometry
  when available, otherwise the selected country; selecting a FIR does not
  change the camera.
- [RegionalDashboardView.tsx](../../components/RegionalDashboard/RegionalDashboardView.tsx)
  still owns the map data and selection state. Its MapLibre initialization
  returns early while the visible DeckGL map is mounted. The grid rendering,
  map picking, camera movement, LOD events, grid status banners, and temporal
  overlays are connected to DeckGL; live interaction validation and legacy
  renderer cleanup remain.
- Country and FIR boundary data is fetched and cached by the existing
  dashboard utilities from `/countries/<year>.json` and `/firs/<year>.json`.
  The map draws the most recently published boundary set.
- Grid assets are global. `computeCurrentGridPrefix` selects the annual total
  grid or a monthly/hourly frame; `/grid/{year}/availability` drives available
  modes. Binary grid responses contain float16
  `signed_log10_ref_scaled` values, with metadata in a response header or
  `/meta` endpoint. `geo_raster_utils.ts` decodes and renders them through
  `SharedGridGpuRenderer`, with `renderGridOnCpu` as a fallback. The result is
  a data URL with geographic image coordinates and metadata for the legend.
- The legacy MapLibre path in `RegionalDashboardView.tsx` adds country
  GeoJSON, selected-country geometry, domestic/international FIR outlines and
  fills, and a selected-FIR highlight. The grid raster is inserted above
  country fills/borders and below selected outlines/highlights at opacity
  `0.82`.
- Existing pure helpers in
  [dashboard_geo_utils.ts](../../utils/dashboard_geo/dashboard_geo_utils.ts)
  resolve selected FIRs (preferring a non-selected, smaller overlapping FIR),
  map grid modes to global prefixes, cache/de-duplicate grid requests, and
  normalize boundary/grid responses. The migration should retain and reuse
  these where they are renderer-independent.

## Target layer stack

Keep layer order explicit in the DeckGL layer array:

1. Dark Mapbox basemap tiles.
2. Global impact or density `BitmapLayer`.
3. Optional country border-only layer if the basemap borders are obscured by
   the grid; do not duplicate the base country fill.
4. Pickable country GeoJSON (non-visual unless needed for the border fallback)
   and selected-country outline.
5. Domestic and international FIR geometry.
6. Selected-FIR highlight fill/outline.

Confirm the country/grid ordering against the legacy paint order during the
raster spike. Keep the grid opacity and selected outline/highlight treatment
close to current values, but allow small visual differences.

## Migration steps

1. **Raster bridge and alignment spike**
   - Add a small adapter between the existing grid result and `BitmapLayer`:
     image URL, geographic bounds, opacity, and any layer update identity.
   - Render the annual impact grid first, using the existing GPU renderer and
     CPU fallback. Do not fork or reimplement the float16 shader.
   - Verify image coordinates, Mercator pre-warp, antimeridian/world edges,
     grid-to-boundary alignment, and image refresh when year/mode/LOD changes.
   - Keep grid cache and request cancellation semantics. Check WebGL context
     restoration for the offscreen renderer independently of the DeckGL
     context.

2. **Vector layer parity**
   - [x] Keep layer construction in stable memoized DeckGL layers using the
         existing country/FIR state.
   - [x] Keep country GeoJSON available for picking, initial fit, and the
         selected-country outline. Draw country borders as vector geometry above
         the raster because they are not reliably visible in the basemap.
   - [x] Render domestic/international FIR outlines/fills and the selected-FIR
         highlight.
   - [x] Keep layer ordering and data updates stable as filters or selected FIR
         change. Avoid duplicating the boundary fetch/cache implementation.

3. **Picking and selection behavior**
   - [x] Add multi-object DeckGL picking for FIRs and countries and route
         candidates through the existing selection helpers.
   - [x] Preserve the existing overlap resolution: prefer a non-selected FIR,
         then the smaller-area candidate; fall back to the selected candidate.
   - [x] A FIR click updates the selected FIR and metrics. A country click
         updates the country filter and resets/reconciles the selected FIR.
   - Preserve pointer cursor behavior for clickable features; do not add
     feature tooltips in this migration. Confirm the cursor on actual FIR and
     country geometries during the browser validation pass.

4. **Camera and navigation**
   - [x] Fit the initial selected country/FIR geometry and fly to the new
         country's controlled FIR geometry when available, otherwise its country
         geometry. Do not fly to a FIR merely because it was selected.
   - [x] Keep normal DeckGL drag-pan and scroll/pinch zoom; keep explicit zoom
         controls and overlay pointer-event pass-through.

5. **Raster modes, LOD, and controls**
   - Connect impact/density and annual/monthly/hourly selection to the existing
     global grid prefixes. Annual mode uses the total grid; monthly and hourly
     modes select their corresponding global frame.
   - Restore availability-based mode enablement, playback, progress/loading,
     no-data/error states, and matching colorbar legends.
   - Move LOD checks from MapLibre zoom/move listeners to DeckGL view-state
     changes. Start with the existing LOD thresholds (`<1.8`, `<2.8`, and
     otherwise LOD 2); tune against the 2D DeckGL zoom scale if the visual
     resolution is unsuitable. Preserve the current cache preference for
     finer data once loaded and avoid needless downgrade requests.
   - Keep the existing control and legend layout where it works with the
     full-area map; they should not block map input outside their own bounds.

6. **MapLibre cleanup**
   - Only after the parity checks pass, remove the CDN script and stylesheet
     from `index.html`, MapLibre map initialization and imperative source/layer
     updates, renderer-specific status, custom map typings, and unused
     MapLibre-only helpers.
   - Keep shared boundary loading, raster decode/render, grid cache,
     cancellation, selection resolution, and country/FIR metadata helpers.
   - Remove context-loss/pixel-pack workarounds only after confirming the
     offscreen grid renderer does not need them; do not assume they are
     MapLibre-specific based on their current call site alone.
   - Update the UI/root documentation and file overview comments to describe
     DeckGL as the active map renderer.

7. **Tests and browser validation**
   - Replace MapLibre-instance-specific tests with tests for layer inputs/order
     where practical, click/overlap resolution, camera target resolution,
     grid image/bounds adaptation, LOD changes, and cache/update behavior.
   - Validate a synthetic dataset first, then smoke-test a live backend.
   - Check all annual/monthly/hourly and impact/density modes; country/FIR
     selection; overlapping FIR picking; country-change camera movement;
     pan/zoom and LOD; initial data loading; no-data states; and context
     restoration.

## Completion criteria

- DeckGL is the only active map renderer and renders the basemap, country/FIR
  boundaries, selected geometries, and the global impact/density grid.
- Annual total, monthly, and hourly grids render with working playback,
  availability, legends, status, caching, and LOD behavior.
- Country/FIR map selection, overlap priority, country-change fly-to, hover
  cursor, drag-pan, and zoom controls work as specified above.
- The synthetic-data browser checks pass, followed by a live-backend smoke
  test; focused unit tests cover the adapted map logic.
- The MapLibre CDN and unused map lifecycle code are removed after parity.

## Deferred work and risks

- **Native DeckGL grid shader:** deferred. Reuse the current WebGL2/Canvas
  rendering pipeline unless the bitmap bridge causes a concrete performance or
  correctness problem.
- **Narrow-screen layout:** deferred; preserve desktop map and metrics behavior
  for this migration.
- **Raster image alignment:** verify the existing Mercator pre-warp and image
  bounds in DeckGL before committing to the bridge.
- **Picking overlapping FIRs:** DeckGL's default single-object pick may not
  match the existing smaller-area/non-selected rule; implement multi-picking or
  an equivalent reliable approach.
- **Zoom/LOD semantics:** the existing thresholds were tuned against
  MapLibre. They are a starting point, not guaranteed final DeckGL thresholds.
- **Context loss:** the grid renderer owns an offscreen WebGL context, so
  replacing the visible map context does not by itself prove its recovery
  workaround is unnecessary.
