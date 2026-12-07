import { App as AntdApp, ConfigProvider } from 'antd';
import { useState } from 'react';

import { CountryRankingsPopup } from '../CountryRankingsPopup/CountryRankingsPopup';
import type { CountryRankingsPopupRequest } from '../CountryRankingsPopup/CountryRankingsPopup';
import '../Notification/Notification.scss';
import { PageMetadata } from '../PageMetadata';
import { RegionalDashboard } from '../RegionalDashboard';
import { YoYSeriesPopup } from '../YoYSeriesPopup/YoYSeriesPopup';
import type { YoYSeriesPopupRequest } from '../YoYSeriesPopup/YoYSeriesPopup';
import { customTheme } from './customTheme';

const APP_NOTIFICATION_CONFIG = {
  classNames: { list: 'app-notification-list' },
  styles: {
    root: {
      backgroundColor: 'rgb(var(--color-bg-light-rgb) / 1)',
      border: '1px solid var(--color-border-primary)',
    },
  },
};

export const App = () => {
  const [rankingsRequest, setRankingsRequest] = useState<CountryRankingsPopupRequest | null>(null);
  const [activeYoYSeries, setActiveYoYSeries] = useState<YoYSeriesPopupRequest | null>(null);

  return (
    <ConfigProvider theme={customTheme}>
      <AntdApp notification={APP_NOTIFICATION_CONFIG}>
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
      </AntdApp>
    </ConfigProvider>
  );
};
