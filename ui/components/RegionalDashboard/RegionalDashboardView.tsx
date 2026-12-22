import { Flex } from 'antd';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ContrailMetricsPanel } from '../ContrailMetricsPanel/ContrailMetricsPanel';
import {
  findCountryFeaturesForSelection,
  getBoundedCacheEntry,
  getCountryFirBoundaryInfo,
  getFirRecordsForCountry,
  GwpHorizon,
  setBoundedCacheEntry,
  subscribeToCountryCache,
} from '../../utils/country_metadata';
import {
  abortAndClearInFlightGrids,
  CachedGridItem,
  cacheOrRevokeGridResult,
  clearGridCache,
  computeCurrentGridPrefix,
  computeHighestCachedLod,
  computeIsSequenceFullyLoaded,
  deduplicateInFlightGridRequest,
  extractFirManagingCountryIso2s,
  FirFeature,
  FirFeatureCollection,
  getCachedGridEntry,
  getGridPreloadConcurrency,
  getWorldCountriesGeoJson,
  getWorldFirsGeoJson,
  GridAvailability,
  HOUR_CODES,
  InFlightGridEntry,
  isMatchingFirSelection,
  loadWorldCountriesGeoJson,
  loadWorldFirsGeoJson,
  matchFirFeatures,
  MAX_GRID_CACHE_ENTRIES,
  MONTH_CODES,
  normalizeGridAvailability,
  normalizeRasterMetadata,
  parseGridMetaHeader,
  revokeBlobUrlIfSafe,
  selectClickedFirFeature,
  takeInitialCountryResolution,
  WorldCountriesGeoJson,
  WorldCountryFeature,
} from '../../utils/dashboard_geo/dashboard_geo_utils';
import './RegionalDashboard.scss';
import {
  getLodForZoom,
  GridRenderParams,
  GwpTonnesPerMj,
  parseGridValueMax,
  parseGwpTonnesPerMj,
  RasterMetadata,
  renderGridOnCpu,
  sameGwpTonnesPerMj,
  sharedGridGpuRenderer,
} from '../../utils/geo_raster/geo_raster_utils';
import {
  GridDimensions,
  GridLoadProgress,
  GridStatus,
  MapControlsOverlay,
  MapModeToggleBar,
  OverlayMode,
  PlaybackMode,
  reconcilePlaybackModeWithAvailability,
} from '../MapControlsOverlay';
import {
  FIR_TYPE_DOMESTIC,
  FIR_TYPE_INTERNATIONAL,
} from '../../utils/metric_formatters/metric_formatters';
import { RegionalFilterControls } from '../RegionalFilterDrawer/index';
import type { FilterState } from '../RegionalFilterDrawer/index';
import { apiUrl } from '../../api/url';
import { AppErrorBoundary } from './AppErrorBoundary';
import { CollapsibleMetricsColumn } from './CollapsibleMetricsColumn';
import {
  decodeResponseBuffer,
  findNewCountrySelection,
  reconcileFiltersWithCountryCache,
  getMetricsColumnCameraInset,
} from './utils/utils';
import type { RegionalDashboardViewProps } from './RegionalDashboard.types';
import { LogoWithTitle } from '../LogoWithTitle';
import { useAppNotification } from '../Notification';
import { RegionalDashboardDeckMap } from './RegionalDashboardDeckMap';
import { HAS_MAPBOX_BASEMAP_CONFIG } from './RegionalDashboardMapConfig';
import { INITIAL_ZOOM } from '../../utils/dashboard_geo/dashboard_camera_utils';
import { DEFAULT_COUNTRY, DEFAULT_FIR_ID } from '../../utils/dashboard_geo/dashboard_defaults';
import { useFilters } from '../../hooks/useFilters';
import { usePlausible } from '../../hooks/usePlausible/usePlausible';

