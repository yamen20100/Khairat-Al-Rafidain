import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { EggSortingData } from '../types';
import {
  getEggSortingFromDb,
  listenToEggSorting,
  saveEggSortingToDb,
  deleteEggSortingFromDb,
} from '../lib/db';

export interface EggState {
  currentEggData: EggSortingData | null;
  eggsList: EggSortingData[];
  isLoading: boolean;
  error: string | null;
  selectedDate: string;

  // Actions
  fetchEggData: (date?: string) => Promise<void>;
  subscribeToEggData: (date: string, callback?: (data: EggSortingData | null) => void) => () => void;
  saveEggData: (data: EggSortingData) => Promise<boolean>;
  deleteEggData: (date: string) => Promise<boolean>;
  setSelectedDate: (date: string) => void;
  setError: (error: string | null) => void;
}

export const useEggStore = create<EggState>()(
  devtools((set, get) => ({
    currentEggData: null,
    eggsList: [],
    isLoading: false,
    error: null,
    selectedDate: new Date().toISOString().split('T')[0],

    fetchEggData: async (date?: string) => {
      const targetDate = date || get().selectedDate;
      set({ isLoading: true, error: null });
      try {
        const data = await getEggSortingFromDb(targetDate);
        set({ currentEggData: data, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'خطأ في جلب بيانات البيض',
          isLoading: false,
        });
      }
    },

    subscribeToEggData: (date: string, callback?: (data: EggSortingData | null) => void) => {
      return listenToEggSorting(date, (updatedData) => {
        set({ currentEggData: updatedData });
        if (callback) callback(updatedData);
      });
    },

    saveEggData: async (data: EggSortingData) => {
      set({ isLoading: true, error: null });
      try {
        await saveEggSortingToDb(data);
        set({ currentEggData: data, isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل حفظ بيانات البيض',
          isLoading: false,
        });
        return false;
      }
    },

    deleteEggData: async (date: string) => {
      set({ isLoading: true, error: null });
      try {
        await deleteEggSortingFromDb(date);
        if (get().selectedDate === date) {
          set({ currentEggData: null });
        }
        set({ isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل حذف بيانات البيض',
          isLoading: false,
        });
        return false;
      }
    },

    setSelectedDate: (date: string) => set({ selectedDate: date }),

    setError: (error: string | null) => set({ error }),
  }))
);
