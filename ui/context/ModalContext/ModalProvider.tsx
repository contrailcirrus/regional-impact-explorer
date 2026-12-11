import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { CountryRankingsModal } from '../../components/Modals/CountryRankingsModal/CountryRankingsModal';
import type { CountryRankingsModalRequest } from '../../components/Modals/CountryRankingsModal/CountryRankingsModal';
import { YoYSeriesModal } from '../../components/Modals/YoYSeriesModal/YoYSeriesModal';
import type { YoYSeriesModalRequest } from '../../components/Modals/YoYSeriesModal/YoYSeriesModal';
import { ModalContext } from './ModalContext';

type ActiveModal =
  | { readonly type: 'rankings'; readonly request: CountryRankingsModalRequest }
  | { readonly type: 'yoYSeries'; readonly request: YoYSeriesModalRequest };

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

  const value = useMemo(() => ({ openRankings, openYoYSeries }), [openRankings, openYoYSeries]);

  return (
    <ModalContext.Provider value={value}>
      {children}
      {activeModal?.type === 'rankings' && (
        <CountryRankingsModal isOpen onClose={closeModal} {...activeModal.request} />
      )}
      {activeModal?.type === 'yoYSeries' && (
        <YoYSeriesModal isOpen onClose={closeModal} {...activeModal.request} />
      )}
    </ModalContext.Provider>
  );
};
