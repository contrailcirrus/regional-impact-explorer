# DeckGL Migration Review Fixes Plan

Follow-up plan addressing findings from the DeckGL 2D map migration code review (commits `4486b46` through `fcfbb73`).

> **Scope note:** UI layout/overlap adjustments for `MapControlsOverlay` (boundary card vs. colorbar overlap, timeline card positioning) and explicit `+`/`-` zoom controls are intentionally deferred for a separate UI pass.

---

## 1. Fix Camera Bounds, Helper Extraction, and 2D Controller Constraints

**Goal:** Replace `d3.geoBounds` in [`RegionalDashboardDeckMap.tsx`](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx) with an antimeridian-safe vertex bounding-box helper that does not depend on spherical ring winding order, extract the hand-rolled camera math, and lock the 2D controller against accidental rotation/pitch.

**Progress:** Complete. Added vertex-based antimeridian-safe bounds and a `WebMercatorViewport.fitBounds` camera helper, shared `INITIAL_ZOOM`, deferred camera state updates, and disabled rotation. Added bounds, camera, layer-order, and click-resolution tests; focused tests, typecheck, and changed-file ESLint pass (only existing warnings in `RegionalDashboardView.tsx`).

1. **Add `computeAntimeridianSafeBounds` in [`dashboard_geo_utils.ts`](../../utils/dashboard_geo/dashboard_geo_utils.ts):**
   - Walk all finite `[lon, lat]` coordinates in the GeoJSON feature or collection (reusing the recursive coordinate collection pattern from `computeAntimeridianSafeCentroid`).
   - Compute `minLat` and `maxLat` directly.
   - For longitude, handle antimeridian-crossing shapes cleanly: compute both the raw `[minLon, maxLon]` span and the shifted `[0, 360)` span (`lon < 0 ? lon + 360 : lon`), then pick the smaller longitudinal span (returning `[[west, south], [east, north]]` with `west`/`east` normalized back to `[-180, 180]`, or returning `longitudeSpan` directly).
2. **Extract `computeCameraTarget` and share `INITIAL_ZOOM`:**
   - Extract the ~60-line camera effect in [`RegionalDashboardDeckMap.tsx`](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx) into a pure `computeCameraTarget(features, viewportSize, padding)` helper (using `WebMercatorViewport.fitBounds` where possible with `computeAntimeridianSafeBounds`) and replace magic numbers (`0.6`, `0.85`, `320`, `-0.5`, `7`, `1.3`, `1.6`, `1200`, `1e-5`) with named constants.
   - Share a single `INITIAL_ZOOM` (`1.3`) constant between `RegionalDashboardDeckMap.tsx` and `currentMapZoomRef` in [`RegionalDashboardView.tsx`](../../components/RegionalDashboard/RegionalDashboardView.tsx) so they cannot drift.
   - Address any ESLint `setState`-in-effect warning from the camera effect.
3. **Restrict controller to 2D:**
   - Replace `controller={true}` with `controller={{ dragRotate: false, touchRotate: false }}` in [`RegionalDashboardDeckMap.tsx`](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx) so right-drag and touch gestures cannot tilt or rotate the 2D map.
4. **Add unit tests:**
   - In [`dashboard_geo_utils.test.ts`](../../utils/dashboard_geo/dashboard_geo_utils.test.ts): verify counter-clockwise (RFC 7946) polygons return tight bounds instead of `[[-180, -90], [180, 90]]`, and antimeridian-crossing shapes (e.g., Fiji, Russia, KZAK) return the minimal longitudinal span across `180°` rather than `~360°`.
   - Add unit tests for `computeCameraTarget` / `RegionalDashboardDeckMap` (layer order, camera target, and click resolution).

---

## 2. Restore Unmount Cleanup for Grid Cache, Blob URLs, and In-Flight Requests

**Goal:** Ensure `isMountedRef`, `inFlightGridPromisesRef`, and `gridCacheRef` are always cleaned up on unmount, independent of the removed `mapContainerRef`.

