import { App as AntdApp, ConfigProvider } from 'antd';
import { Modals } from '../Modals/Modals';
import { ModalProvider } from '../../context/ModalContext';
import '../Notification/Notification.scss';
import { PageMetadata } from '../PageMetadata';
import { RegionalDashboard } from '../RegionalDashboard';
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
  return (
    <ConfigProvider theme={customTheme}>
      <AntdApp notification={APP_NOTIFICATION_CONFIG}>
        <PageMetadata />
        <ModalProvider>
          <RegionalDashboard />
          <Modals />
        </ModalProvider>
      </AntdApp>
    </ConfigProvider>
  );
};
