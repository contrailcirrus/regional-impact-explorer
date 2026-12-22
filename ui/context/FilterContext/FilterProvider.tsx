import { useState } from 'react';
import type { ReactNode } from 'react';

import { DEFAULT_COUNTRY } from '../../utils/dashboard_geo/dashboard_defaults';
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
    country: DEFAULT_COUNTRY,
    year: initialYear,
    gwp: 'GWP100',
  }));

  return (
    <FilterContext.Provider value={{ filters, setFilters }}>{children}</FilterContext.Provider>
  );
};
