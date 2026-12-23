import { useState } from 'react';
import type { ReactNode } from 'react';

import { guessUserCountry } from '../../utils/country_metadata';

import type { FilterState } from '../../components/RegionalFilterDrawer/RegionalFilterDrawer.types';
import { FilterContext } from './FilterContext';

export const FilterProvider = ({
  initialYear,
  visitorCountry,
  children,
}: {
  readonly initialYear: number;
  /** The visitor's country from Cloudflare (`/geo`), if known. */
  readonly visitorCountry?: string | null;
  readonly children: ReactNode;
}) => {
  const [filters, setFilters] = useState<FilterState>(() => ({
    // The visitor's country from Cloudflare, else the browser locale's, if
    // any. RegionalDashboardView drops it (Europe view, nothing selected) if
    // the backend does not list it.
    country: visitorCountry || guessUserCountry() || '',
    year: initialYear,
    gwp: 'GWP100',
  }));

  return (
    <FilterContext.Provider value={{ filters, setFilters }}>{children}</FilterContext.Provider>
  );
};
