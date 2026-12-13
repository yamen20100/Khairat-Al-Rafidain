import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { FeedInventoryData } from '../types';
import {
  getFeedInventoryFromDb,
  listenToFeedInventory,
  saveFeedInventoryToDb,
  deleteFeedInventoryFromDb,
} from '../lib/db';

export interface FeedState {
  currentFeedInv: FeedInventoryData | null;
  isLoading: boolean;
  error: string | null;
  selectedMonthKey: string;

  // Actions
  fetchFeedInv: (monthKey?: string) => Promise<void>;
  subscribeToFeedInv: (monthKey: string, callback?: (data: FeedInventoryData | null) => void) => () => void;
  saveFeedInv: (data: FeedInventoryData, monthKey?: string) => Promise<boolean>;
  deleteFeedInv: (monthKey: string) => Promise<boolean>;
  setSelectedMonthKey: (monthKey: string) => void;
  setError: (error: string | null) => void;
}

export const useFeedStore = create<FeedState>()(
  devtools((set, get) => ({
    currentFeedInv: null,
    isLoading: false,
    error: null,
    selectedMonthKey: new Date().toISOString().slice(0, 7), // e.g. "2026-07"

    fetchFeedInv: async (monthKey?: string) => {
      const targetKey = monthKey || get().selectedMonthKey;
      set({ isLoading: true, error: null });
      try {
        const data = await getFeedInventoryFromDb(targetKey);
        set({ currentFeedInv: data, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'خطأ في جلب بيانات العلف',
          isLoading: false,
        });
      }
    },

    subscribeToFeedInv: (monthKey: string, callback?: (data: FeedInventoryData | null) => void) => {
      return listenToFeedInventory(monthKey, (data) => {
        set({ currentFeedInv: data });
        if (callback) callback(data);
      });
    },

    saveFeedInv: async (data: FeedInventoryData, monthKey?: string) => {
      set({ isLoading: true, error: null });
      try {
        await saveFeedInventoryToDb(data, monthKey);
        set({ currentFeedInv: data, isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل حفظ بيانات العلف',
          isLoading: false,
        });
        return false;
      }
    },

    deleteFeedInv: async (monthKey: string) => {
      set({ isLoading: true, error: null });
      try {
        await deleteFeedInventoryFromDb(monthKey);
        if (get().selectedMonthKey === monthKey) {
          set({ currentFeedInv: null });
        }
        set({ isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل حذف بيانات العلف',
          isLoading: false,
        });
        return false;
      }
    },

    setSelectedMonthKey: (monthKey: string) => set({ selectedMonthKey: monthKey }),

    setError: (error: string | null) => set({ error }),
  }))
);
