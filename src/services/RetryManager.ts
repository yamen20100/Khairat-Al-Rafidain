import { ErrorHandler } from "../lib/errorHandler";

export class RetryManager {
  /**
   * Determines if an error is non-retryable (e.g., 400, 401, 403, 404, validation/auth errors).
   */
  public isNonRetryableError(error: any): boolean {
    if (!error) return false;

    // Check status code directly
    const statusCode = error.statusCode || error.status || error.code;
    if (typeof statusCode === "number") {
      if ([400, 401, 403, 404, 409].includes(statusCode)) {
        return true;
      }
    }

    // Check error code strings
    const codeStr = String(error.code || "").toUpperCase();
    if (
      codeStr === "VALIDATION_ERROR" ||
      codeStr === "AUTHENTICATION_ERROR" ||
      codeStr === "AUTHORIZATION_ERROR" ||
      codeStr === "TAMPERING_DETECTED_ERROR" ||
      codeStr === "EXPIRED_OR_INVALID_GOOGLE_TOKEN"
    ) {
      return true;
    }

    // Check class/constructor names
    const name = error.name || error.constructor?.name || "";
    if (
      name === "ValidationError" ||
      name === "AuthenticationError" ||
      name === "AuthorizationError" ||
      name === "TamperingDetectedError"
    ) {
      return true;
    }

    // Check error message strings for non-retryable keywords or HTTP status numbers
    const msg = (error.message || String(error)).toLowerCase();

    if (
      msg.includes("400") ||
      msg.includes("401") ||
      msg.includes("403") ||
      msg.includes("404") ||
      msg.includes("409") ||
      msg.includes("conflict") ||
      msg.includes("concurrency_conflict") ||
      msg.includes("unauthorized") ||
      msg.includes("forbidden") ||
      msg.includes("unauthenticated") ||
      msg.includes("invalid credentials") ||
      msg.includes("validation error") ||
      msg.includes("popup-closed-by-user") ||
      msg.includes("popup_closed") ||
      msg.includes("expired_or_invalid_google_token") ||
      msg.includes("bad request")
    ) {
      return true;
    }

    return false;
  }

  /**
   * Determines if an error is transient and eligible for retry.
   */
  public isRetryableError(error: any): boolean {
    if (this.isNonRetryableError(error)) {
      return false;
    }

    if (!error) return false;

    // Check status codes
    const statusCode = error.statusCode || error.status;
    if (typeof statusCode === "number") {
      if ([408, 429, 500, 502, 503, 504].includes(statusCode) || statusCode >= 500) {
        return true;
      }
    }

    const msg = (error.message || String(error)).toLowerCase();

    // Check network errors
    const isNetwork =
      msg.includes("fetch") ||
      msg.includes("network") ||
      msg.includes("timeout") ||
      msg.includes("econnreset") ||
      msg.includes("econnrefused") ||
      msg.includes("socket") ||
      msg.includes("failed to fetch") ||
      msg.includes("offline");

    // Check rate limits
    const isRateLimit =
      msg.includes("429") ||
      msg.includes("too many requests") ||
      msg.includes("rate limit");

    // Check server error codes
    const isServer =
      msg.includes("500") ||
      msg.includes("502") ||
      msg.includes("503") ||
      msg.includes("504") ||
      msg.includes("internal server error") ||
      msg.includes("service unavailable") ||
      msg.includes("bad gateway") ||
      msg.includes("gateway timeout");

    // Check temporary DB locks
    const isDbLock =
      msg.includes("busy") ||
      msg.includes("locked") ||
      msg.includes("lock") ||
      msg.includes("unavailable") ||
      msg.includes("deadlock");

    return isNetwork || isRateLimit || isServer || isDbLock;
  }

  /**
   * Executes an asynchronous task with exponential backoff retry algorithm.
   *
   * Delay schedule for initialDelay = 1000:
   * - Attempt 1: Immediate execution
   * - Retry 1 (Attempt 2): 1000 ms (1 sec)
   * - Retry 2 (Attempt 3): 2000 ms (2 sec)
   * - Retry 3 (Attempt 4): 4000 ms (4 sec)
   * - ...
   *
   * @param fn Function returning a promise
   * @param maxRetries Maximum number of retries allowed (default: 3)
   * @param initialDelay Initial backoff delay in ms (default: 1000)
   * @param shouldRetry Optional predicate function to override retry eligibility
   */
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    initialDelay: number = 1000,
    shouldRetry?: (error: Error) => boolean
  ): Promise<T> {
    let attempt = 0;

    while (true) {
      try {
        return await fn();
      } catch (error: any) {
        attempt++;

        // Determine if retry should proceed
        const canRetry = shouldRetry
          ? shouldRetry(error)
          : this.isRetryableError(error) && !this.isNonRetryableError(error);

        // Max retries reached or error non-retryable -> rethrow immediately
        if (attempt > maxRetries || !canRetry) {
          throw error;
        }

        // Exponential backoff calculation: initialDelay * 2^(attempt - 1)
        const delay = initialDelay * Math.pow(2, attempt - 1);

        console.warn(
          `⚠️ [RetryManager] Attempt ${attempt}/${maxRetries} failed: "${error?.message || error}". Retrying in ${delay}ms...`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
}

export const retryManager = new RetryManager();
