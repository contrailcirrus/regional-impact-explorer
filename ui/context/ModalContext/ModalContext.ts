import { createContext } from 'react';

import type { CountryRankingsModalRequest } from '../../components/Modals/CountryRankingsModal/CountryRankingsModal';
import type { YoYSeriesModalRequest } from '../../components/Modals/YoYSeriesModal/YoYSeriesModal';

export interface ModalContextValue {
  readonly openRankings: (request: CountryRankingsModalRequest) => void;
  readonly openYoYSeries: (request: YoYSeriesModalRequest) => void;
}

export const ModalContext = createContext<ModalContextValue | undefined>(undefined);
