# DeckGL migration review follow-ups

Findings from the code review of the DeckGL migration commits `4486b46`
("WIP Deck POC") through `fcfbb73` ("Show all country borders above grid"),
reviewed against `0a80e0e`. This records the items to address after the
migration described in [deckgl-migration.md](./deckgl-migration.md); it covers
data-story findings 2 and 4 and every code-quality finding.

The review verified that grid registration, Mercator handling, color scales,
no-data handling, antimeridian handling, picking, and the data/state flow are
preserved. The remaining items below are presentation, cleanup, and
maintainability work.

## Data-story findings

### 1. Boundary-key legend no longer matches the map (medium)

- The legend swatches for "Domestic FIR" and "International FIR" use
  `border-top: dashed`
  ([BoundaryKeyLegend.scss](../../components/MapControlsOverlay/BoundaryKeyLegend/BoundaryKeyLegend.scss)).
  The previous map drew dashed, offset FIR outlines; the FIR layers in
  [RegionalDashboardDeckMap.tsx](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx)
  draw solid lines, so the key describes something the map does not show.
- The boundary card was moved to `right: var(--map-inset)` with
  `bottom: calc(inset + 30px)`
  ([RegionalDashboard.scss](../../components/RegionalDashboard/RegionalDashboard.scss)),
  so it overlaps the colorbar. At a 1600px viewport the card spans x 1310-1592
  and the colorbar x 1457-1592, which hides about 135px of the card and
  truncates labels such as "Country border (Uni..." and "Selected FIR
  highlig...".

Planned fix:

- [ ] Make the legend and map agree. Either restyle the swatches to solid lines,
      or restore dashes on the FIR layers with deck.gl's `PathStyleExtension` and
      `getDashArray`.
- [ ] Stack the boundary card and colorbar in a single flex column instead of
      positioning them independently, and re-check at narrower desktop widths.

### 2. Zoom controls dropped; rotate/pitch still enabled (low/medium)

- The old map had MapLibre's `NavigationControl` (+/-). The DeckGL map has no
  zoom control, yet the "keep explicit zoom controls" item in
  [deckgl-migration.md](./deckgl-migration.md) is marked done.
- `controller={true}` leaves right-drag rotate and touch rotate/pitch enabled on
  a map that is meant to be 2D. The camera effect forces bearing and pitch to 0,
  but user input can still change them.

Planned fix:

