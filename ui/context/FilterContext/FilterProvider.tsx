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
    country: guessUserCountry() ?? '',
    year: initialYear,
    gwp: 'GWP100',
  }));

  return (
    <FilterContext.Provider value={{ filters, setFilters }}>{children}</FilterContext.Provider>
  );
};
