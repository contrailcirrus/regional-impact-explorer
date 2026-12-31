import {
  type Deck,
  FlyToInterpolator,
  MapView,
  type MapViewState,
  type PickingInfo,
} from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer, GeoJsonLayer, type BitmapBoundingBox } from '@deck.gl/layers';
import { DeckGL } from '@deck.gl/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Feature, GeoJSON, GeoJsonProperties, Geometry } from 'geojson';
import type {
  CachedGridItem,
  FirFeature,
  FirFeatureCollection,
  WorldCountriesGeoJson,
  WorldCountryFeature,
} from '../../utils/dashboard_geo/dashboard_geo_utils';
import {
  computeBoundsCameraTarget,
  computeCameraTarget,
  INITIAL_ZOOM,
  type CameraFitOptions,
  type CameraTarget,
  type CameraViewportSize,
} from '../../utils/dashboard_geo/dashboard_camera_utils';
import {
  DEFAULT_VIEW_BOUNDS,
  DEFAULT_VIEW_PADDING_RATIO,
  INITIAL_FRAMING_MAX_LATITUDE,
  INITIAL_FRAMING_MIN_SPAN_DEGREES,
} from '../../utils/dashboard_geo/dashboard_defaults';
import { useFilters } from '../../hooks/useFilters';
import { ViewModeContext } from '../../context/ViewModeContext';
import { FirMapTooltip } from './FirMapTooltip';
import { MAPBOX_TILES_URL } from './RegionalDashboardMapConfig';
import './RegionalDashboardDeckMap.scss';

interface RegionalDashboardDeckMapProps {
  cameraLeftInset: number;
  worldCountries: WorldCountriesGeoJson | null;
  selectedCountryFeatures: readonly WorldCountryFeature[];
  domesticFirs: FirFeatureCollection;
  internationalFirs: FirFeatureCollection;
  globalFirs: FirFeatureCollection;
  selectedFir: FirFeatureCollection;
  /**
   * True until the user picks a country or FIR. The camera then frames the
   * initial country's FIRs (or stays on Europe when there is no country)
   * rather than flying to the automatically selected FIR.
   */
  holdInitialFraming: boolean;
  grid: CachedGridItem | null;
  onMapReady: () => void;
  onZoomChange: (zoom: number) => void;
  onFeatureClick: (
    firCandidates: readonly FirFeature[],
    countryCandidates: readonly WorldCountryFeature[]
  ) => FirFeature | null;
}

const EMPTY_COUNTRIES: WorldCountriesGeoJson = {
  type: 'FeatureCollection',
  features: [],
};

const COUNTRY_PICKER_LAYER_ID = 'regional-country-picker';

const CAMERA_VIEWPORT_HEIGHT_RATIO = 0.85;
const MIN_CAMERA_VIEWPORT_DIMENSION = 320;
const FALLBACK_CAMERA_VIEWPORT_WIDTH = 1200;
const FALLBACK_CAMERA_VIEWPORT_HEIGHT = 800;
const CAMERA_PADDING_RATIO = 0.15;
const CAMERA_TRANSITION_SPEED = 1.6;
const CAMERA_TRANSITION_DURATION_MS = 1200;
const MAPBOX_TILE_SIZE = 512;
// Clicks use synchronous multi-depth picking, which deck.gl only supports on
// WebGL2; without this it prefers WebGPU.
const DEVICE_PROPS = { type: 'webgl' } as const;
const MAP_VIEW = new MapView({ repeat: true });

const getCursor = ({ isDragging, isHovering }: { isDragging: boolean; isHovering: boolean }) =>
  isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab';

const getSelectedFirFillColor = (
  feature: Feature<Geometry | null, GeoJsonProperties>
): [number, number, number, number] => {
  return feature.properties?.firType === 'international' ? [171, 71, 188, 80] : [128, 222, 234, 80];
};

/** Fallback when the default Europe frame cannot be fitted to the viewport. */
const FALLBACK_VIEW_STATE: MapViewState = {
  longitude: 10,
  latitude: 50,
  zoom: INITIAL_ZOOM,
  bearing: 0,
  pitch: 0,
};

/**
 * The size of the map the camera frames: the map element's own size once it
 * is laid out, otherwise an estimate from the window (the map sits below the
 * header, so most but not all of the window's height).
 */
function getCameraViewportSize(mapElement?: HTMLElement | null): CameraViewportSize {
  if (mapElement && mapElement.clientWidth > 0 && mapElement.clientHeight > 0) {
    return { width: mapElement.clientWidth, height: mapElement.clientHeight };
  }
  return {
    width: Math.max(
      MIN_CAMERA_VIEWPORT_DIMENSION,
      typeof window === 'undefined' ? FALLBACK_CAMERA_VIEWPORT_WIDTH : window.innerWidth
    ),
    height: Math.max(
      MIN_CAMERA_VIEWPORT_DIMENSION,
      (typeof window === 'undefined' ? FALLBACK_CAMERA_VIEWPORT_HEIGHT : window.innerHeight) *
        CAMERA_VIEWPORT_HEIGHT_RATIO
    ),
  };
}

