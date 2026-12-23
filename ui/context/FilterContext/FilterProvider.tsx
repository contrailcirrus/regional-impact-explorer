import { useState } from 'react';
import type { ReactNode } from 'react';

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
    // Nothing selected on load; see utils/dashboard_geo/dashboard_defaults.
    country: '',
    year: initialYear,
    gwp: 'GWP100',
  }));

  return (
    <FilterContext.Provider value={{ filters, setFilters }}>{children}</FilterContext.Provider>
  );
};
