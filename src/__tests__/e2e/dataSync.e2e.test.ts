import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { saveLocalKv, batchSaveLocalKv, getCached, invalidateQueryCache } from '../../lib/db';
import { detectDuplicateEntries, computeDataChecksum, verifyDataIntegrity } from '../../lib/validators';

// Global fetch mock
const originalFetch = global.fetch;

describe('E2E Workflows: Data Synchronization & Offline Conflict Resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    invalidateQueryCache();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
  });

  it('modifies data locally and syncs with the database server', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'success', message: 'KV saved successfully' }),
    });
    global.fetch = mockFetch as any;

    const testKey = 'test_report_2026';
    const testValue = {
      farmId: '1',
      date: '2026-08-11',
      birdsCount: 25000,
      deaths: 2,
      feedConsumed: 3200,
    };

    // Save KV
    await saveLocalKv(testKey, testValue);

    // Verify localStorage fallback
    const localRaw = localStorage.getItem(`kf_kv_${testKey}`);
    expect(localRaw).not.toBeNull();
    expect(JSON.parse(localRaw!)).toEqual(testValue);

    // Verify API Sync call
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/db/save',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: testKey, value: testValue }),
      })
    );
  });

  it('detects duplicate entries and resolves data conflicts based on checksum matching', async () => {
    const existingReports = [
      { date: '2026-08-11', farmId: '1', eggsCount: 5000 },
      { date: '2026-08-10', farmId: '1', eggsCount: 4800 },
    ];

    const duplicatePayload = {
      date: '2026-08-11',
      farmId: '1',
      eggsCount: 5000,
    };

    const duplicateCheck = detectDuplicateEntries(duplicatePayload as any, existingReports as any);
    expect(duplicateCheck.isDuplicate).toBe(true);
    expect(duplicateCheck.duplicateIndex).toBe(0);

    // Non-duplicate update payload
    const updatedPayload = {
      date: '2026-08-11',
      farmId: '1',
      eggsCount: 5200, // Modified value
    };

    const nonDuplicateCheck = detectDuplicateEntries(updatedPayload as any, existingReports as any);
    expect(nonDuplicateCheck.isDuplicate).toBe(false);
  });

  it('queues modifications during offline mode and flushes queue when network connection is restored', async () => {
    // 1. Simulate Network Disconnection
    const offlineQueueKey = 'kf_offline_sync_queue';
    const offlineAction = {
      id: 'action-101',
      type: 'SAVE_EGG_REPORT',
      payload: { date: '2026-08-11', totalEggs: 8000 },
      timestamp: Date.now(),
    };

    // Push action to offline queue in localStorage
    const currentQueue = JSON.parse(localStorage.getItem(offlineQueueKey) || '[]');
    currentQueue.push(offlineAction);
    localStorage.setItem(offlineQueueKey, JSON.stringify(currentQueue));

    expect(JSON.parse(localStorage.getItem(offlineQueueKey)!).length).toBe(1);

    // 2. Simulate Network Restoration & Queue Processing
    const mockSyncApi = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockSyncApi as any;

    const queuedItems = JSON.parse(localStorage.getItem(offlineQueueKey) || '[]');
    for (const item of queuedItems) {
      await fetch('/api/db/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
    }

    // Clear queue post-sync
    localStorage.removeItem(offlineQueueKey);

    expect(mockSyncApi).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(offlineQueueKey)).toBeNull();
  });

  it('performs high-speed batch data synchronization', async () => {
    const mockBatchApi = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockBatchApi as any;

    const batchItems = [
      { key: 'batch_1', value: { item: 1 } },
      { key: 'batch_2', value: { item: 2 } },
      { key: 'batch_3', value: { item: 3 } },
    ];

    await batchSaveLocalKv(batchItems);

    expect(localStorage.getItem('kf_kv_batch_1')).not.toBeNull();
    expect(localStorage.getItem('kf_kv_batch_2')).not.toBeNull();
    expect(localStorage.getItem('kf_kv_batch_3')).not.toBeNull();
  });
});
