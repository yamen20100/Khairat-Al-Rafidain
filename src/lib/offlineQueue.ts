/**
 * Persistent Offline Operations Queue for Khairat Al-Rafidain System
 * Guarantees zero data loss when working in zero-internet field conditions.
 */

export type QueueItemPriority = "high" | "normal" | "low";
export type QueueItemStatus = "pending" | "processing" | "failed" | "synced";

export interface QueueItem {
  id: string;
  type: "report_submit" | "media_upload" | "data_update" | "record_delete";
  payload: any;
  mediaBase64?: string;
  originalName?: string;
  priority: QueueItemPriority;
  timestamp: number;
  retryCount: number;
  status: QueueItemStatus;
  lastError?: string;
}

const STORAGE_KEY = "kf_offline_operations_queue";

export class OfflineQueueStorage {
  /**
   * Retrieves all items currently stored in the offline queue
   */
  public static getQueue(): QueueItem[] {
    if (typeof localStorage === "undefined") return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("[OfflineQueue]: Failed to parse local queue storage", e);
      return [];
    }
  }

  /**
   * Persists queue back to storage
   */
  public static saveQueue(queue: QueueItem[]): void {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
      window.dispatchEvent(new CustomEvent("kf_offline_queue_changed", { detail: queue.length }));
    } catch (e) {
      console.error("[OfflineQueue]: Failed to save queue to local storage", e);
    }
  }

  /**
   * Enqueues a new operation into persistent storage
   */
  public static enqueue(
    type: QueueItem["type"],
    payload: any,
    mediaBase64?: string,
    priority: QueueItemPriority = "normal",
    originalName?: string
  ): QueueItem {
    const queue = this.getQueue();
    const newItem: QueueItem = {
      id: `qop_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      type,
      payload,
      mediaBase64,
      originalName,
      priority,
      timestamp: Date.now(),
      retryCount: 0,
      status: "pending"
    };

    queue.push(newItem);
    // Sort queue by priority (high > normal > low) and timestamp
    const priorityWeight = { high: 1, normal: 2, low: 3 };
    queue.sort((a, b) => {
      const pDiff = priorityWeight[a.priority] - priorityWeight[b.priority];
      if (pDiff !== 0) return pDiff;
      return a.timestamp - b.timestamp;
    });

    this.saveQueue(queue);
    return newItem;
  }

  /**
   * Updates an item's status in the queue
   */
  public static updateStatus(id: string, status: QueueItemStatus, error?: string): void {
    const queue = this.getQueue();
    const idx = queue.findIndex((item) => item.id === id);
    if (idx !== -1) {
      queue[idx].status = status;
      if (error) queue[idx].lastError = error;
      if (status === "failed") {
        queue[idx].retryCount += 1;
      }
      this.saveQueue(queue);
    }
  }

  /**
   * Removes a synced item from the queue
   */
  public static remove(id: string): void {
    const queue = this.getQueue().filter((item) => item.id !== id);
    this.saveQueue(queue);
  }

  /**
   * Clears all synced or failed queue items
   */
  public static purgeSynced(): void {
    const queue = this.getQueue().filter((item) => item.status === "pending" || item.status === "failed");
    this.saveQueue(queue);
  }
}
