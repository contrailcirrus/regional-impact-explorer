import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import type { ActiveModal } from './ModalContext';
import type { CountryRankingsModalRequest } from '../../components/Modals/CountryRankingsModal';
import type { YoYSeriesModalRequest } from '../../components/Modals/YoYSeriesModal';
import { ActiveModalContext, ModalContext } from './ModalContext';

export const ModalProvider = ({ children }: { readonly children: ReactNode }) => {
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);

  const openRankings = useCallback((request: CountryRankingsModalRequest) => {
    setActiveModal({ type: 'rankings', request });
  }, []);

  const openYoYSeries = useCallback((request: YoYSeriesModalRequest) => {
    setActiveModal({ type: 'yoYSeries', request });
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const value = useMemo(
    () => ({ openRankings, openYoYSeries, closeModal }),
    [closeModal, openRankings, openYoYSeries]
  );

  return (
    <ModalContext.Provider value={value}>
      <ActiveModalContext.Provider value={activeModal}>{children}</ActiveModalContext.Provider>
    </ModalContext.Provider>
  );
};
