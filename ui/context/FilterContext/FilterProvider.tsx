import { useState } from 'react';
import type { ReactNode } from 'react';

import { guessUserCountry } from '../../utils/country_metadata';

import type { FilterState } from '../../components/RegionalFilterDrawer/RegionalFilterDrawer.types';
import { FilterContext } from './FilterContext';

export const FilterProvider = ({
  initialYear,
  children,
}: {
  readonly initialYear: number;
  readonly children: ReactNode;
}) => {
  const [filters, setFilters] = useState<FilterState>(() => ({
    // The browser locale's country, if any. RegionalDashboardView drops it
    // (Europe view, nothing selected) if the backend does not list it.
    country: guessUserCountry() ?? '',
    year: initialYear,
    gwp: 'GWP100',
  }));

  return (
    <FilterContext.Provider value={{ filters, setFilters }}>{children}</FilterContext.Provider>
  );
};