/** The view shown on load: `DEFAULT_VIEW_BOUNDS` (Europe) fitted to the window. */
function getDefaultViewState(
  cameraLeftInset: number,
  mapElement?: HTMLElement | null
): MapViewState {
  const viewportSize = getCameraViewportSize(mapElement);
  const target = computeBoundsCameraTarget(
    DEFAULT_VIEW_BOUNDS,
    viewportSize,
    Math.min(viewportSize.width, viewportSize.height) * DEFAULT_VIEW_PADDING_RATIO,
    cameraLeftInset
  );
  return target ? { ...target, bearing: 0, pitch: 0 } : FALLBACK_VIEW_STATE;
}

const toDeckGeoJson = (data: WorldCountriesGeoJson | FirFeatureCollection): GeoJSON =>
  data as unknown as GeoJSON;

export const RegionalDashboardDeckMap = ({
  cameraLeftInset,
  worldCountries,
  selectedCountryFeatures,
  domesticFirs,
  internationalFirs,
  globalFirs,
  selectedFir,
  holdInitialFraming,
  grid,
  onMapReady,
  onZoomChange,
  onFeatureClick,
}: RegionalDashboardDeckMapProps) => {
  const {
    filters: { country, year },
  } = useFilters();
  const deckRef = useRef<Deck<MapView | null>>(null);
  const mapElementRef = useRef<HTMLDivElement>(null);
  const viewMode = useContext(ViewModeContext)?.viewMode ?? 'fir';
  const [viewState, setViewState] = useState<MapViewState>(() =>
    getDefaultViewState(cameraLeftInset)
  );
  const lastCameraTargetKeyRef = useRef('');
  const lastReportedZoomRef = useRef(INITIAL_ZOOM);
  // Set once the user pans or zooms the map; the initial framing then stops
  // moving the camera.
  const userMovedMapRef = useRef(false);

  const reportZoom = useCallback(
    (zoom: number) => {
      if (zoom === lastReportedZoomRef.current) return;
      lastReportedZoomRef.current = zoom;
      onZoomChange(zoom);
    },
    [onZoomChange]
  );

  // Refit the default Europe frame as the metrics column's inset settles, and
  // report its zoom so the grid loads at the matching resolution. Only until
  // the camera has framed something else or the user moved the map.
  useEffect(() => {
    if (!holdInitialFraming || userMovedMapRef.current || lastCameraTargetKeyRef.current) return;
    const defaultViewState = getDefaultViewState(cameraLeftInset, mapElementRef.current);
    setViewState(defaultViewState);
    reportZoom(defaultViewState.zoom);
  }, [cameraLeftInset, holdInitialFraming, reportZoom]);
  const selectedCountryGeoJson = useMemo<WorldCountriesGeoJson>(
    () => ({ type: 'FeatureCollection', features: selectedCountryFeatures }),
    [selectedCountryFeatures]
  );

  const getCameraTarget = useCallback(
    (features: readonly unknown[], fitOptions?: CameraFitOptions) => {
      const viewportSize = getCameraViewportSize(mapElementRef.current);
      return computeCameraTarget(
        features,
        viewportSize,
        Math.min(viewportSize.width, viewportSize.height) * CAMERA_PADDING_RATIO,
        cameraLeftInset,
        fitOptions
      );
    },
    [cameraLeftInset]
  );

  const transitionToCameraTarget = useCallback((cameraTarget: CameraTarget) => {
    setViewState({
      ...cameraTarget,
      bearing: 0,
      pitch: 0,
      transitionInterpolator: new FlyToInterpolator({ speed: CAMERA_TRANSITION_SPEED }),
      transitionDuration: CAMERA_TRANSITION_DURATION_MS,
    });
  }, []);

  useEffect(() => {
    const allFirFeatures = [...domesticFirs.features, ...internationalFirs.features];
    const preferredFirFeatures =
      domesticFirs.features.length > 0 ? domesticFirs.features : allFirFeatures;

    let targetFeatures: readonly unknown[];
    let targetKey: string;
    let fitOptions: CameraFitOptions | undefined;
    if (holdInitialFraming) {
      // Initial framing: all of the initial country's domestic FIRs (oceanic
      // ones would zoom the US, UK or Portugal out over open ocean), capped in
      // latitude and never smaller than France's FIRs, so small countries are
      // not zoomed in close. With no country the default Europe frame stays.
      if (userMovedMapRef.current) return;
      targetFeatures =
        preferredFirFeatures.length > 0 ? preferredFirFeatures : selectedCountryFeatures;
      // The feature count and inset refit the frame as FIRs load and the
      // metrics column settles.
      targetKey = `INITIAL:${country}:${targetFeatures.length}:${cameraLeftInset}`;
      fitOptions = {
        maxAbsLatitude: INITIAL_FRAMING_MAX_LATITUDE,
        minSpanDegrees: INITIAL_FRAMING_MIN_SPAN_DEGREES,
      };
    } else {
      const hasSelectedFir = selectedFir.features.length > 0;
      targetFeatures = hasSelectedFir
        ? selectedFir.features
        : preferredFirFeatures.length > 0
          ? preferredFirFeatures
          : selectedCountryFeatures;
      const selectedFirKey = selectedFir.features
        .map((feature) => String(feature.properties?.fir_id ?? feature.id ?? ''))
        .join(',');
      const boundsKind = hasSelectedFir
        ? `FIR:${selectedFirKey}`
        : preferredFirFeatures.length > 0
          ? 'FIR'
          : 'COUNTRY';
      targetKey = `${country}:${boundsKind}`;
    }
    if (targetFeatures.length === 0) return;
    if (lastCameraTargetKeyRef.current === targetKey) return;

    const cameraTarget = getCameraTarget(targetFeatures, fitOptions);
    if (!cameraTarget) return;

    const frame = window.requestAnimationFrame(() => {
      lastCameraTargetKeyRef.current = targetKey;
      transitionToCameraTarget(cameraTarget);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [
    cameraLeftInset,
    country,
    domesticFirs,
    getCameraTarget,
    holdInitialFraming,
    internationalFirs,
    selectedCountryFeatures,
    selectedFir,
    transitionToCameraTarget,
  ]);

  const handleClick = useCallback(
    (info: PickingInfo) => {
      const picks =
        deckRef.current?.pickMultipleObjects({
          x: info.x,
          y: info.y,
          radius: 3,
          depth: 20,
        }) ?? [];
      const firCandidates: FirFeature[] = [];
      const countryCandidates: WorldCountryFeature[] = [];
      for (const pick of picks) {
        const feature = pick.object;
        if (
          !feature ||
          typeof feature !== 'object' ||
          !('properties' in feature) ||
          !feature.properties ||
          typeof feature.properties !== 'object'
        ) {
          continue;
        }
        if ('fir_id' in feature.properties) {
          firCandidates.push(feature as FirFeature);
        } else if ('type' in feature && feature.type === 'Feature') {
          countryCandidates.push(feature as WorldCountryFeature);
        }
      }
      const selectedFirFeature = onFeatureClick(firCandidates, countryCandidates);
      if (selectedFirFeature) {
        const cameraTarget = getCameraTarget([selectedFirFeature]);
        if (cameraTarget) transitionToCameraTarget(cameraTarget);
      }
      return true;
    },
    [getCameraTarget, onFeatureClick, transitionToCameraTarget]
  );

  const staticLayers = useMemo(() => {
    const baseMap = new TileLayer<ImageBitmap>({
      id: 'regional-dark-basemap',
      data: MAPBOX_TILES_URL ?? [],
      minZoom: 0,
      maxZoom: 19,
      tileSize: MAPBOX_TILE_SIZE,
      renderSubLayers: (props) => {
        const { data, tile, ...bitmapProps } = props;
        const {
          boundingBox: [westSouth, eastNorth],
        } = tile;

        return new BitmapLayer(bitmapProps, {
          data: undefined,
          image: data,
          bounds: [...westSouth, ...eastNorth] as BitmapBoundingBox,
        });
      },
    });

    const countryPicker = new GeoJsonLayer<GeoJsonProperties>({
      id: COUNTRY_PICKER_LAYER_ID,
      data: toDeckGeoJson(worldCountries ?? EMPTY_COUNTRIES),
      filled: true,
      stroked: false,
      getFillColor: [0, 0, 0, 255],
      // Keep the fill pickable while making the country-picker visually transparent.
      opacity: 0.001,
      pickable: true,
      autoHighlight: false,
    });

    return {
      baseMap,
      countryPicker,
      firPicker: new GeoJsonLayer<GeoJsonProperties>({
        id: 'regional-fir-picker',
        data: toDeckGeoJson(globalFirs),
        filled: true,
        stroked: false,
        getFillColor: [0, 0, 0, 255],
        opacity: 0.001,
        pickable: true,
        autoHighlight: false,
      }),
      overlays: [
        // Near-invisible fill so any FIR gets a subtle hover highlight. It is kept separate from
        // the outline layer so the highlight doesn't replace the outline colour.
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-all-fir-hover',
          data: toDeckGeoJson(globalFirs),
          filled: true,
          stroked: false,
          getFillColor: [0, 0, 0, 1],
          autoHighlight: true,
          highlightColor: [203, 213, 225, 60],
          pickable: true,
        }),
        // Outlines of every FIR; the selected country's FIRs are drawn above. In
        // FIR view they are what the user clicks, so they are drawn brighter;
        // in country view they are faint context.
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-all-fir-outlines',
          data: toDeckGeoJson(globalFirs),
          filled: false,
          stroked: true,
          getLineColor: viewMode === 'fir' ? [203, 213, 225, 210] : [148, 163, 184, 150],
          getLineWidth: 1,
          lineWidthMinPixels: viewMode === 'fir' ? 1 : 0.75,
          pickable: false,
          updateTriggers: { getLineColor: viewMode },
        }),
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-country-borders',
          data: toDeckGeoJson(worldCountries ?? EMPTY_COUNTRIES),
          filled: false,
          stroked: true,
          getLineColor: [190, 190, 190, 220],
          getLineWidth: 1.1,
          lineWidthMinPixels: 1.2,
          pickable: false,
        }),
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-selected-country',
          data: toDeckGeoJson(selectedCountryGeoJson),
          filled: false,
          stroked: true,
          getLineColor: [203, 213, 225, 255],
          getLineWidth: 2,
          lineWidthMinPixels: 2,
          pickable: false,
        }),
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-domestic-firs',
          data: toDeckGeoJson(domesticFirs),
          filled: true,
          stroked: true,
          getFillColor: [128, 222, 234, 14],
          getLineColor: [128, 222, 234, 220],
          getLineWidth: 1.5,
          lineWidthMinPixels: 1,
          autoHighlight: true,
          highlightColor: [255, 255, 255, 100],
          pickable: true,
        }),
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-international-firs',
          data: toDeckGeoJson(internationalFirs),
          filled: true,
          stroked: true,
          getFillColor: [171, 71, 188, 14],
          getLineColor: [171, 71, 188, 220],
          getLineWidth: 1.5,
          lineWidthMinPixels: 1,
          autoHighlight: true,
          highlightColor: [255, 255, 255, 100],
          pickable: true,
        }),
        new GeoJsonLayer<GeoJsonProperties>({
          id: 'regional-selected-fir',
          data: toDeckGeoJson(selectedFir),
          filled: true,
          stroked: true,
          getFillColor: getSelectedFirFillColor,
          getLineColor: [255, 255, 255, 220],
          getLineWidth: 2,
          lineWidthMinPixels: 2,
          pickable: true,
        }),
      ],
    };
  }, [
    viewMode,
    worldCountries,
    selectedCountryGeoJson,
    domesticFirs,
    internationalFirs,
    globalFirs,
    selectedFir,
  ]);

  const gridLayer = useMemo(
    () =>
      grid
        ? new BitmapLayer({
            id: 'regional-impact-grid',
            image: grid.dataUrl,
            bounds: [
              grid.coords[0][0],
              grid.coords[3][1],
              grid.coords[1][0],
              grid.coords[0][1],
            ] as BitmapBoundingBox,
            opacity: 0.82,
            pickable: false,
          })
        : null,
    [grid]
  );

  const layers = useMemo(
    () => [
      staticLayers.baseMap,
      staticLayers.countryPicker,
      staticLayers.firPicker,
      ...(gridLayer ? [gridLayer] : []),
      ...staticLayers.overlays,
    ],
    [staticLayers, gridLayer]
  );

  return (
    <div
      ref={mapElementRef}
      className="regional-deck-map"
      aria-label="Regional contrail impact map"
    >
      <DeckGL
        ref={deckRef}
        deviceProps={DEVICE_PROPS}
        viewState={viewState}
        controller={{ dragRotate: false, touchRotate: false }}
        pickingRadius={3}
        onClick={handleClick}
        onLoad={onMapReady}
        getCursor={getCursor}
        onViewStateChange={({ viewState: nextViewState, interactionState }) => {
          const nextState = nextViewState as MapViewState;
          // Camera transitions also report view changes; only user gestures
          // count as moving the map.
          if (
            interactionState.isDragging ||
            interactionState.isPanning ||
            interactionState.isZooming ||
            interactionState.isRotating
          ) {
            userMovedMapRef.current = true;
          }
          setViewState(nextState);
          reportZoom(nextState.zoom);
        }}
        views={MAP_VIEW}
        layers={layers}
        getTooltip={({ object }) => {
          const properties = object?.properties;
          if (
            !properties ||
            !('fir_id' in properties || 'fir_icao' in properties || 'firname' in properties)
          ) {
            return null;
          }

          return {
            html: renderToStaticMarkup(<FirMapTooltip properties={properties} year={year} />),
            style: { marginLeft: '12px', marginTop: '12px' },
          };
        }}
      />
      <div className="regional-deck-map__attribution">© Mapbox © OpenStreetMap</div>
    </div>
  );
};
