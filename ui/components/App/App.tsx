import { ConfigProvider } from 'antd';

import { PageMetadata } from '../PageMetadata';
import { RegionalDashboard } from '../RegionalDashboard';
import { customTheme } from './customTheme';

export const App = () => {
  return (
    <ConfigProvider theme={customTheme}>
      <PageMetadata />

      <RegionalDashboard />
    </ConfigProvider>
  );
};
