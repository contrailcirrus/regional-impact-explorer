import { fireEvent, render, screen } from '@testing-library/react';

import { Modals } from '../../components/Modals/Modals';
import type { CountryRankingsModalRequest } from '../../components/Modals/CountryRankingsModal';
import type { YoYSeriesModalRequest } from '../../components/Modals/YoYSeriesModal';
import { useActiveModal, useModal } from '../../hooks/useModal';
import { ModalProvider } from './ModalProvider';

vi.mock('../../utils/country_metadata', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/country_metadata')>();
  return {
    ...actual,
    fetchRankingsFromBackend: vi.fn(() => new Promise<never>(() => undefined)),
    fetchTimeSeriesFromBackend: vi.fn(() => new Promise<never>(() => undefined)),
  };
});

const rankingsRequest: CountryRankingsModalRequest = {
  metricKey: 'metric',
  metricTitle: 'Rankings',
  selectedCountry: 'CH',
  year: 2025,
  onSelectCountry: vi.fn(),
};

const yoySeriesRequest: YoYSeriesModalRequest = {
  metricKey: 'metric',
  metricTitle: 'YoY series',
  year: 2025,
};

const ModalActions = () => {
  const { closeModal, openRankings, openYoYSeries } = useModal();

  return (
    <>
      <button type="button" onClick={() => openRankings(rankingsRequest)}>
        Open rankings
      </button>
      <button type="button" onClick={() => openYoYSeries(yoySeriesRequest)}>
        Open series
      </button>
      <button type="button" onClick={closeModal}>
        Close active modal
      </button>
    </>
  );
};

const ActiveModalDetails = () => {
  const activeModal = useActiveModal();

  return (
    <output data-testid="active-modal">
      {activeModal ? `${activeModal.type}: ${activeModal.request.metricTitle}` : 'none'}
    </output>
  );
};

const renderModalProvider = () =>
  render(
    <ModalProvider>
      <ModalActions />
      <ActiveModalDetails />
      <Modals />
    </ModalProvider>
  );

describe('ModalProvider', () => {
  it('opens and closes either modal', () => {
    renderModalProvider();

    fireEvent.click(screen.getByRole('button', { name: 'Open rankings' }));
    expect(screen.getByTestId('active-modal')).toHaveTextContent('rankings: Rankings');
    expect(document.querySelector('.mpw-modal-card--rankings')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close active modal' }));
    expect(screen.getByTestId('active-modal')).toHaveTextContent('none');
    expect(document.querySelector('.mpw-modal-card--rankings')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open series' }));
    expect(screen.getByTestId('active-modal')).toHaveTextContent('yoYSeries: YoY series');
    expect(document.querySelector('.mpw-modal-card--series')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close active modal' }));
    expect(screen.getByTestId('active-modal')).toHaveTextContent('none');
    expect(document.querySelector('.mpw-modal-card--series')).not.toBeInTheDocument();
  });

  it('replaces the active modal when another is opened', () => {
    renderModalProvider();

    fireEvent.click(screen.getByRole('button', { name: 'Open rankings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open series' }));

    expect(screen.getByTestId('active-modal')).toHaveTextContent('yoYSeries: YoY series');
    expect(document.querySelector('.mpw-modal-card--rankings')).not.toBeInTheDocument();
    expect(document.querySelector('.mpw-modal-card--series')).toBeInTheDocument();
  });
});