- [ ] Add a zoom control (for example deck.gl's `ZoomWidget`), or uncheck the
      plan item if the control is intentionally dropped.
- [ ] Restrict the controller: `controller={{ dragRotate: false, touchRotate: false }}`.

## Code-quality findings

### 3. Leaked cleanup on unmount (medium)

In [RegionalDashboardView.tsx](../../components/RegionalDashboard/RegionalDashboardView.tsx),
the legacy MapLibre init effect returns early when `mapContainerRef.current` is
unset, before registering its cleanup. `mapContainerRef` is never attached now,
so this always happens. As a result, `isMountedRef.current = false`,
`abortAndClearInFlightGrids`, `clearGridCache`, and aborting the current update
never run on unmount. In-flight grid fetches can still populate the cache, and
blob URLs leak (relevant for HMR and tests).

- [ ] Delete the legacy effect and move the abort, clear, and
      `isMountedRef.current = false` handling into a small dedicated cleanup effect.

### 4. MapLibre dead code still present (medium)

Remove after the DeckGL path is confirmed, as already intended by the migration
plan:

- [ ] `RegionalDashboardView.tsx`: the MapLibre init effect, the
      `mapInstanceRef.current.getSource(...)` effects (world countries, selected
      country, selected FIR, and related), `mapInstanceRef`, `mapContainerRef`,
      `webglRestoreCount`, and the unused `MapInstance`, `MapLibreGl`,
      `detachGridLayerForContextRestore`, and `installPixelPackStreamReadWorkaround`
      imports.
- [ ] `index.html`: the synchronous unpkg MapLibre `<script>` and stylesheet.
- [ ] [RegionalDashboard.scss](../../components/RegionalDashboard/RegionalDashboard.scss):
      the `.maplibregl-ctrl*` rules in the `&__map` block.
- [ ] [MapStatusBanners.tsx](../../components/MapControlsOverlay/MapStatusBanners/MapStatusBanners.tsx):
      the "Initializing MapLibre GL JS WebGL Tiles..." text. It flashes briefly
      because the initial status is `'loading'`; rename it to match the DeckGL map.
- [ ] Docs: root [README.md](../../../README.md) still describes a "MapLibre
      globe/map", [ui/README.md](../../README.md) still documents the MapLibre CDN
      tags and lists `dashboard_geo_utils.ts` as MapLibre helpers, and it has no
      row for `RegionalDashboardDeckMap.tsx`.

### 5. Dependency hygiene (medium)

[package.json](../../package.json) declares only the umbrella `deck.gl` package,
but `RegionalDashboardDeckMap.tsx` imports `@deck.gl/core`, `@deck.gl/layers`,
and `@deck.gl/react` directly (undeclared transitive dependencies), and imports
`TileLayer` from `deck.gl`. The lockfile grew from 418 to 762 packages, and
`node_modules` now includes `@arcgis/core` (about 124 MB) and `@amcharts`
through the umbrella package's dependencies.

- [ ] Declare `@deck.gl/core`, `@deck.gl/layers`, `@deck.gl/react`, and
      `@deck.gl/geo-layers`, drop the umbrella `deck.gl`, import `TileLayer` from
      `@deck.gl/geo-layers`, and confirm the lockfile shrinks.

### 6. Hard-coded Mapbox token, style, and tile sizing (medium)

- A Mapbox `pk.` token and style id are hard-coded in
  `RegionalDashboardDeckMap.tsx`. The basemap is a new third-party runtime
  dependency (`api.mapbox.com`) that the old flat-background map did not have,
  and the docs do not mention it.
- Lower confidence: `tileSize: 256` is paired with a
  `/tiles/512/{z}/{x}/{y}@2x` URL. That likely requests about 4x the tiles
  needed and shows 1024px tiles at 256 CSS px.

- [ ] Move the token and style to `VITE_*` configuration, document it, and
      URL-restrict the token in Mapbox.
- [ ] Verify the tile math in the browser network panel, then use
      `tileSize: 512` with the `/512/` endpoint without `@2x`, or the `/256/`
      endpoint with `tileSize: 256`.

### 7. Camera effect is large and hand-rolled (medium)

The camera effect in `RegionalDashboardDeckMap.tsx` is about 60 lines of
Mercator math with unexplained constants (`0.6`, `0.85`, `320`, `-0.5`, `7`,
`1.3`, `1.6`, `1200`, `1e-5`) and a direct `window` read. The `1.3` initial zoom
is duplicated in `RegionalDashboardView.tsx` (`currentMapZoomRef = useRef(1.3)`),
so the two can drift. ESLint also warns about `setState` inside the effect.

- [ ] Extract a pure `computeCameraTarget(features, viewportSize, padding)` into
      a map helper module, backed by `WebMercatorViewport.fitBounds` where possible,
      with named constants and unit tests.
- [ ] Share one `INITIAL_ZOOM` constant between the view and the map component.

### 8. Layers rebuilt on every grid frame (low/medium)

A single `useMemo` in `RegionalDashboardDeckMap.tsx` depends on `grid`, so during
monthly/hourly playback every layer is recreated, including the `TileLayer`.
The selected-country layer also receives a fresh `{ type, features }` object each
time, which forces its polygons to be re-tessellated every frame.

- [ ] Split the layers into a static-layer memo (basemap, borders, FIRs,
      selection) and a grid-layer memo keyed on `grid`.
- [ ] Hoist `new MapView({ repeat: true })` and inline accessors to module scope,
      and memoize the selected-country GeoJSON.

### 9. Smaller items (low)

- [ ] `showGridOverlays` in
      [MapControlsOverlay](../../components/MapControlsOverlay/MapControlsOverlay/MapControlsOverlay.tsx)
      and its types is never passed by any caller; remove it or wire it up.
- [ ] Comment the `opacity: 0.001` invisible country-picker layer in
      `RegionalDashboardDeckMap.tsx`, explaining why it exists (a pickable fill that
      must not render), or use an approach that does not need the hack.
- [ ] `onViewStateChange` calls `onZoomChange` on every pan frame, so the LOD
      check runs per frame; only call it when the zoom value changes.
- [ ] Add unit tests for `RegionalDashboardDeckMap`: layer order, camera target,
      and click resolution (plan step 7).
- [ ] Run `npm run check-all` and fix the Prettier failures introduced by the
      migration: `RegionalDashboardDeckMap.tsx`, `RegionalDashboardView.tsx`,
      `ui/README.md`, and `docs/plans/deckgl-migration.md`.
