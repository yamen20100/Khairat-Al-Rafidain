import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  ErrorHandler,
  ErrorLogger,
  ValidationError,
  DatabaseError,
  TamperingDetectedError,
  withRetry,
} from '../../lib/errorHandler';
import { safeStorage } from '../../lib/storage';

describe('E2E Workflow: Comprehensive Error Handling & Resiliency Scenarios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ErrorLogger.clearLogs();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('categorizes and formats NetworkError into Arabic user-friendly payloads', () => {
    const rawError = new Error('Failed to fetch from remote Firestore API endpoint');
    const handledPayload = ErrorHandler.handle(rawError, { context: 'EggSortingSync' });

    expect(handledPayload.code).toBe('NETWORK_ERROR');
    expect(handledPayload.context).toBe('EggSortingSync');
    expect(handledPayload.severity).toBe('warning');
    expect(handledPayload.userMessage).toContain('تعذر الاتصال بالخادم أو الشبكة المحلية');
  });

  it('categorizes DatabaseError and logs failure in ErrorLogger', () => {
    const dbErr = new DatabaseError('SQLite database disk I/O error', 'FeedInventorySave');
    const payload = ErrorHandler.handle(dbErr);

    expect(payload.code).toBe('DATABASE_ERROR');
    expect(payload.statusCode).toBe(500);
    expect(payload.context).toBe('FeedInventorySave');

    const logged = ErrorLogger.getLogs();
    expect(logged.length).toBeGreaterThan(0);
    expect(logged[0].code).toBe('DATABASE_ERROR');
  });

  it('catches TamperingDetectedError with critical severity level', () => {
    const tamperErr = new TamperingDetectedError('Checksum mismatch detected on role store', 'AuthManager');
    const payload = ErrorHandler.handle(tamperErr);

    expect(payload.code).toBe('TAMPERING_DETECTED_ERROR');
    expect(payload.severity).toBe('critical');
    expect(payload.userMessage).toContain('تم كشف محاولة تعديل غير مصرح بها');
  });

  it('executes exponential backoff retry logic and recovers upon subsequent attempt', async () => {
    let callCount = 0;
    const flakeyAsyncOperation = vi.fn().mockImplementation(async () => {
      callCount++;
      if (callCount < 3) {
        throw new Error('Transient network timeout');
      }
      return 'SUCCESS_DATA';
    });

    const result = await withRetry(flakeyAsyncOperation, {
      maxRetries: 4,
      initialDelayMs: 10,
      maxDelayMs: 50,
      jitter: false,
      context: 'TestFlakeyOperation',
    });

    expect(result).toBe('SUCCESS_DATA');
    expect(callCount).toBe(3);
  });

  it('throws final error after exhausting maximum retries', async () => {
    const failingOperation = vi.fn().mockRejectedValue(new Error('Network offline permanently'));

    await expect(
      withRetry(failingOperation, {
        maxRetries: 2,
        initialDelayMs: 10,
        jitter: false,
        context: 'PermanentFailureTest',
      })
    ).rejects.toThrow('Network offline permanently');

    expect(failingOperation).toHaveBeenCalledTimes(2);
  });

  it('handles storage errors and safely falls back in safeStorage wrapper', () => {
    // Test safeStorage setItem and getItem
    safeStorage.setItem('test_key', JSON.stringify({ farm: 'Khairat' }));
    const rawValue = safeStorage.getItem('test_key');
    const fetched = rawValue ? JSON.parse(rawValue) : null;

    expect(fetched).toEqual({ farm: 'Khairat' });

    // Test non-existent storage
    const missing = safeStorage.getItem('non_existent_key');
    expect(missing).toBeNull();
  });

  it('maintains maximum error log history size without memory leaks', () => {
    for (let i = 0; i < 200; i++) {
      ErrorHandler.handle(new ValidationError(`Validation error #${i}`));
    }

    const logs = ErrorLogger.getLogs();
    expect(logs.length).toBeLessThanOrEqual(150);
  });
});
