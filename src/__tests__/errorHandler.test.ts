import { describe, it, expect, vi } from "vitest";
import {
  AppError,
  ValidationError,
  NetworkError,
  DatabaseError,
  AuthenticationError,
  AuthorizationError,
  TamperingDetectedError,
  TimeoutError,
  StorageError,
  UnknownError,
  ErrorHandler,
  withRetry,
} from "../lib/errorHandler";

describe("ErrorHandler & Custom AppError Suite", () => {
  it("should instantiate all custom error classes with proper code, statusCode, and operational status", () => {
    const valErr = new ValidationError("Invalid Age");
    expect(valErr.code).toBe("VALIDATION_ERROR");
    expect(valErr.statusCode).toBe(400);
    expect(valErr.isOperational).toBe(true);

    const netErr = new NetworkError("Network timeout");
    expect(netErr.code).toBe("NETWORK_ERROR");
    expect(netErr.statusCode).toBe(503);
    expect(netErr.isOperational).toBe(true);

    const dbErr = new DatabaseError("DB Connection Lost");
    expect(dbErr.code).toBe("DATABASE_ERROR");
    expect(dbErr.statusCode).toBe(500);
    expect(dbErr.isOperational).toBe(true);

    const authErr = new AuthenticationError("Invalid Credentials");
    expect(authErr.code).toBe("AUTHENTICATION_ERROR");
    expect(authErr.statusCode).toBe(401);
    expect(authErr.isOperational).toBe(true);

    const authzErr = new AuthorizationError("Access Denied");
    expect(authzErr.code).toBe("AUTHORIZATION_ERROR");
    expect(authzErr.statusCode).toBe(403);
    expect(authzErr.isOperational).toBe(true);

    const tampErr = new TamperingDetectedError("HMAC Failed");
    expect(tampErr.code).toBe("TAMPERING_DETECTED_ERROR");
    expect(tampErr.statusCode).toBe(403);
    expect(tampErr.isOperational).toBe(true);

    const timeErr = new TimeoutError("Operation timed out");
    expect(timeErr.code).toBe("TIMEOUT_ERROR");
    expect(timeErr.statusCode).toBe(408);
    expect(timeErr.isOperational).toBe(true);

    const storErr = new StorageError("LocalStorage full");
    expect(storErr.code).toBe("STORAGE_ERROR");
    expect(storErr.statusCode).toBe(500);
    expect(storErr.isOperational).toBe(true);

    const unkErr = new UnknownError("Critical Bug");
    expect(unkErr.code).toBe("UNKNOWN_ERROR");
    expect(unkErr.statusCode).toBe(500);
    expect(unkErr.isOperational).toBe(false);
  });

  it("should categorize raw JavaScript errors into appropriate AppError types", () => {
    const handledNet = ErrorHandler.handle(new Error("Failed to fetch server resource"));
    expect(handledNet.code).toBe("NETWORK_ERROR");

    const handledDb = ErrorHandler.handle(new Error("Firestore database query failed"));
    expect(handledDb.code).toBe("DATABASE_ERROR");

    const handledTamp = ErrorHandler.handle(new Error("HMAC checksum mismatch"));
    expect(handledTamp.code).toBe("TAMPERING_DETECTED_ERROR");

    const handledUnknown = ErrorHandler.handle(new Error("Raw exception message"));
    expect(handledUnknown.code).toBe("UNKNOWN_ERROR");
  });

  it("should execute retry logic on failing asynchronous functions", async () => {
    let callCount = 0;
    const mockAsyncFunc = vi.fn(async () => {
      callCount++;
      if (callCount < 2) {
        throw new Error("Temporary network timeout");
      }
      return "SUCCESS_DATA";
    });

    const result = await withRetry(mockAsyncFunc, {
      maxRetries: 3,
      initialDelayMs: 10,
      jitter: false,
    });

    expect(result).toBe("SUCCESS_DATA");
    expect(callCount).toBe(2);
  });
});
