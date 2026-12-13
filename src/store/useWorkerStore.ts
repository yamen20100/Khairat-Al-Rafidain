import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { WorkerSubmission } from '../types';
import {
  listenToWorkerInstruction,
  saveWorkerInstruction,
  listenToSosEmergencyFromDb,
  triggerSosEmergencyToDb,
} from '../lib/db';

export interface WorkerState {
  activeRole: 'egg_worker' | 'poultry_worker' | 'feed_worker' | 'none';
  workerInstructions: Record<string, string>;
  activeSos: any | null;
  submissions: WorkerSubmission[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setActiveRole: (role: 'egg_worker' | 'poultry_worker' | 'feed_worker' | 'none') => void;
  subscribeToInstructions: (role: string) => () => void;
  sendInstruction: (role: string, message: string) => Promise<boolean>;
  subscribeToSos: () => () => void;
  triggerSos: (sosData: any) => Promise<boolean>;
  setError: (error: string | null) => void;
}

export const useWorkerStore = create<WorkerState>()(
  devtools((set, get) => ({
    activeRole: 'none',
    workerInstructions: {},
    activeSos: null,
    submissions: [],
    isLoading: false,
    error: null,

    setActiveRole: (role) => set({ activeRole: role }),

    subscribeToInstructions: (role: string) => {
      return listenToWorkerInstruction(role, (msg) => {
        set((state) => ({
          workerInstructions: {
            ...state.workerInstructions,
            [role]: msg,
          },
        }));
      });
    },

    sendInstruction: async (role: string, message: string) => {
      set({ isLoading: true, error: null });
      try {
        await saveWorkerInstruction(role, message);
        set((state) => ({
          workerInstructions: {
            ...state.workerInstructions,
            [role]: message,
          },
          isLoading: false,
        }));
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل ارسال التوجيه',
          isLoading: false,
        });
        return false;
      }
    },

    subscribeToSos: () => {
      return listenToSosEmergencyFromDb((sosData) => {
        set({ activeSos: sosData });
      });
    },

    triggerSos: async (sosData: any) => {
      set({ isLoading: true, error: null });
      try {
        await triggerSosEmergencyToDb(sosData);
        set({ activeSos: sosData, isLoading: false });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'فشل إرسال إنذار الطوارئ',
          isLoading: false,
        });
        return false;
      }
    },

    setError: (error: string | null) => set({ error }),
  }))
);
