import { FlyToInterpolator, MapView, type MapViewState, type PickingInfo } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer, GeoJsonLayer, type BitmapBoundingBox } from '@deck.gl/layers';
import { DeckGL, type DeckGLRef } from '@deck.gl/react';
import { notification } from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Feature, GeoJSON, GeoJsonProperties, Geometry } from 'geojson';
import type {
  CachedGridItem,
  FirFeature,
  FirFeatureCollection,
  WorldCountriesGeoJson,
  WorldCountryFeature,
} from '../../utils/dashboard_geo/dashboard_geo_utils';
import {
  computeCameraTarget,
  INITIAL_ZOOM,
} from '../../utils/dashboard_geo/dashboard_camera_utils';
import './RegionalDashboardDeckMap.scss';

interface RegionalDashboardDeckMapProps {
  country: string;
  cameraLeftInset: number;
  worldCountries: WorldCountriesGeoJson | null;
  selectedCountryFeatures: readonly WorldCountryFeature[];
  domesticFirs: FirFeatureCollection;
  internationalFirs: FirFeatureCollection;
  globalFirs: FirFeatureCollection;
  selectedFir: FirFeatureCollection;
  grid: CachedGridItem | null;
  onMapReady: () => void;
  onZoomChange: (zoom: number) => void;
  onFeatureClick: (
    firCandidates: readonly FirFeature[],
    countryCandidates: readonly WorldCountryFeature[]
  ) => void;
}

const EMPTY_COUNTRIES: WorldCountriesGeoJson = {
  type: 'FeatureCollection',
  features: [],
};

const MAPBOX_STYLE = import.meta.env['VITE_MAPBOX_STYLE'] as string | undefined;
const MAPBOX_TOKEN = import.meta.env['VITE_MAPBOX_TOKEN'] as string | undefined;
const MAPBOX_TILES_URL =
  MAPBOX_STYLE && MAPBOX_TOKEN
    ? `https://api.mapbox.com/styles/v1/${MAPBOX_STYLE}/tiles/512/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`
    : null;
const COUNTRY_PICKER_LAYER_ID = 'regional-country-picker';

export const RegionalDashboardMapConfigAlert = () => {
  const [api, contextHolder] = notification.useNotification({
    classNames: { list: 'regional-dashboard-map-config-notification-list' },
  });

  useEffect(() => {
    if (MAPBOX_TILES_URL) return;

    const key = 'regional-dashboard-map-config-error';
    api.warning({
      key,
      title: 'Mapbox basemap unavailable',
      description: 'Set VITE_MAPBOX_TOKEN and VITE_MAPBOX_STYLE.',
      placement: 'topRight',
      duration: 0,
      role: 'alert',
      styles: {
        root: {
          backgroundColor: 'rgb(var(--color-bg-light-rgb) / 1)',
          border: '1px solid var(--color-border-primary)',
        },
      },
    });

    return () => api.destroy(key);
  }, [api]);

  return contextHolder;
};
const CAMERA_VIEWPORT_HEIGHT_RATIO = 0.85;
const MIN_CAMERA_VIEWPORT_DIMENSION = 320;
const FALLBACK_CAMERA_VIEWPORT_WIDTH = 1200;
const FALLBACK_CAMERA_VIEWPORT_HEIGHT = 800;
const CAMERA_PADDING_RATIO = 0.15;
const CAMERA_TRANSITION_SPEED = 1.6;
const CAMERA_TRANSITION_DURATION_MS = 1200;
const MAPBOX_TILE_SIZE = 512;
const MAP_VIEW = new MapView({ repeat: true });

const getCursor = ({ isDragging, isHovering }: { isDragging: boolean; isHovering: boolean }) =>
  isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab';

const getSelectedFirFillColor = (
  feature: Feature<Geometry | null, GeoJsonProperties>
): [number, number, number, number] => {
  return feature.properties?.firType === 'international'
    ? [171, 71, 188, 110]
    : [128, 222, 234, 110];
};

