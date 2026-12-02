import { ConfigProvider } from 'antd';
import { useState } from 'react';

import { CountryRankingsPopup } from '../CountryRankingsPopup/CountryRankingsPopup';
import type { CountryRankingsPopupRequest } from '../CountryRankingsPopup/CountryRankingsPopup';
import { PageMetadata } from '../PageMetadata';
import { RegionalDashboard } from '../RegionalDashboard';
import { YoYSeriesPopup } from '../YoYSeriesPopup/YoYSeriesPopup';
import type { YoYSeriesPopupRequest } from '../YoYSeriesPopup/YoYSeriesPopup';
import { customTheme } from './customTheme';

export const App = () => {
  const [rankingsRequest, setRankingsRequest] = useState<CountryRankingsPopupRequest | null>(null);
  const [activeYoYSeries, setActiveYoYSeries] = useState<YoYSeriesPopupRequest | null>(null);

  return (
    <ConfigProvider theme={customTheme}>
      <PageMetadata />
      <RegionalDashboard
        onOpenRankings={setRankingsRequest}
        onOpenYoYSeries={setActiveYoYSeries}
      />
      {rankingsRequest && (
        <CountryRankingsPopup
          isOpen
          onClose={() => setRankingsRequest(null)}
          {...rankingsRequest}
        />
      )}
      {activeYoYSeries && (
        <YoYSeriesPopup
          isOpen
          onClose={() => setActiveYoYSeries(null)}
          {...activeYoYSeries}
        />
      )}
    </ConfigProvider>
  );
};
