import type { CountryListStatus, CountryOption, GwpHorizon } from '../../utils/country_metadata';
import type { PickerFirOption } from './utils/utils';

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
  readonly gwp: GwpHorizon;
}

/** Props for the `RegionalFilterControls` component. */
export interface RegionalFilterProps {
  readonly onChange: (newFilters: FilterState) => void;
  /** FIR highlighted in the picker while in FIR view. */
  readonly selectedFirId?: string | null;
  /** Called when a FIR is picked in FIR view, with its controlling country. */
  readonly onSelectFir?: (country: string, firId: string) => void;
}

/** Whether the metrics panel displays country or FIR metrics. */
export type RegionalMetricsViewMode = 'country' | 'fir';

/** Props for `SearchableCountryPicker`. */
export interface SearchableCountryPickerProps {
  readonly selectedCountry: string;
  readonly countryList: readonly CountryOption[];
  readonly listStatus: CountryListStatus;
  readonly onSelect: (countryIso: string) => void;
  readonly onOpen?: () => void;
  readonly onSearchCommit?: () => void;
  /**
   * When given, the menu lists each country's FIRs beneath it (FIR view).
   * Must be referentially stable between renders.
   */
  readonly firsForCountry?: (country: CountryOption) => readonly PickerFirOption[];
  readonly selectedFirId?: string | null;
  readonly onSelectFir?: (country: string, firId: string) => void;
}
