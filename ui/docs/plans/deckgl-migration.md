# MapLibre to deck.gl migration plan

## Goal and scope

Replace MapLibre GL JS with deck.gl (globe view) for the dashboard map, to match
the org's other map apps. The globe projection is kept, following
[map-explorer](../../../../map-explorer), which has run a deck.gl globe in
production for years.

Out of scope:

- Changing what the map shows (same boundaries, same grid overlay, same
  interactions) or the dashboard UI around it.
- A flat-map toggle (map-explorer has one; this dashboard does not).
- Rewriting the grid shader as a native deck layer (possible later; see step 1).

This is a high-level plan from a quick read of the code. Step 1 is a spike meant
to confirm or overturn the risks below before the rest is scheduled.

## Current state (verified)

- MapLibre GL JS 5.2.0 is loaded as a CDN global (`window.maplibregl`) from
  [index.html](../../index.html). It is not an npm dependency.
- [RegionalDashboardView.tsx](../../components/RegionalDashboard/RegionalDashboardView.tsx)
  drives the map imperatively:
  - Inline style with only a `#f8fafc` background layer and a `globe`
    projection; no basemap tiles. Initial view is center `[15, 35]`, zoom 1.4.
  - GeoJSON sources and layers: world countries, selected country, domestic and
    international FIRs, FIR highlight. Updated with `getSource(...).setData`.
  - One raster `image` source (the contrail grid). The grid is rendered by an
    offscreen WebGL2 shader in
    [geo_raster_utils.ts](../../utils/geo_raster/geo_raster_utils.ts), exported
    as a data URL, and swapped via `updateImage` when the level of detail (LOD)
    changes. It is pre-warped to Mercator (`latDegToMercatorV`).
  - Clicks use `queryRenderedFeatures` over `CLICKABLE_FIR_LAYER_IDS` and
    `world-countries-fill`, then `selectClickedFirFeature` and
    `findNewCountrySelection`.
  - Hover cursor via `mouseenter`/`mouseleave`, `flyTo` on country change,
    `zoom`/`zoomend`/`moveend` listeners that upgrade the grid LOD
    (`getLodForZoom`), a `NavigationControl`, and WebGL context-lost/restored
    handling plus `installPixelPackStreamReadWorkaround`.
- [dashboard_geo_utils.ts](../../utils/dashboard_geo/dashboard_geo_utils.ts)
  holds hand-written MapLibre typings (`MapInstance`, `MapLayerMouseEvent`),
  layer/source helpers, and the LRU grid cache. Its test file mocks the map.
- Only these two files reference MapLibre.

## Reference: how map-explorer does it (verified)

In [Map.tsx](../../../../map-explorer/src/components/Map/Map.tsx) and nearby:

- `_GlobeView` from `@deck.gl/core` (experimental export), `controller`,
  `pickingRadius={4}` and `parameters={{ cullMode: 'back' }}` to hide surfaces
  facing away from the camera.
- Controlled `viewState` updated from `onViewStateChange`;
  `FlyToInterpolator` for transitions
  ([mapSlice.ts](../../../../map-explorer/src/state/redux/map/mapSlice.ts)).
- Latitude-based min/max zoom clamping (`getEffectiveMinZoom`,
  `getEffectiveMaxZoom` in its
  [utilities.tsx](../../../../map-explorer/src/components/Map/utilities/utilities.tsx))
  that reproduces MapLibre's "globe grows near the poles" behavior.
- `BitmapLayer` with `_imageCoordinateSystem: 'cartesian'` for Mercator tiles;
  `GeoJsonLayer` for vectors; layer order is array order.
- A `PolygonLayer` over the poles to hide holes left by its Mercator basemap.
- deck.gl 9.3.x; impact-explorer uses 9.4.

## Mapping