**Progress:** Complete. Added an unconditional lifecycle effect that resets mounted state, aborts grid requests, clears the cache, and aborts the current grid update; cleanup no longer depends on the legacy map effect.

1. **Extract a dedicated lifecycle `useEffect` in [`RegionalDashboardView.tsx`](../../components/RegionalDashboard/RegionalDashboardView.tsx):**
   - On mount: `isMountedRef.current = true`.
   - On unmount:
     - `isMountedRef.current = false`
     - `abortAndClearInFlightGrids(inFlightGridPromisesRef.current)`
     - `clearGridCache(gridCacheRef.current)`
   - Keep this effect completely separate from any map-container ref checks so its cleanup function is always registered.

---

## 3. Clean Up Unreachable MapLibre Code and Unused Props

**Goal:** Remove dead MapLibre code without breaking grid loading or overlay readiness, and remove the leftover `showGridOverlays` prop.

**Progress:** Complete. Removed the legacy MapLibre initializer/source updates and CDN/style references, wired grid and overlay readiness to DeckGL `onLoad`, removed the unused overlay prop and MapLibre error banner, and refreshed the UI descriptions.

1. **Remove unused `showGridOverlays` prop:**
   - Remove `readonly showGridOverlays?: boolean;` from [`MapControlsOverlay.types.ts`](../../components/MapControlsOverlay/MapControlsOverlay.types.ts).
   - Remove `const showGridOverlays = props.showGridOverlays ?? true;` and its conditional guards in [`MapControlsOverlay.tsx`](../../components/MapControlsOverlay/MapControlsOverlay/MapControlsOverlay.tsx).
2. **Remove unreachable MapLibre lifecycle code in [`RegionalDashboardView.tsx`](../../components/RegionalDashboard/RegionalDashboardView.tsx):**
   - Remove `mapContainerRef`, `mapInstanceRef`, `webglRestoreCount`, `initMapLibre`, and the unreachable MapLibre `useEffect`s that update MapLibre sources (`world-countries-src`, `selectedCountryFeatures`, `selectedFirGeoJsons`, and MapLibre camera `flyTo`).
   - Remove unused MapLibre imports (`MapInstance`, `MapLibreGl`, `detachGridLayerForContextRestore`, `installPixelPackStreamReadWorkaround`).
   - Replace `mapLibreStatus` gating with DeckGL readiness so `updateGridLayer` and `MapControlsOverlay` (`isMapReady`) do not remain stuck in `'loading'`.
3. **Clean up remaining MapLibre assets, styles, banner copy, and docs:**
   - [`index.html`](../../../index.html): remove the synchronous unpkg MapLibre `<script>` and stylesheet tags.
   - [`RegionalDashboard.scss`](../../components/RegionalDashboard/RegionalDashboard.scss): remove the `.maplibregl-ctrl*` rules in the `&__map` block.
   - [`MapStatusBanners.tsx`](../../components/MapControlsOverlay/MapStatusBanners/MapStatusBanners.tsx): update `"Initializing MapLibre GL JS WebGL Tiles..."` to match the DeckGL map.
   - Docs: update root [`README.md`](../../../README.md) (still mentions "MapLibre globe/map") and [`ui/README.md`](../../README.md) (remove MapLibre CDN note, update `dashboard_geo_utils.ts` description, and add a row for `RegionalDashboardDeckMap.tsx`).

---

## 4. DeckGL Rendering Performance, Mapbox Config, and Dependency Hygiene

**Goal:** Avoid redundant layer/tile work during playback and panning, externalize Mapbox configuration with accurate tile sizing, and trim transitive dependencies.

**Progress:** Code complete. Static layers and the `MapView` are reused, grid rendering is memoized independently, Mapbox settings are environment-driven, and requests use 512px tiles without `@2x`. Direct DeckGL packages replaced the umbrella dependency and pruned unused packages. Browser validation confirmed the missing-config alert and no malformed tile requests; Mapbox URL restrictions still need to be applied in the account.

