import { createContext, useCallback, useState, type ReactNode } from 'react';
import { generateSafeId } from '../lib/validators';
import type { ToastNotification } from '../types';

export interface NotificationContextValue {
  notifications: ToastNotification[];
  recentHistory: ToastNotification[];
  notify: (type: ToastNotification['type'], title: string, message?: string) => void;
  dismiss: (id: string) => void;
  clearHistory: () => void;
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  const [recentHistory, setRecentHistory] = useState<ToastNotification[]>([]);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastNotification['type'], title: string, message?: string) => {
      const entry: ToastNotification = {
        id: generateSafeId('toast'),
        type,
        title,
        message,
        createdAt: Date.now(),
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 4));
      setRecentHistory((prev) => [entry, ...prev].slice(0, 12));

      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== entry.id));
      }, 4500);
    },
    []
  );

  const clearHistory = useCallback(() => {
    setRecentHistory([]);
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, recentHistory, notify, dismiss, clearHistory }}>
      {children}
    </NotificationContext.Provider>
  );
}