| Now (MapLibre) | deck.gl |
|---|---|
| CDN script, `mapLibreStatus`, `MapInstance` typings | npm `deck.gl` (or `@deck.gl/{core,layers,react}`) and `<DeckGL>` |
| `addSource`/`addLayer`/`setData` | `GeoJsonLayer`s built from React state; `beforeId` logic is replaced by array order |
| Raster `image` source and `updateImage` | `BitmapLayer` with `image`, `bounds`, `_imageCoordinateSystem: 'cartesian'` |
| Background style layer | World-covering fill layer (see risks) |
| `queryRenderedFeatures` | `onClick` picking; `pickMultipleObjects` for overlapping FIRs |
| `mouseenter`/`mouseleave` cursor | `onHover` and `getCursor` |
| `flyTo` | `viewState` update with `FlyToInterpolator` |
| `zoom`/`moveend` LOD check | `onViewStateChange` |
| `NavigationControl` | zoom buttons (or deck's zoom widget) |
| Context-loss and pixel-pack hacks | likely removable; verify |

## Steps

1. **Spike:** add `deck.gl` and render, behind the existing dashboard state, a
   `<DeckGL>` with `_GlobeView` + `cullMode: 'back'`, a background fill, the
   world countries `GeoJsonLayer`, and the grid as a `BitmapLayer`. Check
   against the MapLibre map side by side:
   - raster alignment with country borders (the Mercator pre-warp should carry
     over; confirm),
   - how a single world-sized bitmap looks on the globe (angular edges?),
   - poles and the sphere background,
   - whether `_GlobeView` and `_imageCoordinateSystem` still exist in 9.4.
   Decide here whether to keep the offscreen shader feeding a `BitmapLayer` (the
   default) or go further.
2. **Vector layers:** port selected country, domestic/international FIRs and the
   FIR highlight as `GeoJsonLayer`s, with styling matching the current paint
   properties. Put layer construction in pure functions (state in, layers out).
3. **Interaction:** port click handling. Adapt `selectClickedFirFeature` and
   `findNewCountrySelection` from MapLibre feature objects to deck picking info
   (`pickMultipleObjects` where FIRs overlap). Port hover cursor.
4. **Camera:** controlled `viewState` with initial center `[15, 35]`, zoom
   re-tuned for deck's globe; `flyTo` replacement; decide whether to copy
   map-explorer's latitude zoom clamp. Add zoom controls.
5. **LOD:** move the LOD upgrade to `onViewStateChange` and re-tune the
   `getLodForZoom` thresholds against deck's zoom scale.
6. **Cleanup:** remove the CDN script and stylesheet from `index.html`, the
   MapLibre typings and layer/source helpers, `mapLibreStatus`, and (if
   confirmed unnecessary) the WebGL context and pixel-pack workarounds. Keep or
   adapt context-restore handling for the offscreen grid renderer, which is a
   separate context.
7. **Tests and docs:** replace the map-mocking tests in
   `dashboard_geo_utils.test.ts` with tests of the pure layer builders and the
   adapted click-resolution helpers; update the MapLibre mentions in the UI
   [README.md](../../README.md) (it documents the deliberate CDN, non-npm
   loading, which this reverses) and the root
   [README.md](../../../README.md), and the `@fileoverview` comments.

## Completion criteria

- The dashboard no longer references `maplibregl` or the unpkg script.
- Parity with today's behavior: globe view, boundaries, selected country/FIR
  highlighting, country and FIR click selection, fly-to on country change, grid
  overlay aligned with borders and upgrading LOD on zoom, zoom controls.
- `npm run typecheck`, lint and `npm run test:run` pass; the map checked in a
  browser against the synthetic dev dataset (see
  [synthetic-dev-dataset.md](./synthetic-dev-dataset.md)) or a live backend.

## Main risks

- **No basemap, so no sphere:** an empty deck globe has no surface color; the
  current `#f8fafc` background needs a replacement layer, and the grid stops at
  +/-85.05 degrees latitude, so the poles need covering too. map-explorer's pole
  layer is a template but not a direct fit.
- **Single large image on a globe:** map-explorer only draws small tiles; one
  world-sized `BitmapLayer` may look angular. Fallbacks: tile the raster or use
  a finer mesh.
- **Experimental APIs:** `_GlobeView` and `_imageCoordinateSystem` are
  underscore-prefixed; they may change between deck.gl versions. The org is on
  both 9.3 and 9.4.
- **Zoom semantics:** LOD thresholds and the initial zoom were tuned for
  MapLibre's globe zoom, which differs from deck's (notably near the poles).
- **Overlapping FIR picking:** current logic depends on getting several
  features per click; deck's default pick returns one.
- **Unverified removals:** the WebGL context-loss and pixel-pack workarounds
  were written for MapLibre's globe; remove them only after confirming deck
  does not hit the same issue.

## Rough size

Roughly a week once the spike confirms the raster and sphere rendering. The
spike itself is a day or two and is where most of the uncertainty is.
