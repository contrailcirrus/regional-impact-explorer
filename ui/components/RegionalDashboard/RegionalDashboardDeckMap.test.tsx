import { act, fireEvent, render, screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { vi } from 'vitest';

const mockDeck = vi.hoisted(() => ({
  props: null as null | {
    controller: { dragRotate: boolean; touchRotate: boolean };
    layers: Array<{ id: string }>;
    viewState: {
      longitude: number;
      latitude: number;
      zoom: number;
      transitionDuration?: number;
    };
    onLoad: () => void;
    onClick: (info: { x: number; y: number }) => boolean;
    getTooltip: (info: { object: unknown }) => { html: string } | null;
  },
  picks: [] as Array<{ object: unknown }>,
}));

vi.mock('@deck.gl/react', async () => {
  const React = await import('react');
  const DeckGL = React.forwardRef<
    unknown,
    {
      controller: { dragRotate: boolean; touchRotate: boolean };
      layers: Array<{ id: string }>;
      viewState: {
        longitude: number;
        latitude: number;
        zoom: number;
        transitionDuration?: number;
      };
      onLoad: () => void;
      onClick: (info: { x: number; y: number }) => boolean;
      getTooltip: (info: { object: unknown }) => { html: string } | null;
    }
  >((props, ref) => {
    React.useEffect(() => {
      mockDeck.props = props;
    }, [props]);
    React.useImperativeHandle(ref, () => ({ pickMultipleObjects: () => mockDeck.picks }) as never);
    return <button onClick={() => props.onClick({ x: 30, y: 40 })}>Map</button>;
  });
  return { DeckGL };
});

import { RegionalDashboardDeckMap } from './RegionalDashboardDeckMap';
import { FilterContext } from '../../context/FilterContext';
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
} from '../../utils/dashboard_geo/dashboard_camera_utils';
import {
  DEFAULT_COUNTRY,
  DEFAULT_FIR_ID,
  DEFAULT_VIEW_BOUNDS,
  DEFAULT_VIEW_PADDING_RATIO,
} from '../../utils/dashboard_geo/dashboard_defaults';
import { setAllCountriesForTesting } from '../../utils/country_metadata/country_metadata';

const TestFilterProvider = ({ children }: PropsWithChildren) => (
  <FilterContext.Provider
    value={{
      filters: { country: '', year: 2025, gwp: 'GWP50' },
      setFilters: () => {},
    }}
  >
    {children}
  </FilterContext.Provider>
);