1. **Avoid rebuilding static layers and pan-triggered LOD checks in [`RegionalDashboardDeckMap.tsx`](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx):**
   - Hoist `const MAP_VIEW = new MapView({ repeat: true });` and inline accessors (e.g., `getFillColor`, `getCursor`) to module scope.
   - Memoize the selected-country GeoJSON (`{ type: 'FeatureCollection', features: selectedCountryFeatures }`) so polygons are not re-tessellated on every frame.
   - Split the `layers` `useMemo` into static layers (basemap, country picker, borders, FIRs, selection) and a grid-layer memo keyed on `grid` so monthly/hourly playback does not recreate `TileLayer` and vector layers.
   - In `onViewStateChange`, only call `onZoomChange` when `nextViewState.zoom` actually changes so panning does not trigger LOD checks every frame.
   - Add a brief comment on the `opacity: 0.001` country-picker layer explaining why it is required (pickable fill without visual rendering).
2. **Externalize Mapbox config and verify tile sizing:**
   - Move `MAPBOX_TOKEN` and `MAPBOX_STYLE` out of `RegionalDashboardDeckMap.tsx` into `VITE_*` environment configuration, document them, and URL-restrict the token in Mapbox.
   - Verify tile requests in the browser network panel and align `tileSize` with the endpoint (either `tileSize: 512` with `/512/` without `@2x`, or `/256/` with `tileSize: 256`) instead of pairing `tileSize: 256` with `/tiles/512/{z}/{x}/{y}@2x`.
3. **Trim DeckGL dependencies in [`package.json`](../../package.json):**
   - Declare `@deck.gl/core`, `@deck.gl/layers`, `@deck.gl/react`, and `@deck.gl/geo-layers` directly, drop the umbrella `deck.gl` package, import `TileLayer` from `@deck.gl/geo-layers`, and regenerate `package-lock.json` (removing unused transitive packages such as `@arcgis/core` and `@amcharts`).

---

## 5. Align Boundary-Key Legend with Map FIR Outlines

**Goal:** Ensure the legend in [`BoundaryKeyLegend.scss`](../../components/MapControlsOverlay/BoundaryKeyLegend/BoundaryKeyLegend.scss) accurately reflects how FIR boundaries are rendered in [`RegionalDashboardDeckMap.tsx`](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx).

**Progress:** Complete. Domestic and international FIR legend swatches now use solid lines to match the DeckGL FIR outlines.

1. **Resolve the dashed vs. solid FIR outline mismatch:**
   - Currently, [`BoundaryKeyLegend.scss`](../../components/MapControlsOverlay/BoundaryKeyLegend/BoundaryKeyLegend.scss) styles the "Domestic FIR" and "International FIR" swatches with `border-top: dashed`, whereas the FIR `GeoJsonLayer`s in [`RegionalDashboardDeckMap.tsx`](../../components/RegionalDashboard/RegionalDashboardDeckMap.tsx) render solid lines.
   - Either restyle the legend swatches to solid lines to match the new map, or restore dashed FIR outlines on the map using deck.gl's `PathStyleExtension` and `getDashArray`.

---

## Verification

1. Run `npm run check-all` in `ui/` (typecheck, ESLint, Prettier format check—fixing any formatting issues in `RegionalDashboardDeckMap.tsx`, `RegionalDashboardView.tsx`, `ui/README.md`, and `ui/docs/plans/deckgl-migration.md`—and the Vitest suite including the new `computeAntimeridianSafeBounds` and `RegionalDashboardDeckMap` tests).
2. Manually verify in the browser that selecting countries/FIRs (including antimeridian-crossing shapes and RFC 7946 polygons) zooms and frames accurately, `TileLayer` requests match the expected tile size in the Network tab, grid rasters load and update across zoom and playback modes, and unmounting revokes `blob:` URLs cleanly.