const INITIAL_VIEW_STATE: MapViewState = {
  longitude: -125,
  latitude: 35,
  zoom: INITIAL_ZOOM,
  bearing: 0,
  pitch: 0,
};

const toDeckGeoJson = (data: WorldCountriesGeoJson | FirFeatureCollection): GeoJSON =>
  data as unknown as GeoJSON;

export const RegionalDashboardDeckMap = ({
  country,
  cameraLeftInset,
  worldCountries,
  selectedCountryFeatures,
  domesticFirs,
  internationalFirs,
  globalFirs,
  selectedFir,
  grid,
  onMapReady,
  onZoomChange,
  onFeatureClick,
}: RegionalDashboardDeckMapProps) => {
  const deckRef = useRef<DeckGLRef>(null);
  const [viewState, setViewState] = useState<MapViewState>(INITIAL_VIEW_STATE);
  const lastCameraTargetKeyRef = useRef('');
  const lastReportedZoomRef = useRef(INITIAL_ZOOM);
  const selectedCountryGeoJson = useMemo<WorldCountriesGeoJson>(
    () => ({ type: 'FeatureCollection', features: selectedCountryFeatures }),
    [selectedCountryFeatures]
  );

  useEffect(() => {
    const allFirFeatures = [...domesticFirs.features, ...internationalFirs.features];
    const preferredFirFeatures =
      domesticFirs.features.length > 0 ? domesticFirs.features : allFirFeatures;
    const targetFeatures =
      preferredFirFeatures.length > 0 ? preferredFirFeatures : selectedCountryFeatures;
    if (targetFeatures.length === 0) return;

    const boundsKind = preferredFirFeatures.length > 0 ? 'FIR' : 'COUNTRY';
    const targetKey = `${country}:${boundsKind}`;
    if (lastCameraTargetKeyRef.current === targetKey) return;

    const viewportWidth = Math.max(
      MIN_CAMERA_VIEWPORT_DIMENSION,
      typeof window === 'undefined' ? FALLBACK_CAMERA_VIEWPORT_WIDTH : window.innerWidth
    );
    const viewportHeight = Math.max(
      MIN_CAMERA_VIEWPORT_DIMENSION,
      (typeof window === 'undefined' ? FALLBACK_CAMERA_VIEWPORT_HEIGHT : window.innerHeight) *
        CAMERA_VIEWPORT_HEIGHT_RATIO
    );
    const cameraTarget = computeCameraTarget(
      targetFeatures,
      { width: viewportWidth, height: viewportHeight },
      Math.min(viewportWidth, viewportHeight) * CAMERA_PADDING_RATIO,
      cameraLeftInset
    );
    if (!cameraTarget) return;

    const frame = window.requestAnimationFrame(() => {
      lastCameraTargetKeyRef.current = targetKey;
      setViewState({
        ...cameraTarget,
        bearing: 0,
        pitch: 0,
        transitionInterpolator: new FlyToInterpolator({ speed: CAMERA_TRANSITION_SPEED }),
        transitionDuration: CAMERA_TRANSITION_DURATION_MS,
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [cameraLeftInset, country, domesticFirs, internationalFirs, selectedCountryFeatures]);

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
      onFeatureClick(firCandidates, countryCandidates);
      return true;
    },
    [onFeatureClick]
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
    <div className="regional-deck-map" aria-label="Regional contrail impact map">
      <DeckGL
        ref={deckRef}
        viewState={viewState}
        controller={{ dragRotate: false, touchRotate: false }}
        pickingRadius={3}
        onClick={handleClick}
        onLoad={onMapReady}
        getCursor={getCursor}
        onViewStateChange={({ viewState: nextViewState }) => {
          const nextState = nextViewState as MapViewState;
          setViewState(nextState);
          if (nextState.zoom !== lastReportedZoomRef.current) {
            lastReportedZoomRef.current = nextState.zoom;
            onZoomChange(nextState.zoom);
          }
        }}
        views={MAP_VIEW}
        layers={layers}
      />
      <div className="regional-deck-map__attribution">© Mapbox © OpenStreetMap</div>
    </div>
  );
};
