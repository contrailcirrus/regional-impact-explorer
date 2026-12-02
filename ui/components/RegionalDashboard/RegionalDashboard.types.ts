import type * as React from 'react';
import type { CountryRankingsPopupRequest } from '../CountryRankingsPopup/CountryRankingsPopup';

/** Props for `AppErrorBoundary`. */
export interface AppErrorBoundaryProps {
  readonly children: React.ReactNode;
}

/** Internal error state for `AppErrorBoundary`. */
export interface AppErrorBoundaryState {
  readonly hasError: boolean;
  readonly error: Error | null;
}

/** Props for `RegionalDashboardView`. */
export interface RegionalDashboardViewProps {
  /** Initially selected year; one of the years returned by `/years`. */
  readonly initialYear: number;
  readonly onOpenRankings: (request: CountryRankingsPopupRequest) => void;
}
