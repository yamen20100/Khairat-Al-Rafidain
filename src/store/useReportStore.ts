import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { DailyJointData } from '../types';
import {
  getJointReportFromDb,
  listenToJointReport,
  saveJointReportToDb,
  deleteJointReportFromDb,
  listenToAllPoultryReports,
} from '../lib/db';

export interface ReportState {
  joint1: DailyJointData | null;
  joint2: DailyJointData | null;
  allReports: any[];
  isLoading: boolean;
  error: string | null;
  selectedDate: string;

  // Actions
  fetchJointReport: (date: string, farmId: "1" | "2") => Promise<void>;
  subscribeToJointReport: (date: string, farmId: "1" | "2", callback?: (data: DailyJointData | null) => void) => () => void;
  subscribeToAllReports: () => () => void;
  saveJointReport: (data: DailyJointData) => Promise<boolean>;
  deleteJointReport: (date: string, farmId: "1" | "2") => Promise<boolean>;
  setSelectedDate: (date: string) => void;
  setError: (error: string | null) => void;
}

export const useReportStore = create<ReportState>()(
  devtools((set, get) => ({
    joint1: null,
    joint2: null,
    allReports: [],
    isLoading: false,
    error: null,
    selectedDate: new Date().toISOString().split('T')[0],

    fetchJointReport: async (date: string, farmId: "1" | "2") => {
      set({ isLoading: true, error: null });
      try {
        const data = await getJointReportFromDb(date, farmId);
        if (farmId === "1") set({ joint1: data, isLoading: false });
        else set({ joint2: data, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'خطأ في جلب التقرير',
          isLoading: false,
        });
      }
    },

    subscribeToJointReport: (date: string, farmId: "1" | "2", callback?: (data: DailyJointData | null) => void) => {
      return listenToJointReport(date, farmId, (data) => {
        if (farmId === "1") set({ joint1: data });
        else set({ joint2: data });
        if (callback) callback(data);
      });
    },

    subscribeToAllReports: () => {
      return listenToAllPoultryReports((reports) => {
        set({ allReports: reports });
      });
    },

    saveJointReport: async (data: DailyJointData) => {
      set({ isLoading: true, error: null });
      try {
        await saveJointReportToDb(data);
        if (data.farmId === "1") set({ joint1: data, isLoading: false });
        else set({ joint2: data, isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل حفظ التقرير',
          isLoading: false,
        });
        return false;
      }
    },

    deleteJointReport: async (date: string, farmId: "1" | "2") => {
      set({ isLoading: true, error: null });
      try {
        await deleteJointReportFromDb(date, farmId);
        if (farmId === "1") set({ joint1: null, isLoading: false });
        else set({ joint2: null, isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل حذف التقرير',
          isLoading: false,
        });
        return false;
      }
    },

    setSelectedDate: (date: string) => set({ selectedDate: date }),

    setError: (error: string | null) => set({ error }),
  }))
);
