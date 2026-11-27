import { installBrowserGlobalStubs, restoreBrowserGlobals } from '../../tests/test_browser_globals';

// Load browser global stubs above before importing modules under test.
import 'jasmine';
import { clearCountryDataCache, FirRecord, getCountryMetrics } from '../../utils/country_metadata';
import {
  computeChipWidth,
  computeDropdownWidth,
  computeFirIndex,
  getFirTypeDescription,
  hasDisplayValue,
  parseRankWithZeroDenominator,
  resetTextMeasureCacheForTesting,
  resolveSettledLoadingState,
} from './MetricsPanelWidgets';

describe('MetricsPanelWidgets', () => {
  beforeAll(() => {
    installBrowserGlobalStubs({ react: true, antd: true });
  });

  afterAll(() => {
    restoreBrowserGlobals();
  });

  afterEach(() => {
    clearCountryDataCache();
  });

  describe('hasDisplayValue', () => {
    it('identifies displayable metric values vs empty or N/A placeholders', () => {
      expect(hasDisplayValue('12.3 Mt CO₂e')).toBeTrue();
      expect(hasDisplayValue(undefined)).toBeFalse();
      expect(hasDisplayValue('')).toBeFalse();
      expect(hasDisplayValue('N/A')).toBeFalse();
    });
  });

  describe('computeFirIndex', () => {
    const mockFirRecords = [
      {
        firId: 'PAZA_ANCHORAGE_OCEANIC',
        firIcao: 'PAZA',
        firName: 'ANCHORAGE OCEANIC',
        type: 'international',
      },
      {
        firId: 'KZAK_OAKLAND_OCEANIC_EAST',
        firIcao: 'KZAK',
        firName: 'OAKLAND OCEANIC EAST',
        type: 'international',
      },
      {
        firId: 'KZAK_OAKLAND_OCEANIC_WEST',
        firIcao: 'KZAK',
        firName: 'OAKLAND OCEANIC WEST',
        type: 'international',
      },
      {
        firId: 'KZNY_NEW_YORK_OCEANIC',
        firIcao: 'KZNY',
        firName: 'NEW YORK OCEANIC',
        type: 'international',
      },
      {
        firId: 'PAZA_ANCHORAGE_CONTINENTAL',
        firIcao: 'PAZA',
        firName: 'ANCHORAGE CONTINENTAL',
        type: 'domestic',
      },
    ];

    it('resolves multi-sector FIRs sharing an ICAO code strictly by firId (case-insensitive)', () => {
      expect(computeFirIndex(mockFirRecords, 0, 'KZAK_OAKLAND_OCEANIC_WEST')).toBe(2);
      expect(computeFirIndex(mockFirRecords, 0, 'kzak_oakland_oceanic_west')).toBe(2);
      expect(computeFirIndex(mockFirRecords, 0, 'KZAK_OAKLAND_OCEANIC_EAST')).toBe(1);
    });

    it('resolves PAZA Oceanic vs Continental strictly by firId', () => {
      expect(computeFirIndex(mockFirRecords, 4, 'PAZA_ANCHORAGE_OCEANIC')).toBe(0);
      expect(computeFirIndex(mockFirRecords, 0, 'PAZA_ANCHORAGE_CONTINENTAL')).toBe(4);
    });

    it('resolves to matching firId index when selectedFirId changes externally', () => {
      expect(computeFirIndex(mockFirRecords, 2, 'KZNY_NEW_YORK_OCEANIC')).toBe(3);
    });

    it('handles empty records or null selectedFirId gracefully', () => {
      expect(computeFirIndex([], 0, 'KZAK_OAKLAND_OCEANIC_WEST')).toBe(0);
      expect(computeFirIndex(undefined, 0, 'KZAK_OAKLAND_OCEANIC_WEST')).toBe(0);
      expect(computeFirIndex(mockFirRecords, 3, null)).toBe(3);
      expect(computeFirIndex(mockFirRecords, 3, undefined)).toBe(3);
    });

    it('clamps out-of-bounds selectedFirIdx safely', () => {
      expect(computeFirIndex(mockFirRecords, 99, null)).toBe(0);
    });
  });

  describe('computeChipWidth and computeDropdownWidth', () => {
    let installedMockDocument = false;

    beforeEach(() => {
      resetTextMeasureCacheForTesting();
      if (typeof document === 'undefined') {
        installedMockDocument = true;
        (globalThis as unknown as Record<string, unknown>)['document'] = {
          createElement: () => null,
        };
      }
    });

    afterEach(() => {
      resetTextMeasureCacheForTesting();
      if (installedMockDocument) {
        delete (globalThis as unknown as Record<string, unknown>)['document'];
        installedMockDocument = false;
      }
    });

    it('measures with a canvas 2D context when available and caches by text', () => {
      const measureText = jasmine.createSpy('measureText').and.returnValue({ width: 100 });
      spyOn(document, 'createElement').and.returnValue({
        getContext: () => ({ font: '', measureText }),
      } as unknown as HTMLElement);

      expect(computeDropdownWidth(3)).toBe(Math.ceil(100 * 1.05 + 66));
      expect(computeDropdownWidth(3)).toBe(Math.ceil(100 * 1.05 + 66));
      expect(measureText).toHaveBeenCalledTimes(1);
    });

    it('re-measures after resetTextMeasureCacheForTesting', () => {
      const measureText = jasmine
        .createSpy('measureText')
        .and.returnValues({ width: 100 }, { width: 200 });
      spyOn(document, 'createElement').and.returnValue({
        getContext: () => ({ font: '', measureText }),
      } as unknown as HTMLElement);
      expect(computeDropdownWidth(3)).toBe(Math.ceil(100 * 1.05 + 66));

      resetTextMeasureCacheForTesting();

      expect(computeDropdownWidth(3)).toBe(Math.ceil(200 * 1.05 + 66));
    });

    it('computes chip width including safety margin for text and percentage', () => {
      const baseFir: FirRecord = {
        firId: 'PAZA_ANCHORAGE_CONTINENTAL',
        firName: 'ANCHORAGE CONTINENTAL',
        firIcao: 'PAZA',
        type: 'domestic',
        areaSqKm: 1000,
        co2eTonnes: 1000,
        meanRfMwPerSqM: 1.5,
      };
      const fir: FirRecord = {
        ...baseFir,
        percentOfFirTotal: '23%',
      };
      const widthWithPct = computeChipWidth(fir, 0);
      const widthNoPct = computeChipWidth(baseFir, 0);
      expect(widthWithPct).toBeGreaterThan(widthNoPct);
      expect(widthWithPct).toBeGreaterThan(50);
    });

    it('computes dropdown width with safety margin', () => {
      const dropdownWidth = computeDropdownWidth(16);
      expect(dropdownWidth).toBe(177);
      expect(dropdownWidth).toBeGreaterThan(computeDropdownWidth(2));
    });
  });

  describe('resolveSettledLoadingState', () => {
    it('returns raw CountryData unchanged when fetchSettled is false', () => {
      const raw = getCountryMetrics('United States', 2025);
      expect(raw.isLoading).toBeTrue();
      expect(raw.aboveCountryHero.absoluteValue).toBe('N/A');
      const unfinalized = resolveSettledLoadingState(raw, false);
      expect(unfinalized).toBe(raw);
      expect(unfinalized.isLoading).toBeTrue();
      expect(unfinalized.aboveCountryHero.absoluteValue).toBe('N/A');
      expect(unfinalized.totalFirCount).toBeNull();
    });

    it('clears isLoading while preserving N/A defaults when fetchSettled is true', () => {
      const raw = getCountryMetrics('United States', 2025);
      const finalized = resolveSettledLoadingState(raw, true);
      expect(finalized.isLoading).toBeFalse();
      expect(finalized.aboveCountryHero.absoluteValue).toBe('N/A');
      expect(finalized.impactDensity).toBe('N/A');
      expect(finalized.aboveCountryHero.perCapitaValue).toBe('N/A');
      expect(finalized.aboveCountryHero.nationalGhgComparison).toBe('N/A');
      expect(finalized.outgoingHero.absoluteValue).toBe('N/A');
      expect(finalized.firTotalHero.absoluteValue).toBe('N/A');
      // No roster size is invented when the totals never loaded.
      expect(finalized.totalFirCount).toBeNull();
      expect(finalized.totalCountryCount).toBeNull();
    });
  });

  describe('parseRankWithZeroDenominator', () => {
    it('extracts prefix and suffix when rank denominator is 0', () => {
      expect(parseRankWithZeroDenominator('#12 / 0 global FIRs')).toEqual({
        prefix: '#12 / ',
        suffix: ' global FIRs',
      });
      expect(parseRankWithZeroDenominator('#5 / 0 countries')).toEqual({
        prefix: '#5 / ',
        suffix: ' countries',
      });
      expect(parseRankWithZeroDenominator('#1 / 0')).toEqual({
        prefix: '#1 / ',
        suffix: '',
      });
    });

    it('returns null when rank denominator is non-zero or string is not a rank', () => {
      expect(parseRankWithZeroDenominator('#12 / 40 global FIRs')).toBeNull();
      expect(parseRankWithZeroDenominator('#10 / 200 countries')).toBeNull();
      expect(parseRankWithZeroDenominator('Loading...')).toBeNull();
      expect(parseRankWithZeroDenominator('N/A')).toBeNull();
    });
  });

  describe('getFirTypeDescription', () => {
    it('returns domestic and international info modal descriptions', () => {
      expect(getFirTypeDescription('domestic')).toBe('FIR over the country.');
      expect(getFirTypeDescription('DOMESTIC')).toBe('FIR over the country.');
      expect(getFirTypeDescription('international')).toBe('FIR over international waters.');
      expect(getFirTypeDescription('INTERNATIONAL')).toBe('FIR over international waters.');
    });
  });
});
