import { App as AntdApp } from 'antd';
import { useCallback } from 'react';

export type AppNotificationType = 'error' | 'info' | 'success' | 'warning';

export interface AppNotificationOptions {
  readonly key?: string;
  readonly title: string;
  readonly description: string;
  readonly type: AppNotificationType;
  readonly duration?: number;
}

export const useAppNotification = () => {
  const { notification } = AntdApp.useApp();

  return useCallback(
    ({ key, title, description, type, duration = 5 }: AppNotificationOptions) => {
      notification.open({
        key,
        title,
        description,
        type,
        duration,
        placement: 'topRight',
      });
    },
    [notification]
  );
};
