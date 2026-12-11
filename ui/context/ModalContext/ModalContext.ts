import { createContext } from 'react';

import type { CountryRankingsPopupRequest } from '../../components/Modals/CountryRankingsPopup/CountryRankingsPopup';
import type { YoYSeriesPopupRequest } from '../../components/Modals/YoYSeriesPopup/YoYSeriesPopup';

export interface ModalContextValue {
  readonly openRankings: (request: CountryRankingsPopupRequest) => void;
  readonly openYoYSeries: (request: YoYSeriesPopupRequest) => void;
}

export const ModalContext = createContext<ModalContextValue | undefined>(undefined);
