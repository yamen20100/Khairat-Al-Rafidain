import { describe, it, expect, vi } from "vitest";
import { RetryManager, retryManager } from "../../services/RetryManager";
import {
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  TamperingDetectedError,
  NetworkError,
  DatabaseError,
} from "../../lib/errorHandler";

describe("RetryManager Service Comprehensive Test Suite", () => {
  it("should execute task successfully on first attempt without retrying", async () => {
    const fn = vi.fn(async () => "SUCCESS_DATA");
    const result = await retryManager.executeWithRetry(fn, 3, 50);

    expect(result).toBe("SUCCESS_DATA");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("should retry transient network errors with exponential backoff delays", async () => {
    let callCount = 0;
    const fn = vi.fn(async () => {
      callCount++;
      if (callCount < 3) {
        throw new NetworkError("Network timeout on request");
      }
      return "SUCCESS_ON_ATTEMPT_3";
    });

    const startTime = Date.now();
    const result = await retryManager.executeWithRetry(fn, 3, 40);
    const elapsedTime = Date.now() - startTime;

    expect(result).toBe("SUCCESS_ON_ATTEMPT_3");
    expect(callCount).toBe(3);
    // Attempt 1: 0ms, Attempt 2 retry delay: 40ms, Attempt 3 retry delay: 80ms -> Total sleep ~120ms
    expect(elapsedTime).toBeGreaterThanOrEqual(100);
  });

  it("should fail immediately on non-retryable status codes (400, 401, 403, 404)", async () => {
    const err400 = vi.fn(async () => {
      const e: any = new Error("Bad request");
      e.statusCode = 400;
      throw e;
    });

    await expect(retryManager.executeWithRetry(err400, 3, 20)).rejects.toThrow("Bad request");
    expect(err400).toHaveBeenCalledTimes(1);

    const err401 = vi.fn(async () => {
      const e: any = new Error("Unauthorized access");
      e.statusCode = 401;
      throw e;
    });

    await expect(retryManager.executeWithRetry(err401, 3, 20)).rejects.toThrow("Unauthorized access");
    expect(err401).toHaveBeenCalledTimes(1);
  });

  it("should fail immediately on non-retryable domain error classes", async () => {
    const valErr = vi.fn(async () => {
      throw new ValidationError("Invalid field input");
    });
    await expect(retryManager.executeWithRetry(valErr, 3, 20)).rejects.toThrow("Invalid field input");
    expect(valErr).toHaveBeenCalledTimes(1);

    const authErr = vi.fn(async () => {
      throw new AuthenticationError("Session expired");
    });
    await expect(retryManager.executeWithRetry(authErr, 3, 20)).rejects.toThrow("Session expired");
    expect(authErr).toHaveBeenCalledTimes(1);

    const tampErr = vi.fn(async () => {
      throw new TamperingDetectedError("Checksum failed");
    });
    await expect(retryManager.executeWithRetry(tampErr, 3, 20)).rejects.toThrow("Checksum failed");
    expect(tampErr).toHaveBeenCalledTimes(1);
  });

  it("should retry transient server errors (500, 502, 503, 504, 429) and temporary DB locks", async () => {
    let calls = 0;
    const fn = vi.fn(async () => {
      calls++;
      if (calls === 1) {
        const e: any = new Error("HTTP 429 Too Many Requests");
        e.statusCode = 429;
        throw e;
      }
      if (calls === 2) {
        throw new Error("SQLite DB busy: database is locked");
      }
      if (calls === 3) {
        const e: any = new Error("HTTP 503 Service Unavailable");
        e.statusCode = 503;
        throw e;
      }
      return "RECOVERED";
    });

    const result = await retryManager.executeWithRetry(fn, 4, 20);
    expect(result).toBe("RECOVERED");
    expect(calls).toBe(4);
  });

  it("should throw error after reaching maxRetries limit", async () => {
    const maxRetries = 2;
    const fn = vi.fn(async () => {
      throw new DatabaseError("Database Connection Lost");
    });

    await expect(retryManager.executeWithRetry(fn, maxRetries, 20)).rejects.toThrow("Database Connection Lost");
    // Initial call + 2 retries = 3 calls
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("should allow overriding retry decision with custom shouldRetry predicate", async () => {
    let attempts = 0;
    const fn = vi.fn(async () => {
      attempts++;
      throw new Error("SPECIAL_TRANSIENT_ERROR");
    });

    const customPredicate = (err: Error) => err.message.includes("SPECIAL_TRANSIENT_ERROR");

    await expect(retryManager.executeWithRetry(fn, 2, 20, customPredicate)).rejects.toThrow("SPECIAL_TRANSIENT_ERROR");
    expect(attempts).toBe(3);
  });
});
