import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { CountryRankingsPopup } from '../../components/Modals/CountryRankingsPopup/CountryRankingsPopup';
import type { CountryRankingsPopupRequest } from '../../components/Modals/CountryRankingsPopup/CountryRankingsPopup';
import { YoYSeriesPopup } from '../../components/Modals/YoYSeriesPopup/YoYSeriesPopup';
import type { YoYSeriesPopupRequest } from '../../components/Modals/YoYSeriesPopup/YoYSeriesPopup';
import { ModalContext } from './ModalContext';

type ActiveModal =
  | { readonly type: 'rankings'; readonly request: CountryRankingsPopupRequest }
  | { readonly type: 'yoYSeries'; readonly request: YoYSeriesPopupRequest };

export const ModalProvider = ({ children }: { readonly children: ReactNode }) => {
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);

  const openRankings = useCallback((request: CountryRankingsPopupRequest) => {
    setActiveModal({ type: 'rankings', request });
  }, []);

  const openYoYSeries = useCallback((request: YoYSeriesPopupRequest) => {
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
        <CountryRankingsPopup isOpen onClose={closeModal} {...activeModal.request} />
      )}
      {activeModal?.type === 'yoYSeries' && (
        <YoYSeriesPopup isOpen onClose={closeModal} {...activeModal.request} />
      )}
    </ModalContext.Provider>
  );
};
