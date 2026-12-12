import { useContext } from 'react';

import { ActiveModalContext, ModalContext } from '../context/ModalContext';

export const useModal = () => {
  const context = useContext(ModalContext);
  if (context === undefined) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};

export const useActiveModal = () => {
  const activeModal = useContext(ActiveModalContext);
  if (activeModal === undefined) {
    throw new Error('useActiveModal must be used within a ModalProvider');
  }
  return activeModal;
};
