import { useState } from 'react';
import type { ReactNode } from 'react';

import type { RegionalMetricsViewMode } from '../../components/RegionalFilterDrawer/RegionalFilterDrawer.types';
import { ViewModeContext } from './ViewModeContext';

export const ViewModeProvider = ({ children }: { readonly children: ReactNode }) => {
  const [viewMode, setViewMode] = useState<RegionalMetricsViewMode>('fir');

  return (
    <ViewModeContext.Provider value={{ viewMode, setViewMode }}>
      {children}
    </ViewModeContext.Provider>
  );
};
