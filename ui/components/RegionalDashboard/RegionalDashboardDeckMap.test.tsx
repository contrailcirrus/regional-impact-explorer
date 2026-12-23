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
  type CameraFitOptions,
} from '../../utils/dashboard_geo/dashboard_camera_utils';
import {
  DEFAULT_VIEW_BOUNDS,
  DEFAULT_VIEW_PADDING_RATIO,
  INITIAL_FRAMING_MAX_LATITUDE,
  INITIAL_FRAMING_MIN_SPAN_DEGREES,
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
          holdInitialFraming={false}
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
          holdInitialFraming={false}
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
          holdInitialFraming={false}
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
          holdInitialFraming={false}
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
      holdInitialFraming: false,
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

describe('RegionalDashboardDeckMap initial framing', () => {
  const CountryFilterProvider = ({ country, children }: PropsWithChildren<{ country: string }>) => (
    <FilterContext.Provider
      value={{ filters: { country, year: 2025, gwp: 'GWP100' }, setFilters: () => {} }}
    >
      {children}
    </FilterContext.Provider>
  );

  const makeFir = (
    firId: string,
    [west, south]: [number, number],
    [east, north]: [number, number]
  ): FirFeature => ({
    type: 'Feature',
    properties: { fir_id: firId, type: 'domestic' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [west, south],
          [west, north],
          [east, north],
          [east, south],
          [west, south],
        ],
      ],
    },
  });
  // Two FIRs of one country, far enough apart that framing both differs
  // clearly from framing either one.
  const westFir = makeFir('KZLA', [-125, 30], [-110, 40]);
  const eastFir = makeFir('KZNY', [-80, 35], [-65, 45]);
  const polarFir = makeFir('CZEG', [-140, 60], [-100, 90]);
  const collection = (features: FirFeature[]) => ({
    type: 'FeatureCollection' as const,
    features,
  });

  const renderMap = ({
    country = '',
    domestic = [] as FirFeature[],
    selected = [] as FirFeature[],
    hold = true,
    onZoomChange = vi.fn(),
  }) => (
    <CountryFilterProvider country={country}>
      <RegionalDashboardDeckMap
        cameraLeftInset={0}
        worldCountries={null}
        selectedCountryFeatures={[]}
        domesticFirs={collection(domestic)}
        internationalFirs={collection([])}
        globalFirs={collection(domestic)}
        selectedFir={collection(selected)}
        holdInitialFraming={hold}
        grid={null}
        onMapReady={vi.fn()}
        onZoomChange={onZoomChange}
        onFeatureClick={vi.fn()}
      />
    </CountryFilterProvider>
  );

  const viewport = () => {
    const width = Math.max(320, window.innerWidth);
    const height = Math.max(320, window.innerHeight * 0.85);
    return { width, height };
  };
  const europeTarget = () => {
    const size = viewport();
    return computeBoundsCameraTarget(
      DEFAULT_VIEW_BOUNDS,
      size,
      Math.min(size.width, size.height) * DEFAULT_VIEW_PADDING_RATIO
    );
  };
  const firTarget = (features: FirFeature[], fitOptions?: CameraFitOptions) => {
    const size = viewport();
    return computeCameraTarget(
      features,
      size,
      Math.min(size.width, size.height) * 0.15,
      0,
      fitOptions
    );
  };
  const initialFit: CameraFitOptions = {
    maxAbsLatitude: INITIAL_FRAMING_MAX_LATITUDE,
    minSpanDegrees: INITIAL_FRAMING_MIN_SPAN_DEGREES,
  };
  const nextFrame = () =>
    act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

  it('stays on Europe and reports its zoom when no country is known', async () => {
    const onZoomChange = vi.fn();
    render(renderMap({ onZoomChange }));
    await nextFrame();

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

  it("frames all the country's domestic FIRs, not the selected one", async () => {
    render(renderMap({ country: 'US', domestic: [westFir, eastFir], selected: [eastFir] }));
    await nextFrame();

    const expected = firTarget([westFir, eastFir], initialFit);
    expect(expected).not.toBeNull();
    expect(mockDeck.props?.viewState).toMatchObject({
      longitude: expected!.longitude,
      latitude: expected!.latitude,
      zoom: expected!.zoom,
    });
    expect(mockDeck.props?.viewState.longitude).not.toBeCloseTo(firTarget([eastFir])!.longitude, 0);
  });

  it('caps the frame in latitude for FIRs that reach a pole', async () => {
    render(renderMap({ country: 'CA', domestic: [polarFir] }));
    await nextFrame();

    const capped = firTarget([polarFir], initialFit);
    const uncapped = firTarget([polarFir]);
    expect(capped).not.toBeNull();
    expect(mockDeck.props?.viewState.latitude).toBeCloseTo(capped!.latitude, 6);
    // The cap keeps the view zoomed in on the country rather than the world.
    expect(capped!.zoom).toBeGreaterThan(uncapped?.zoom ?? 0);
  });

  it("frames a small country's FIR no closer than France's FIRs", async () => {
    const swissFir = makeFir('LSAS', [6, 45.8], [10.5, 47.9]);
    const franceFirs = [makeFir('LFXX', [-8, 39], [9.8, 51.1])];
    render(renderMap({ country: 'CH', domestic: [swissFir] }));
    await nextFrame();

    const shown = mockDeck.props!.viewState;
    // Centred on Switzerland, at about France's zoom rather than close in.
    expect(shown.longitude).toBeCloseTo(8.25, 0);
    expect(shown.zoom).toBeCloseTo(firTarget(franceFirs, initialFit)!.zoom, 0);
    expect(shown.zoom).toBeLessThan(firTarget([swissFir])!.zoom - 1);
  });

  it('flies to the selected FIR once the user has picked one', async () => {
    const { rerender } = render(
      renderMap({ country: 'US', domestic: [westFir, eastFir], selected: [eastFir] })
    );
    await nextFrame();
    rerender(
      renderMap({ country: 'US', domestic: [westFir, eastFir], selected: [westFir], hold: false })
    );
    await nextFrame();

    const expected = firTarget([westFir]);
    expect(mockDeck.props?.viewState).toMatchObject({
      longitude: expected!.longitude,
      latitude: expected!.latitude,
      transitionDuration: 1200,
    });
  });
});