export const RegionalDashboardView: React.FC<RegionalDashboardViewProps> = ({ initialYear }) => {
  const metricsColumnRef = useRef<HTMLDivElement>(null);
  const [cameraLeftInset, setCameraLeftInset] = useState(0);
  const [isMetricsCollapsed, setIsMetricsCollapsed] = useState(false);
  const handleToggleMetricsCollapsed = useCallback(
    () => setIsMetricsCollapsed((collapsed) => !collapsed),
    []
  );
  const notify = useAppNotification();
  const { filters, setFilters } = useFilters();
  const emitEvent = usePlausible();

  useEffect(() => {
    if (HAS_MAPBOX_BASEMAP_CONFIG) return;

    notify({
      key: 'regional-dashboard-map-config-error',
      title: 'Mapbox basemap unavailable',
      description: 'Set VITE_MAPBOX_TOKEN and VITE_MAPBOX_STYLE.',
      type: 'warning',
      duration: 0,
    });
  }, [notify]);

  useLayoutEffect(() => {
    const metricsColumn = metricsColumnRef.current;
    if (!metricsColumn) return;

    const updateCameraLeftInset = () => {
      const nextInset = getMetricsColumnCameraInset(metricsColumn, isMetricsCollapsed);
      setCameraLeftInset((previous) => (previous === nextInset ? previous : nextInset));
    };

    updateCameraLeftInset();
    const resizeObserver = new ResizeObserver(updateCameraLeftInset);
    resizeObserver.observe(metricsColumn);
    window.addEventListener('resize', updateCameraLeftInset);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateCameraLeftInset);
    };
  }, [isMetricsCollapsed]);

  // The initial country still awaiting the backend's country list:
  // `DEFAULT_COUNTRY` (France). Once the list arrives it is kept if listed, and
  // otherwise replaced by the country with the best over-country CO2e
  // rank in the latest published year's country list (see
  // `takeInitialCountryResolution`). Null once resolved or after the user
  // picked a country, so the fallback never re-runs on year or GWP changes.
  const pendingCountryRef = useRef<string | null>(filters.country);
  const gwpRef = useRef<GwpHorizon>(filters.gwp);
  useEffect(() => {
    gwpRef.current = filters.gwp;
  }, [filters.gwp]);

  const [countryCacheTick, setCountryCacheTick] = useState<number>(0);
  useEffect(() => {
    return subscribeToCountryCache(() => {
      setCountryCacheTick((prev) => prev + 1);
      const pendingCountry = pendingCountryRef.current;
      const resolution = takeInitialCountryResolution(pendingCountryRef, gwpRef.current);
      setFilters((prev) => reconcileFiltersWithCountryCache(prev, pendingCountry, resolution));
    });
  }, [setFilters]);

  // FIR Paris on load (see `dashboard_defaults`); otherwise the country's first
  // FIR. The sync effect below keeps it once the country's FIRs load, and
  // replaces it if the initial country resolves to another country.
  const [selectedFirId, setSelectedFirId] = useState<string | null>(() =>
    filters.country === DEFAULT_COUNTRY
      ? DEFAULT_FIR_ID
      : (getFirRecordsForCountry(filters.country, filters.year, filters.gwp)[0]?.firId ?? null)
  );

  const selectedFirIdRef = useRef<string | null>(selectedFirId);
  selectedFirIdRef.current = selectedFirId;

  const currentCountryRef = useRef(filters.country);
  currentCountryRef.current = filters.country;
  const prevCountryForFirSyncRef = useRef(filters.country);
  useEffect(() => {
    const countryChanged = prevCountryForFirSyncRef.current !== filters.country;
    prevCountryForFirSyncRef.current = filters.country;
    currentCountryRef.current = filters.country;
    const countryFirs = getFirRecordsForCountry(filters.country, filters.year, filters.gwp);
    if (filters.country && countryFirs.length === 0) {
      return;
    }
    const explicitMatch = selectedFirId
      ? countryFirs.find((f) => f.firId?.toUpperCase() === selectedFirId.toUpperCase())
      : undefined;

    if (!explicitMatch && !countryChanged && selectedFirId) {
      return;
    }

    const matched = explicitMatch ?? countryFirs[0] ?? null;
    const nextFirId = matched?.firId ?? null;
    setSelectedFirId((prev) => (prev === nextFirId ? prev : nextFirId));
  }, [filters.country, filters.year, filters.gwp, countryCacheTick, selectedFirId]);

  const [overlayMode, setOverlayMode] = useState<OverlayMode>('impact');
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('all');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isBufferingSequence, setIsBufferingSequence] = useState<boolean>(false);
  const [gridLoadProgress, setGridLoadProgress] = useState<GridLoadProgress>({
    loaded: 0,
    total: 1,
  });
  const [activeGridDimensions, setActiveGridDimensions] = useState<GridDimensions>({
    width: 1200,
    height: 600,
  });
  // MJ -> t CO2e factors from the displayed grid's metadata. Undefined for runs
  // published before grid_meta carried them; the legend then stays in MJ.
  const [gridGwpFactors, setGridGwpFactors] = useState<GwpTonnesPerMj | undefined>(undefined);
  // Colour-scale maximum of the displayed grid, read from its metadata. The
  // legend ticks are derived from it; undefined until a grid is applied.
  const [gridValueMax, setGridValueMax] = useState<number | undefined>(undefined);
  const [currentMonthIdx, setCurrentMonthIdx] = useState<number>(0);
  const [currentHourIdx, setCurrentHourIdx] = useState<number>(0);

  const [gridAvailability, setGridAvailability] = useState<GridAvailability>({
    hasTotal: true,
    hasMonthly: false,
    hasHourly: false,
    monthsCount: 0,
    hoursCount: 0,
  });

  const [isMapReady, setIsMapReady] = useState(false);
  const [gridStatus, setGridStatus] = useState<GridStatus>('loading');
  const [displayedGrid, setDisplayedGrid] = useState<CachedGridItem | null>(null);

  const handleSelectFir = useCallback((firId: string | null) => {
    setSelectedFirId(firId);
  }, []);

  const handleFilterChange = useCallback(
    (newFilters: FilterState) => {
      if (newFilters.country !== pendingCountryRef.current) {
        pendingCountryRef.current = null;
      }
      if (currentCountryRef.current.toUpperCase() !== newFilters.country.toUpperCase()) {
        currentCountryRef.current = newFilters.country;
        setSelectedFirId(null);
      }
      setFilters(newFilters);
    },
    [setFilters]
  );

  const handleSelectCountry = useCallback(
    (countryName: string) => {
      pendingCountryRef.current = null;
      if (currentCountryRef.current.toUpperCase() !== countryName.toUpperCase()) {
        currentCountryRef.current = countryName;
        setSelectedFirId(null);
      }
      setFilters((prev) => ({ ...prev, country: countryName }));
    },
    [setFilters]
  );

  const handleSelectCountryAndFir = useCallback(
    (country: string, firId: string) => {
      handleSelectCountry(country);
      setSelectedFirId(firId);
    },
    [handleSelectCountry]
  );

  const handleMapFeatureClick = useCallback(
    (firCandidates: readonly FirFeature[], countryCandidates: readonly WorldCountryFeature[]) => {
      const clickedCountry = findNewCountrySelection(countryCandidates, currentCountryRef.current);
      if (clickedCountry) {
        handleSelectCountry(clickedCountry);
        emitEvent('country-filter-select', { country: clickedCountry, source: 'map' });
        return null;
      }

      const clickedFir = selectClickedFirFeature(firCandidates, selectedFirIdRef.current);
      if (clickedFir) {
        const managingCountry = extractFirManagingCountryIso2s(clickedFir.feature)[0];
        if (managingCountry && managingCountry !== currentCountryRef.current.trim().toUpperCase()) {
          handleSelectCountry(managingCountry);
          emitEvent('country-filter-select', { country: managingCountry, source: 'map' });
        }
        setSelectedFirId(clickedFir.firId);
        if (clickedFir.firId !== selectedFirIdRef.current) {
          emitEvent('fir-select', { 'fir-id': clickedFir.firId, source: 'map' });
        }
        return clickedFir.feature;
      }
      return null;
    },
    [emitEvent, handleSelectCountry]
  );

  const [globalFirData, setGlobalFirData] = useState<FirFeatureCollection | null>(
    () =>
      getWorldFirsGeoJson() ?? {
        type: 'FeatureCollection',
        features: [],
      }
  );

  // Every year is drawn with the most recent year's FIR boundaries (the initial
  // year is the most recent one), so they are downloaded once per page load.
  // A failed request is retried on the next year change.
  useEffect(() => {
    let active = true;
    void loadWorldFirsGeoJson(initialYear).then((data) => {
      if (active && data) {
        setGlobalFirData(data);
      }
    });
    return () => {
      active = false;
    };
  }, [initialYear, filters.year]);

  const [worldCountriesGeoJson, setWorldCountriesGeoJson] = useState<WorldCountriesGeoJson | null>(
    getWorldCountriesGeoJson
  );

  // Every year is drawn with the most recent year's country boundaries, loaded
  // once per page load; a failed request is retried on the next year change.
  useEffect(() => {
    let active = true;
    void loadWorldCountriesGeoJson(initialYear).then((data) => {
      if (active && data) {
        setWorldCountriesGeoJson(data);
      }
    });
    return () => {
      active = false;
    };
  }, [initialYear, filters.year]);

  // Fetch grid availability from backend when year changes
  useEffect(() => {
    const abortController = new AbortController();
    const fetchGridAvailability = async (): Promise<void> => {
      try {
        const res = await fetch(apiUrl(`/grid/${encodeURIComponent(filters.year)}/availability`), {
          signal: abortController.signal,
        });
        const raw: unknown = res.ok ? await res.json() : null;
        const normalized = normalizeGridAvailability(raw);
        if (!abortController.signal.aborted && normalized) {
          setGridAvailability(normalized);
          setPlaybackMode((prev) => reconcilePlaybackModeWithAvailability(prev, normalized));
        }
      } catch (err: unknown) {
        if (!abortController.signal.aborted) {
          console.warn('Failed to fetch grid availability:', err);
        }
      }
    };
    void fetchGridAvailability();
    return () => {
      abortController.abort();
    };
  }, [filters.year]);

  // Animation timer for monthly / hourly playback (waits for buffering to
  // complete)
  useEffect(() => {
    if (playbackMode === 'all' || !isPlaying || isBufferingSequence) return;

    const delay = playbackMode === 'hourly' ? 600 : 1000;
    const timer = setInterval(() => {
      if (playbackMode === 'monthly') {
        setCurrentMonthIdx((prev) => (prev + 1) % 12);
      } else if (playbackMode === 'hourly') {
        setCurrentHourIdx((prev) => (prev + 1) % 24);
      }
    }, delay);

    return () => {
      clearInterval(timer);
    };
  }, [playbackMode, isPlaying, isBufferingSequence]);

  // Keyboard navigation shortcuts: Left/Right arrows step & pause, Spacebar
  // toggles Play/Pause
  useEffect(() => {
    if (playbackMode === 'all') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLElement &&
        (e.target.tagName === 'INPUT' ||
          e.target.tagName === 'TEXTAREA' ||
          e.target.tagName === 'SELECT' ||
          e.target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        if (playbackMode === 'monthly') {
          setCurrentMonthIdx((prev) => (prev - 1 + 12) % 12);
        } else if (playbackMode === 'hourly') {
          setCurrentHourIdx((prev) => (prev - 1 + 24) % 24);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        if (playbackMode === 'monthly') {
          setCurrentMonthIdx((prev) => (prev + 1) % 12);
        } else if (playbackMode === 'hourly') {
          setCurrentHourIdx((prev) => (prev + 1) % 24);
        }
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [playbackMode]);

  const currentMapZoomRef = useRef(INITIAL_ZOOM);
  const gridCacheRef = useRef<Map<string, CachedGridItem>>(new Map());
  // Caches parsed RasterMetadata by (year, prefix, lod). Both 'impact' and
  // 'density' overlay modes share identical grid metadata for a given
  // (year, prefix, lod), so consulting metaCacheRef avoids re-parsing the
  // X-Grid-Meta header or re-fetching /meta when toggling overlay modes.
  const metaCacheRef = useRef<Map<string, RasterMetadata>>(new Map());
  const inFlightGridPromisesRef = useRef<Map<string, InFlightGridEntry>>(new Map());
  const isMountedRef = useRef<boolean>(true);

  // Helper function to fetch & render Float16 grid into cache with in-flight
  // deduplication
  const fetchAndRenderGridData = useCallback(
    (
      year: number,
      prefix: string,
      mode: 'impact' | 'density',
      lod = 2,
      signal?: AbortSignal
    ): Promise<CachedGridItem | null> => {
      if (signal?.aborted) {
        return Promise.resolve(null);
      }

      const cacheKey = `${year}_${prefix}_${mode}_lod${lod}`;
      const metaCacheKey = `${year}_${prefix}_lod${lod}`;
      const cached = getCachedGridEntry(gridCacheRef.current, cacheKey);
      if (cached !== undefined) {
        getBoundedCacheEntry(metaCacheRef.current, metaCacheKey);
        return Promise.resolve(cached);
      }

      return deduplicateInFlightGridRequest(
        inFlightGridPromisesRef.current,
        cacheKey,
        async (inFlightSignal): Promise<CachedGridItem | null> => {
          const searchParams = new URLSearchParams({
            lod: String(lod),
          });
          const query = `?${searchParams.toString()}`;
          let meta: RasterMetadata;
          let buffer: ArrayBuffer;
          try {
            const binRes = await fetch(
              apiUrl(
                `/grid/${encodeURIComponent(year)}/` +
                  `${encodeURIComponent(prefix)}/binary${query}`
              ),
              {
                signal: inFlightSignal,
                headers: { 'Accept-Encoding': 'gzip' },
              }
            );
            if (!binRes.ok || inFlightSignal.aborted) return null;

            const cachedMeta = getBoundedCacheEntry(metaCacheRef.current, metaCacheKey);
            const resolvedMeta =
              cachedMeta ??
              parseGridMetaHeader(
                binRes.headers?.get?.('X-Grid-Meta') ?? binRes.headers?.get?.('x-grid-meta')
              );

            if (!resolvedMeta) {
              const [metaRes, binBuffer] = await Promise.all([
                fetch(
                  apiUrl(
                    `/grid/${encodeURIComponent(year)}/` +
                      `${encodeURIComponent(prefix)}/meta${query}`
                  ),
                  { signal: inFlightSignal }
                ),
                decodeResponseBuffer(binRes),
              ]);
              if (!metaRes.ok || inFlightSignal.aborted) return null;
              const metaJson: unknown = await metaRes.json();
              const normalizedMeta = normalizeRasterMetadata(metaJson);
              if (inFlightSignal.aborted || !normalizedMeta) {
                return null;
              }
              meta = normalizedMeta;
              buffer = binBuffer;
            } else {
              const binBuffer = await decodeResponseBuffer(binRes);
              if (inFlightSignal.aborted) return null;
              meta = resolvedMeta;
              buffer = binBuffer;
            }
            setBoundedCacheEntry(metaCacheRef.current, metaCacheKey, meta, MAX_GRID_CACHE_ENTRIES);
          } catch (networkError: unknown) {
            if (!inFlightSignal.aborted) {
              console.warn('Network error fetching grid data:', networkError);
            }
            return null;
          }

          // Only the current grid format is supported: float16 values holding
          // signed_log10 of the ref-scaled density/impact.
          if (meta.dtype !== 'float16' || meta.encoding !== 'signed_log10_ref_scaled') {
            console.error(
              `Unsupported grid format for ${year}/${prefix} ` +
                `(dtype=${meta.dtype}, encoding=${meta.encoding}); ` +
                're-run the derive pipeline for this year.'
            );
            return null;
          }
          let float16Data: Uint16Array;
          try {
            const expectedPixels = meta.width * meta.height;
            if (buffer.byteLength % 2 !== 0 || buffer.byteLength / 2 < expectedPixels) {
              return null;
            }
            float16Data = new Uint16Array(buffer, 0, expectedPixels);
          } catch (decodeErr: unknown) {
            console.warn('Malformed binary grid buffer:', decodeErr);
            return null;
          }
          // The colour scale comes only from the published metadata. A run
          // without it cannot be coloured correctly, so show no data instead.
          const valueMax = parseGridValueMax(meta, mode);
          if (valueMax === undefined) {
            console.error(
              `Grid metadata for ${year}/${prefix} lacks a valid ` +
                `value_max_ref_scaled.${mode}; ` +
                're-run the derive pipeline for this year.'
            );
            return null;
          }

          const minLatBound = meta.bbox?.minLat ?? -90;
          const maxLatBound = meta.bbox?.maxLat ?? 90;
          const latRange = maxLatBound - minLatBound || 180;

          const renderParams: GridRenderParams = {
            meta,
            float16Data,
            mode,
            valueMax,
            minLatBound,
            latRange,
            signal: inFlightSignal,
          };

          let dataUrl = await sharedGridGpuRenderer.render(renderParams);
          if (!dataUrl && !inFlightSignal.aborted) {
            dataUrl = await renderGridOnCpu(renderParams);
          }
          if (!dataUrl) return null;
          if (inFlightSignal.aborted) {
            revokeBlobUrlIfSafe(dataUrl);
            return null;
          }

          const rawBbox = meta.bbox ?? {
            minLon: -180,
            maxLon: 180,
            minLat: -90,
            maxLat: 90,
          };
          const minLon = Math.max(-180, rawBbox.minLon ?? -180);
          const maxLon = Math.min(180, rawBbox.maxLon ?? 180);
          const minLat = Math.max(-85.051128, rawBbox.minLat ?? -90);
          const maxLat = Math.min(85.051128, rawBbox.maxLat ?? 90);

          const coords: Array<[number, number]> = [
            [minLon, maxLat],
            [maxLon, maxLat],
            [maxLon, minLat],
            [minLon, minLat],
          ];

          const result: CachedGridItem = { dataUrl, coords, meta, valueMax };
          return cacheOrRevokeGridResult(
            gridCacheRef.current,
            cacheKey,
            result,
            isMountedRef.current,
            MAX_GRID_CACHE_ENTRIES,
            lastAppliedGridUrlRef.current
          );
        },
        signal
      );
    },
    []
  );

  const lastAppliedGridUrlRef = useRef<string | null>(null);
  const latestRequestedGridKeyRef = useRef<string>('');
  const currentUpdateGridAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const inFlightGridPromises = inFlightGridPromisesRef.current;
    const gridCache = gridCacheRef.current;
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      currentUpdateGridAbortRef.current?.abort();
      abortAndClearInFlightGrids(inFlightGridPromises);
      clearGridCache(gridCache);
    };
  }, []);

  const revokeUrlIfUnreferenced = useCallback((url: string | null) => {
    if (!url) return;
    for (const entry of gridCacheRef.current.values()) {
      if (entry.dataUrl === url) {
        return;
      }
    }
    revokeBlobUrlIfSafe(url, lastAppliedGridUrlRef.current);
  }, []);

  useEffect(() => {
    return () => {
      currentUpdateGridAbortRef.current?.abort();
      const prevUrl = lastAppliedGridUrlRef.current;
      lastAppliedGridUrlRef.current = null;
      revokeUrlIfUnreferenced(prevUrl);
    };
  }, [revokeUrlIfUnreferenced]);

  const lastRenderedLodRef = useRef<number>(0);
  const inFlightLodRef = useRef<number>(0);

  interface UpdateGridLayerOptions {
    readonly year: number;
    readonly prefix: string;
    readonly mode: 'impact' | 'density';
    readonly zoom: number;
  }

  // Select and display the cached colorized grid image for the active LOD.
  const updateGridLayer = useCallback(
    async (options: UpdateGridLayerOptions) => {
      const { year, prefix, mode, zoom } = options;

      const zoomLod = getLodForZoom(zoom);
      const cachedLod = computeHighestCachedLod(gridCacheRef.current, year, prefix, mode);
      // Retain finer resolution only if already cached for this grid, avoiding
      // bounding-box resets on evicted LODs
      const activeLod = Math.max(zoomLod, cachedLod);
      inFlightLodRef.current = activeLod;

      const cacheKey = `${year}_${prefix}_${mode}_lod${activeLod}`;
      latestRequestedGridKeyRef.current = cacheKey;

      if (currentUpdateGridAbortRef.current) {
        currentUpdateGridAbortRef.current.abort();
      }
      const abortController = new AbortController();
      currentUpdateGridAbortRef.current = abortController;

      const safeRemoveGridLayer = () => {
        const prevUrl = lastAppliedGridUrlRef.current;
        lastAppliedGridUrlRef.current = null;
        setDisplayedGrid(null);
        revokeUrlIfUnreferenced(prevUrl);
      };

      const applyGridResultToMap = (gridItem: CachedGridItem, renderedLod: number) => {
        lastRenderedLodRef.current = renderedLod;
        const prevUrl = lastAppliedGridUrlRef.current;
        lastAppliedGridUrlRef.current = gridItem.dataUrl;
        setDisplayedGrid(gridItem);
        if (prevUrl !== gridItem.dataUrl) revokeUrlIfUnreferenced(prevUrl);
        if (gridItem.meta?.width && gridItem.meta?.height) {
          const nextW = gridItem.meta.width;
          const nextH = gridItem.meta.height;
          setActiveGridDimensions((prev) =>
            prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }
          );
        }
        // Tracked per applied grid (not per request) so the legend always
        // describes the dataset currently on the map.
        setGridValueMax(gridItem.valueMax);
        const nextFactors = parseGwpTonnesPerMj(gridItem.meta);
        setGridGwpFactors((prev) => (sameGwpTonnesPerMj(prev, nextFactors) ? prev : nextFactors));
        setGridLoadProgress((prev) =>
          prev.loaded === 1 && prev.total === 1 ? prev : { loaded: 1, total: 1 }
        );
        setGridStatus('ready');
      };

      // If not in cache, apply any cached coarser fallback LOD to avoid a blank
      // map, and always set gridStatus to 'loading' so the spinner indicates
      // the finer LOD is loading.
      let fallbackGrid: CachedGridItem | undefined;
      let fallbackLod = 0;
      if (!gridCacheRef.current.has(cacheKey)) {
        for (const lodCandidate of [2, 1, 0]) {
          const candidateKey = `${year}_${prefix}_${mode}_lod${lodCandidate}`;
          const cachedCandidate = getCachedGridEntry(gridCacheRef.current, candidateKey);
          if (cachedCandidate) {
            fallbackGrid = cachedCandidate;
            fallbackLod = lodCandidate;
            break;
          }
        }
        if (fallbackGrid) {
          applyGridResultToMap(fallbackGrid, fallbackLod);
        }
        if (!(fallbackGrid && playbackMode !== 'all' && isPlaying)) {
          setGridStatus('loading');
          setGridLoadProgress((prev) =>
            prev.loaded === 0 && prev.total === 1 ? prev : { loaded: 0, total: 1 }
          );
        }
      }

      try {
        const fetchSignal =
          fallbackGrid && playbackMode !== 'all' && isPlaying ? undefined : abortController.signal;
        const gridResult = await fetchAndRenderGridData(year, prefix, mode, activeLod, fetchSignal);
        if (latestRequestedGridKeyRef.current !== cacheKey || abortController.signal.aborted) {
          inFlightLodRef.current = lastRenderedLodRef.current;
          return;
        }
        if (!gridResult) {
          inFlightLodRef.current = lastRenderedLodRef.current;
          if (fallbackGrid) {
            setGridStatus('ready');
          } else {
            setGridStatus('no_data');
            safeRemoveGridLayer();
          }
          return;
        }

        inFlightLodRef.current = activeLod;
        applyGridResultToMap(gridResult, activeLod);
      } catch (err) {
        if (abortController.signal.aborted) {
          inFlightLodRef.current = lastRenderedLodRef.current;
          return;
        }
        inFlightLodRef.current = lastRenderedLodRef.current;
        console.warn('Failed to load grid data for year:', year, err);
        if (fallbackGrid) {
          setGridStatus('ready');
        } else {
          setGridStatus('no_data');
        }
      }
    },
    [fetchAndRenderGridData, revokeUrlIfUnreferenced, playbackMode, isPlaying]
  );

  const activeCountryFirInfo = useMemo(
    () => (filters.country ? getCountryFirBoundaryInfo(filters.country, filters.year) : undefined),
    [filters.country, filters.year, countryCacheTick]
  );
  const activeDomFirIds = activeCountryFirInfo?.firDomFirId;
  const activeIntFirIds = activeCountryFirInfo?.firIntFirId;

  const getSelectedFirGeoJson = useCallback(
    (
      countryNameOrIso: string,
      year: number
    ): {
      readonly domestic: FirFeatureCollection;
      readonly international: FirFeatureCollection;
    } => {
      const empty = {
        domestic: { type: 'FeatureCollection' as const, features: [] },
        international: { type: 'FeatureCollection' as const, features: [] },
      };
      if (!countryNameOrIso) return empty;
      const boundaryInfo = getCountryFirBoundaryInfo(countryNameOrIso, year);
      if (!boundaryInfo) return empty;
      const allFeatures = globalFirData?.features || [];

      return {
        domestic: {
          type: 'FeatureCollection',
          features: matchFirFeatures(allFeatures, boundaryInfo.firDomFirId, FIR_TYPE_DOMESTIC),
        },
        international: {
          type: 'FeatureCollection',
          features: matchFirFeatures(allFeatures, boundaryInfo.firIntFirId, FIR_TYPE_INTERNATIONAL),
        },
      };
    },
    [globalFirData]
  );

  const selectedFirGeoJsons = useMemo(
    () => getSelectedFirGeoJson(filters.country, filters.year),
    [getSelectedFirGeoJson, filters.country, filters.year, activeDomFirIds, activeIntFirIds]
  );
  const getSelectedIndividualFirGeoJson = useCallback(
    (
      targetFirId: string | null | undefined,
      countryNameOrIso: string,
      year: number
    ): FirFeatureCollection => {
      const cleanId = String(targetFirId ?? '')
        .toUpperCase()
        .trim();
      if (!cleanId || !countryNameOrIso) {
        return { type: 'FeatureCollection', features: [] };
      }
      const allFirsObj =
        countryNameOrIso === filters.country && year === filters.year
          ? selectedFirGeoJsons
          : getSelectedFirGeoJson(countryNameOrIso, year);
      const allFeats = [...allFirsObj.domestic.features, ...allFirsObj.international.features];
      const matched = allFeats.filter((feat: FirFeature) => isMatchingFirSelection(feat, cleanId));
      return { type: 'FeatureCollection', features: matched };
    },
    [getSelectedFirGeoJson, selectedFirGeoJsons, filters.country, filters.year]
  );
  const selectedFirHighlight = useMemo(
    () => getSelectedIndividualFirGeoJson(selectedFirId, filters.country, filters.year),
    [getSelectedIndividualFirGeoJson, selectedFirId, filters.country, filters.year]
  );

  const selectedCountryFeatures = useMemo(
    () =>
      worldCountriesGeoJson
        ? findCountryFeaturesForSelection(worldCountriesGeoJson.features, filters.country)
        : [],
    [worldCountriesGeoJson, filters.country]
  );

  // Preload all months or hours in parallel BEFORE playing the sequence
  useEffect(() => {
    if (playbackMode === 'all') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsBufferingSequence(false);
      return;
    }

    const year = filters.year;
    const mode = overlayMode;
    const codes = playbackMode === 'monthly' ? MONTH_CODES : HOUR_CODES;
    const totalGrids = codes.length;

    if (computeIsSequenceFullyLoaded(gridCacheRef.current, year, playbackMode, mode)) {
      setGridLoadProgress({ loaded: totalGrids, total: totalGrids });
      setIsBufferingSequence(false);
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();
    setIsBufferingSequence(true);
    setGridStatus('loading');

    const currentZoom = currentMapZoomRef.current;
    const targetLod = getLodForZoom(currentZoom);

    let loadedCount = codes.filter((code) => {
      const p =
        playbackMode === 'monthly'
          ? `monthly_global_${mode}_grid_${code}`
          : `hourly_global_${mode}_grid_${code}`;
      return (
        gridCacheRef.current.has(`${year}_${p}_${mode}_lod${targetLod}`) ||
        [2, 1, 0].some((l) => gridCacheRef.current.has(`${year}_${p}_${mode}_lod${l}`))
      );
    }).length;
    setGridLoadProgress({ loaded: loadedCount, total: totalGrids });

    const loadAllInParallel = async () => {
      try {
        const concurrencyLimit = getGridPreloadConcurrency(targetLod);
        let nextIdx = 0;
        const runWorker = async (): Promise<void> => {
          while (nextIdx < codes.length && !abortController.signal.aborted) {
            const code = codes[nextIdx++];
            const p =
              playbackMode === 'monthly'
                ? `monthly_global_${mode}_grid_${code}`
                : `hourly_global_${mode}_grid_${code}`;
            const key = `${year}_${p}_${mode}_lod${targetLod}`;
            const alreadyCached = gridCacheRef.current.has(key);
            await fetchAndRenderGridData(year, p, mode, targetLod, abortController.signal);
            if (!alreadyCached && isMounted && !abortController.signal.aborted) {
              loadedCount += 1;
              setGridLoadProgress({
                loaded: Math.min(totalGrids, loadedCount),
                total: totalGrids,
              });
            }
          }
        };
        await Promise.all(
          Array.from({ length: Math.min(concurrencyLimit, codes.length) }, () => runWorker())
        );
      } catch (err) {
        if (!abortController.signal.aborted) {
          console.warn('Error loading temporal sequence in parallel:', err);
        }
      } finally {
        if (isMounted && !abortController.signal.aborted) {
          setIsBufferingSequence(false);
        }
      }
    };

    // loadAllInParallel catches its own errors; cancellation is via
    // abortController in the cleanup below.
    void loadAllInParallel();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [playbackMode, filters.year, overlayMode, fetchAndRenderGridData]);

  // Handle grid layer updates when selected year, overlay mode, or playback
  // frame changes
  useEffect(() => {
    if (!isMapReady) return;
    // Wait until all months / hours are loaded in parallel before rendering
    // first frame
    if (isBufferingSequence) return;

    const prefix = computeCurrentGridPrefix(
      overlayMode,
      playbackMode,
      currentMonthIdx,
      currentHourIdx
    );
    void updateGridLayer({
      year: filters.year,
      prefix,
      mode: overlayMode,
      zoom: currentMapZoomRef.current,
    });
  }, [
    filters.year,
    overlayMode,
    playbackMode,
    currentMonthIdx,
    currentHourIdx,
    isBufferingSequence,
    isMapReady,
    updateGridLayer,
  ]);

  // Dynamically upgrade grid LOD when map zoom crosses LOD thresholds
  // (0 -> 1 -> 2)
  const checkAndUpgradeLodRef = useRef<() => void>(() => {});
  useEffect(() => {
    checkAndUpgradeLodRef.current = () => {
      if (!isMapReady || isBufferingSequence) return;
      const zoom = currentMapZoomRef.current;
      const newLod = getLodForZoom(zoom);
      const prefix = computeCurrentGridPrefix(
        overlayMode,
        playbackMode,
        currentMonthIdx,
        currentHourIdx
      );
      const currentGridLod = Math.max(
        lastRenderedLodRef.current,
        inFlightLodRef.current,
        computeHighestCachedLod(gridCacheRef.current, filters.year, prefix, overlayMode)
      );
      // Only upgrade when zooming in to a finer LOD. Once loaded at a finer
      // resolution, always use that data even when zooming out instead of
      // falling back to coarse view.
      if (newLod > currentGridLod) {
        void updateGridLayer({
          year: filters.year,
          prefix,
          mode: overlayMode,
          zoom,
        });
      }
    };
  }, [
    isMapReady,
    isBufferingSequence,
    overlayMode,
    playbackMode,
    currentMonthIdx,
    currentHourIdx,
    filters.year,
    updateGridLayer,
  ]);

  const handleDeckZoomChange = useCallback((zoom: number) => {
    currentMapZoomRef.current = zoom;
    checkAndUpgradeLodRef.current();
  }, []);
  const handleDeckLoad = useCallback(() => {
    setIsMapReady(true);
  }, []);

  // When in "Yearly data" view and active grid is ready, silently preload the
  // single other "Yearly data" grid (e.g. Flight density) in the background
  useEffect(() => {
    if (!isMapReady || playbackMode !== 'all' || gridStatus !== 'ready') {
      return;
    }
    let isMounted = true;
    const abortController = new AbortController();

    const preloadOtherAllGrid = async () => {
      const year = filters.year;
      const otherMode: 'impact' | 'density' = overlayMode === 'impact' ? 'density' : 'impact';
      const otherPrefix = `total_global_${otherMode}_grid`;
      const targetLod = lastRenderedLodRef.current;
      const otherKey = `${year}_${otherPrefix}_${otherMode}_lod${targetLod}`;

      if (!gridCacheRef.current.has(otherKey) && isMounted && !abortController.signal.aborted) {
        try {
          await fetchAndRenderGridData(
            year,
            otherPrefix,
            otherMode,
            targetLod,
            abortController.signal
          );
        } catch (err) {
          if (!abortController.signal.aborted) {
            console.warn('Failed to preload other grid:', err);
          }
        }
      }
    };

    const timer = setTimeout(() => {
      void preloadOtherAllGrid();
    }, 50);
    return () => {
      isMounted = false;
      abortController.abort();
      clearTimeout(timer);
    };
  }, [isMapReady, playbackMode, gridStatus, filters.year, overlayMode, fetchAndRenderGridData]);

  const handleToggleOverlayMode = useCallback(() => {
    const nextOverlayMode = overlayMode === 'impact' ? 'density' : 'impact';
    setOverlayMode(nextOverlayMode);
    emitEvent('map-overlay-mode-toggle', { 'overlay-mode': nextOverlayMode });
  }, [emitEvent, overlayMode]);

  const handleSelectPlaybackMode = useCallback(
    (mode: PlaybackMode) => {
      setPlaybackMode(mode);
      setIsPlaying(mode !== 'all');
      if (mode === 'monthly') {
        setCurrentMonthIdx(0);
      } else if (mode === 'hourly') {
        setCurrentHourIdx(0);
      }
      emitEvent('temporal-mode-select', { interval: mode });
    },
    [emitEvent]
  );

  const handleTogglePlaying = useCallback(
    (source: 'button' | 'keyboard') => {
      const nextPlaying = !isPlaying;
      setIsPlaying(nextPlaying);
      emitEvent('timeline-playback-toggle', {
        playing: nextPlaying,
        interval: playbackMode,
        source,
      });
    },
    [emitEvent, isPlaying, playbackMode]
  );

  const handleSelectMonthIdx = useCallback(
    (idx: number, source: 'button' | 'keyboard') => {
      setIsPlaying(false);
      setCurrentMonthIdx(idx);
      emitEvent('timeline-step-select', {
        interval: playbackMode,
        value: MONTH_CODES[idx],
        source,
      });
    },
    [emitEvent, playbackMode]
  );

  const handleSelectHourIdx = useCallback(
    (idx: number, source: 'button' | 'keyboard') => {
      setIsPlaying(false);
      setCurrentHourIdx(idx);
      emitEvent('timeline-step-select', {
        interval: playbackMode,
        value: HOUR_CODES[idx],
        source,
      });
    },
    [emitEvent, playbackMode]
  );

  return (
    <div className="regional-dashboard">
      {/* Top Header Row (Fixed at top) */}
      <div className="regional-dashboard__header">
        <LogoWithTitle />

        <RegionalFilterControls
          onChange={handleFilterChange}
          selectedFirId={selectedFirId}
          onSelectFir={handleSelectCountryAndFir}
        />
      </div>

      <div className="regional-dashboard__header-border" />

      {/* Main Content Area: Full-size map with a translucent metrics overlay */}
      <div
        className={`regional-dashboard__main${
          isMetricsCollapsed ? ' regional-dashboard__main--metrics-collapsed' : ''
        }`}
      >
        <RegionalDashboardDeckMap
          cameraLeftInset={cameraLeftInset}
          worldCountries={worldCountriesGeoJson}
          selectedCountryFeatures={selectedCountryFeatures}
          domesticFirs={selectedFirGeoJsons.domestic}
          internationalFirs={selectedFirGeoJsons.international}
          globalFirs={globalFirData ?? { type: 'FeatureCollection', features: [] }}
          selectedFir={selectedFirHighlight}
          grid={displayedGrid}
          onZoomChange={handleDeckZoomChange}
          onMapReady={handleDeckLoad}
          onFeatureClick={handleMapFeatureClick}
        />

        <div className="regional-dashboard__content">
          <Flex className="regional-dashboard__columns">
            {/* LEFT COLUMN: Translucent metrics & temporal analysis */}
            <CollapsibleMetricsColumn
              ref={metricsColumnRef}
              isCollapsed={isMetricsCollapsed}
              onToggleCollapsed={handleToggleMetricsCollapsed}
            >
              {/* Metrics, Explanatory Text and Country Summary */}
              <AppErrorBoundary>
                <ContrailMetricsPanel
                  onSelectCountry={handleSelectCountry}
                  onSelectFir={handleSelectFir}
                  selectedFirId={selectedFirId}
                />
              </AppErrorBoundary>

              {/* Extra spacing at the bottom of the scrollable metrics */}
              <div className="regional-dashboard__bottom-spacer" />
            </CollapsibleMetricsColumn>

            {/* Map controls float over the open side of the map */}
            <div className="regional-dashboard__map-column">
              <MapModeToggleBar
                overlayMode={overlayMode}
                onToggleOverlayMode={handleToggleOverlayMode}
                playbackMode={playbackMode}
                gridAvailability={gridAvailability}
                onSelectPlaybackMode={handleSelectPlaybackMode}
              />
            </div>
          </Flex>

          <MapControlsOverlay
            playbackMode={playbackMode}
            currentMonthIdx={currentMonthIdx}
            currentHourIdx={currentHourIdx}
            isPlaying={isPlaying}
            isBufferingSequence={isBufferingSequence}
            onTogglePlaying={handleTogglePlaying}
            onSelectMonthIdx={handleSelectMonthIdx}
            onSelectHourIdx={handleSelectHourIdx}
            isMapReady={isMapReady}
            gridStatus={gridStatus}
            gridLoadProgress={gridLoadProgress}
            overlayMode={overlayMode}
            selectedFirId={selectedFirId}
            gridValueMax={gridValueMax}
            gridGwpFactors={gridGwpFactors}
            activeGridDimensions={activeGridDimensions}
          />
        </div>
      </div>
    </div>
  );
};