describe('RegionalDashboardDeckMap', () => {
  beforeEach(() => {
    mockDeck.props = null;
    mockDeck.picks = [];
  });

  it('keeps map layers in the intended draw order and disables map rotation', () => {
    const onMapReady = vi.fn();
    render(
      <TestFilterProvider>
        <RegionalDashboardDeckMap
          cameraLeftInset={0}
          worldCountries={null}
          selectedCountryFeatures={[]}
          domesticFirs={{ type: 'FeatureCollection', features: [] }}
          internationalFirs={{ type: 'FeatureCollection', features: [] }}
          globalFirs={{ type: 'FeatureCollection', features: [] }}
          selectedFir={{ type: 'FeatureCollection', features: [] }}
          grid={null}
          onMapReady={onMapReady}
          onZoomChange={vi.fn()}
          onFeatureClick={vi.fn()}
        />
      </TestFilterProvider>
    );

    expect(mockDeck.props?.layers.map(({ id }) => id)).toEqual([
      'regional-dark-basemap',
      'regional-country-picker',
      'regional-fir-picker',
      'regional-all-fir-hover',
      'regional-all-fir-outlines',
      'regional-country-borders',
      'regional-selected-country',
      'regional-domestic-firs',
      'regional-international-firs',
      'regional-selected-fir',
    ]);
    expect(
      mockDeck.props?.layers.find(({ id }) => id === 'regional-all-fir-outlines')
    ).toMatchObject({ props: { filled: false, pickable: false } });
    expect(mockDeck.props?.layers.find(({ id }) => id === 'regional-all-fir-hover')).toMatchObject({
      props: {
        stroked: false,
        pickable: true,
        autoHighlight: true,
        highlightColor: [203, 213, 225, 60],
      },
    });
    expect(
      mockDeck.props?.layers.find(({ id }) => id === 'regional-country-borders')
    ).toMatchObject({
      props: {
        getLineColor: [190, 190, 190, 220],
        getLineWidth: 1.1,
        lineWidthMinPixels: 1.2,
      },
    });
    for (const id of ['regional-domestic-firs', 'regional-international-firs']) {
      expect(mockDeck.props?.layers.find((layer) => layer.id === id)).toMatchObject({
        props: {
          autoHighlight: true,
          highlightColor: [255, 255, 255, 100],
        },
      });
    }
    expect(mockDeck.props?.controller).toEqual({ dragRotate: false, touchRotate: false });
    act(() => mockDeck.props?.onLoad());
    expect(onMapReady).toHaveBeenCalledOnce();
  });

  it('shows FIR metadata in a safe, styled tooltip', () => {
    setAllCountriesForTesting([{ name: 'United States', isoA2: 'US' }]);
    const fir: FirFeature = {
      type: 'Feature',
      properties: {
        fir_id: 'KZNY_NEW_YORK',
        fir_icao: 'KZNY',
        firname: '<img src=x>',
        firType: 'domestic',
        fir_to_country_iso2s: 'US',
      },
      geometry: null,
    };
    render(
      <TestFilterProvider>
        <RegionalDashboardDeckMap
          cameraLeftInset={0}
          worldCountries={null}
          selectedCountryFeatures={[]}
          domesticFirs={{ type: 'FeatureCollection', features: [fir] }}
          internationalFirs={{ type: 'FeatureCollection', features: [] }}
          globalFirs={{ type: 'FeatureCollection', features: [fir] }}
          selectedFir={{ type: 'FeatureCollection', features: [] }}
          grid={null}
          onMapReady={vi.fn()}
          onZoomChange={vi.fn()}
          onFeatureClick={vi.fn()}
        />
      </TestFilterProvider>
    );

    const tooltip = mockDeck.props?.getTooltip({ object: fir });

    expect(tooltip?.html).toContain('FIR &lt;img src=x&gt;');
    expect(tooltip?.html).toContain('Controlled by');
    expect(tooltip?.html).toContain('United States');
    expect(tooltip?.html).toContain('domestic');
    expect(tooltip?.html).toContain('KZNY');
    expect(tooltip?.html).toContain('contrail-metrics-panel__country-chip');
    expect(tooltip?.html).not.toContain('contrail-metrics-panel__fir-metadata');
    expect(mockDeck.props?.getTooltip({ object: { properties: { name: 'France' } } })).toBeNull();
  });

  it('resolves picked FIR and country candidates from a map click', () => {
    const fir: FirFeature = {
      type: 'Feature',
      properties: { fir_id: 'KZAK' },
      geometry: null,
    };
    const country: WorldCountryFeature = {
      type: 'Feature',
      properties: { ISO_A2: 'US' },
      geometry: null,
    };
    const worldCountries: WorldCountriesGeoJson = {
      type: 'FeatureCollection',
      features: [country],
    };
    const domesticFirs: FirFeatureCollection = {
      type: 'FeatureCollection',
      features: [fir],
    };
    const onFeatureClick = vi.fn();
    mockDeck.picks = [
      { object: fir },
      { object: country },
      { object: null },
      { object: { properties: null } },
    ];

    render(
      <TestFilterProvider>
        <RegionalDashboardDeckMap
          cameraLeftInset={0}
          worldCountries={worldCountries}
          selectedCountryFeatures={[]}
          domesticFirs={domesticFirs}
          internationalFirs={{ type: 'FeatureCollection', features: [] }}
          globalFirs={{ type: 'FeatureCollection', features: [fir] }}
          selectedFir={{ type: 'FeatureCollection', features: [] }}
          grid={null}
          onMapReady={vi.fn()}
          onZoomChange={vi.fn()}
          onFeatureClick={onFeatureClick}
        />
      </TestFilterProvider>
    );

    expect(
      mockDeck.props?.layers.find((layer) => layer.id === 'regional-fir-picker')
    ).toMatchObject({
      props: {
        data: { features: [fir] },
        opacity: 0.001,
        pickable: true,
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Map' }));

    expect(onFeatureClick).toHaveBeenCalledWith([fir], [country]);
  });

  it('flies to the selected FIR returned by the click handler', () => {
    const fir: FirFeature = {
      type: 'Feature',
      properties: { fir_id: 'KZAK' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-160, 50],
            [-130, 50],
            [-130, 30],
            [-160, 30],
            [-160, 50],
          ],
        ],
      },
    };
    const onFeatureClick = vi.fn(() => fir);
    mockDeck.picks = [{ object: fir }];
    render(
      <TestFilterProvider>
        <RegionalDashboardDeckMap
          cameraLeftInset={0}
          worldCountries={null}
          selectedCountryFeatures={[]}
          domesticFirs={{ type: 'FeatureCollection', features: [] }}
          internationalFirs={{ type: 'FeatureCollection', features: [] }}
          globalFirs={{ type: 'FeatureCollection', features: [fir] }}
          selectedFir={{ type: 'FeatureCollection', features: [] }}
          grid={null}
          onMapReady={vi.fn()}
          onZoomChange={vi.fn()}
          onFeatureClick={onFeatureClick}
        />
      </TestFilterProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Map' }));

    const viewportWidth = Math.max(320, window.innerWidth);
    const viewportHeight = Math.max(320, window.innerHeight * 0.85);
    const expectedTarget = computeCameraTarget(
      [fir],
      { width: viewportWidth, height: viewportHeight },
      Math.min(viewportWidth, viewportHeight) * 0.15
    );
    expect(expectedTarget).not.toBeNull();
    expect(mockDeck.props?.viewState).toMatchObject({
      longitude: expectedTarget?.longitude,
      latitude: expectedTarget?.latitude,
      transitionDuration: 1200,
    });
  });

  it('reuses static layers when only the rendered grid changes', () => {
    const commonProps = {
      cameraLeftInset: 0,
      worldCountries: null,
      selectedCountryFeatures: [],
      domesticFirs: { type: 'FeatureCollection' as const, features: [] },
      internationalFirs: { type: 'FeatureCollection' as const, features: [] },
      globalFirs: { type: 'FeatureCollection' as const, features: [] },
      selectedFir: { type: 'FeatureCollection' as const, features: [] },
      onMapReady: vi.fn(),
      onZoomChange: vi.fn(),
      onFeatureClick: vi.fn(),
    };
    const makeGrid = (dataUrl: string): CachedGridItem => ({
      dataUrl,
      coords: [
        [-180, 90],
        [180, 90],
        [180, -90],
        [-180, -90],
      ],
      meta: { width: 1, height: 1 },
      valueMax: 1,
    });
    const { rerender } = render(
      <TestFilterProvider>
        <RegionalDashboardDeckMap {...commonProps} grid={makeGrid('data:image/png;base64,AAA')} />
      </TestFilterProvider>
    );
    const previousLayers = mockDeck.props!.layers;

    rerender(
      <TestFilterProvider>
        <RegionalDashboardDeckMap {...commonProps} grid={makeGrid('data:image/png;base64,BBB')} />
      </TestFilterProvider>
    );
    const nextLayers = mockDeck.props!.layers;

    for (const id of [
      'regional-dark-basemap',
      'regional-country-picker',
      'regional-fir-picker',
      'regional-all-fir-hover',
      'regional-all-fir-outlines',
      'regional-country-borders',
      'regional-selected-country',
      'regional-domestic-firs',
      'regional-international-firs',
      'regional-selected-fir',
    ]) {
      expect(nextLayers.find((layer) => layer.id === id)).toBe(
        previousLayers.find((layer) => layer.id === id)
      );
    }
    expect(nextLayers.find((layer) => layer.id === 'regional-impact-grid')).not.toBe(
      previousLayers.find((layer) => layer.id === 'regional-impact-grid')
    );
  });
});

describe('RegionalDashboardDeckMap default view', () => {
  const FranceFilterProvider = ({ children }: PropsWithChildren) => (
    <FilterContext.Provider
      value={{
        filters: { country: DEFAULT_COUNTRY, year: 2025, gwp: 'GWP100' },
        setFilters: () => {},
      }}
    >
      {children}
    </FilterContext.Provider>
  );

  const makeFir = (firId: string, lon: number, lat: number): FirFeature => ({
    type: 'Feature',
    properties: { fir_id: firId },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [lon - 2, lat - 2],
          [lon - 2, lat + 2],
          [lon + 2, lat + 2],
          [lon + 2, lat - 2],
          [lon - 2, lat - 2],
        ],
      ],
    },
  });
  const paris = makeFir(DEFAULT_FIR_ID, 2.5, 48.7);
  const marseille = makeFir('LFMM_MARSEILLE', 5.9, 42.8);

  const renderMap = (selected: FirFeature[], onZoomChange = vi.fn()) => (
    <FranceFilterProvider>
      <RegionalDashboardDeckMap
        cameraLeftInset={0}
        worldCountries={null}
        selectedCountryFeatures={[]}
        domesticFirs={{ type: 'FeatureCollection', features: [paris, marseille] }}
        internationalFirs={{ type: 'FeatureCollection', features: [] }}
        globalFirs={{ type: 'FeatureCollection', features: [paris, marseille] }}
        selectedFir={{ type: 'FeatureCollection', features: selected }}
        grid={null}
        onMapReady={vi.fn()}
        onZoomChange={onZoomChange}
        onFeatureClick={vi.fn()}
      />
    </FranceFilterProvider>
  );

  const europeTarget = () => {
    const width = Math.max(320, window.innerWidth);
    const height = Math.max(320, window.innerHeight * 0.85);
    return computeBoundsCameraTarget(
      DEFAULT_VIEW_BOUNDS,
      { width, height },
      Math.min(width, height) * DEFAULT_VIEW_PADDING_RATIO
    );
  };

  it('frames Europe and does not fly in to the default FIR', async () => {
    const onZoomChange = vi.fn();
    const { rerender } = render(renderMap([], onZoomChange));
    rerender(renderMap([paris], onZoomChange));
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    const expected = europeTarget();
    expect(expected).not.toBeNull();
    expect(mockDeck.props?.viewState).toMatchObject({
      longitude: expected!.longitude,
      latitude: expected!.latitude,
      zoom: expected!.zoom,
    });
    expect(mockDeck.props?.viewState.transitionDuration).toBeUndefined();
    expect(onZoomChange).toHaveBeenCalledWith(expected!.zoom);
  });

  it('flies to a FIR other than the default once one is selected', async () => {
    const { rerender } = render(renderMap([paris]));
    rerender(renderMap([marseille]));
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(mockDeck.props?.viewState.transitionDuration).toBe(1200);
    expect(mockDeck.props?.viewState.latitude).not.toBeCloseTo(europeTarget()!.latitude, 1);
  });
});
