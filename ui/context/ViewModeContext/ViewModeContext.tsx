import { createContext } from 'react';
import type { Dispatch, SetStateAction } from 'react';

import type { RegionalMetricsViewMode } from '../../components/RegionalFilterDrawer/RegionalFilterDrawer.types';

export interface ViewModeContextValue {
  readonly viewMode: RegionalMetricsViewMode;
  readonly setViewMode: Dispatch<SetStateAction<RegionalMetricsViewMode>>;
}

export const ViewModeContext = createContext<ViewModeContextValue | undefined>(undefined);
