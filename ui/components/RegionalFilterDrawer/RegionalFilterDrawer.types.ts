import type { CountryListStatus, CountryOption, GwpHorizon } from '../../utils/country_metadata';

/** Active country, year, and GWP horizon filter selections. */
export interface FilterState {
  /**
   * Selected country: its ISO alpha-2 code, or its display name for sentinel
   * territories (see `resolveCountryIdentifier`). Empty while no country is
   * known yet, i.e. until the country list has loaded and a default country
   * was chosen (see `resolveInitialCountry` in `dashboard_geo_utils`).
   */
  readonly country: string;
  readonly year: number;
  readonly gwp?: GwpHorizon;
}

/** Props for the `RegionalFilterControls` component. */
export interface RegionalFilterProps {
  readonly filters: FilterState;
  readonly onChange: (newFilters: FilterState) => void;
  readonly viewMode: RegionalMetricsViewMode;
  readonly onViewModeChange: (viewMode: RegionalMetricsViewMode) => void;
}

/** Whether the metrics panel displays country or FIR metrics. */
export type RegionalMetricsViewMode = 'country' | 'fir';

/** Props for `SearchableCountryPicker`. */
export interface SearchableCountryPickerProps {
  readonly selectedCountry: string;
  readonly countryList: readonly CountryOption[];
  readonly listStatus: CountryListStatus;
  readonly onSelect: (countryIso: string) => void;
}
