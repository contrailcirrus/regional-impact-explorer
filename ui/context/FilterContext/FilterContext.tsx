import { createContext } from 'react';
import type { Dispatch, SetStateAction } from 'react';

import type { FilterState } from '../../components/RegionalFilterDrawer/RegionalFilterDrawer.types';

export interface FilterContextValue {
  readonly filters: FilterState;
  readonly setFilters: Dispatch<SetStateAction<FilterState>>;
}

export const FilterContext = createContext<FilterContextValue | undefined>(undefined);
