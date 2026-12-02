import { ConfigProvider } from 'antd';
import { useState } from 'react';

import { CountryRankingsPopup } from '../CountryRankingsPopup/CountryRankingsPopup';
import type { CountryRankingsPopupRequest } from '../CountryRankingsPopup/CountryRankingsPopup';
import { PageMetadata } from '../PageMetadata';
import { RegionalDashboard } from '../RegionalDashboard';
import { customTheme } from './customTheme';

export const App = () => {
  const [rankingsRequest, setRankingsRequest] = useState<CountryRankingsPopupRequest | null>(null);

  return (
    <ConfigProvider theme={customTheme}>
      <PageMetadata />
      <RegionalDashboard onOpenRankings={setRankingsRequest} />
      {rankingsRequest && (
        <CountryRankingsPopup
          isOpen
          onClose={() => setRankingsRequest(null)}
          {...rankingsRequest}
        />
      )}
    </ConfigProvider>
  );
};
