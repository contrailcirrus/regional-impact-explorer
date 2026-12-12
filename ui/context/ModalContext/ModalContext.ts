import { createContext } from 'react';

import type { CountryRankingsModalRequest } from '../../components/Modals/CountryRankingsModal';
import type { YoYSeriesModalRequest } from '../../components/Modals/YoYSeriesModal';

export type ActiveModal =
  | { readonly type: 'rankings'; readonly request: CountryRankingsModalRequest }
  | { readonly type: 'yoYSeries'; readonly request: YoYSeriesModalRequest };

export interface ModalContextValue {
  readonly openRankings: (request: CountryRankingsModalRequest) => void;
  readonly openYoYSeries: (request: YoYSeriesModalRequest) => void;
  readonly closeModal: () => void;
}

export const ModalContext = createContext<ModalContextValue | undefined>(undefined);
export const ActiveModalContext = createContext<ActiveModal | null | undefined>(undefined);
