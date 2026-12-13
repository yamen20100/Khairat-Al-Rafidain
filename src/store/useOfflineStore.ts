/**
 * Zustand Store for Offline Operations, Network Connection State, Queue Tracking & Drafts
 */

import { create } from "zustand";
import { OfflineQueueStorage, QueueItem } from "../lib/offlineQueue";
import { ConnectionState, networkDetector } from "../lib/networkStatus";

interface OfflineState {
  connectionState: ConnectionState;
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: number | null;
  drafts: Record<string, any>;

  // Actions
  setConnectionState: (state: ConnectionState) => void;
  refreshQueueCount: () => void;
  saveDraft: (formKey: string, draftData: any) => void;
  clearDraft: (formKey: string) => void;
  setSyncing: (isSyncing: boolean) => void;
  setLastSyncedAt: (timestamp: number) => void;
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  connectionState: typeof navigator !== "undefined" && navigator.onLine ? "online" : "offline",
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : false,
  isSyncing: false,
  pendingCount: typeof localStorage !== "undefined" ? OfflineQueueStorage.getQueue().filter(q => q.status !== "synced").length : 0,
  lastSyncedAt: null,
  drafts: {},

  setConnectionState: (connectionState) => {
    set({
      connectionState,
      isOnline: connectionState !== "offline"
    });
  },

  refreshQueueCount: () => {
    const queue = OfflineQueueStorage.getQueue();
    const pending = queue.filter((item) => item.status !== "synced").length;
    set({ pendingCount: pending });
  },

  saveDraft: (formKey, draftData) => {
    const drafts = { ...get().drafts, [formKey]: { data: draftData, updatedAt: Date.now() } };
    set({ drafts });
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(`kf_draft_${formKey}`, JSON.stringify(draftData));
      } catch (e) {}
    }
  },

  clearDraft: (formKey) => {
    const drafts = { ...get().drafts };
    delete drafts[formKey];
    set({ drafts });
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem(`kf_draft_${formKey}`);
      } catch (e) {}
    }
  },

  setSyncing: (isSyncing) => set({ isSyncing }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt })
}));

// Auto-register network listener
if (typeof window !== "undefined") {
  networkDetector.subscribe((status) => {
    useOfflineStore.getState().setConnectionState(status.state);
  });

  window.addEventListener("kf_offline_queue_changed", () => {
    useOfflineStore.getState().refreshQueueCount();
  });
}
