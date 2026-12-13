import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { safeStorage } from '../lib/storage';

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  timestamp: number;
}

export interface UIState {
  activeTab: string;
  isDarkMode: boolean;
  sidebarOpen: boolean;
  syncAudioEnabled: boolean;
  unreadCounts: {
    egg: number;
    joint1: number;
    joint2: number;
    feed: number;
    portals: number;
  };
  notifications: ToastNotification[];
  brightness: number;

  // Actions
  setActiveTab: (tab: string) => void;
  toggleDarkMode: () => void;
  toggleSidebar: () => void;
  setSyncAudioEnabled: (enabled: boolean) => void;
  setBrightness: (val: number) => void;
  incrementUnread: (category: keyof UIState['unreadCounts']) => void;
  clearUnread: (category: keyof UIState['unreadCounts']) => void;
  addNotification: (type: ToastNotification['type'], message: string) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

export const useUIStore = create<UIState>()(
  devtools((set, get) => ({
    activeTab: 'dashboard',
    isDarkMode: safeStorage.getItem('kf_is_dark_mode') !== 'false',
    sidebarOpen: true,
    syncAudioEnabled: safeStorage.getItem('kf_sync_audio_enabled') !== 'false',
    unreadCounts: {
      egg: 0,
      joint1: 0,
      joint2: 0,
      feed: 0,
      portals: 0,
    },
    notifications: [],
    brightness: typeof window !== 'undefined' ? (parseInt(safeStorage.getItem('kf_app_brightness') || '100', 10) || 100) : 100,

    setActiveTab: (tab: string) => set({ activeTab: tab }),

    toggleDarkMode: () =>
      set((state) => {
        const nextMode = !state.isDarkMode;
        safeStorage.setItem('kf_is_dark_mode', nextMode ? 'true' : 'false');
        if (typeof document !== 'undefined') {
          if (nextMode) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
        return { isDarkMode: nextMode };
      }),

    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

    setSyncAudioEnabled: (enabled: boolean) => {
      safeStorage.setItem('kf_sync_audio_enabled', enabled ? 'true' : 'false');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('audio-setting-changed', { detail: { enabled } }));
      }
      set({ syncAudioEnabled: enabled });
    },

    setBrightness: (val: number) => {
      const clamped = Math.max(30, Math.min(120, val));
      safeStorage.setItem('kf_app_brightness', clamped.toString());
      if (typeof document !== 'undefined') {
        document.documentElement.style.filter = clamped === 100 ? '' : `brightness(${clamped}%)`;
      }
      set({ brightness: clamped });
    },

    incrementUnread: (category) =>
      set((state) => ({
        unreadCounts: {
          ...state.unreadCounts,
          [category]: state.unreadCounts[category] + 1,
        },
      })),

    clearUnread: (category) =>
      set((state) => ({
        unreadCounts: {
          ...state.unreadCounts,
          [category]: 0,
        },
      })),

    addNotification: (type, message) => {
      const id = Date.now().toString();
      const notification: ToastNotification = { id, type, message, timestamp: Date.now() };
      set((state) => ({
        notifications: [...state.notifications, notification],
      }));
      setTimeout(() => {
        get().removeNotification(id);
      }, 5000);
    },

    removeNotification: (id) =>
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      })),

    clearNotifications: () => set({ notifications: [] }),
  }))
);
