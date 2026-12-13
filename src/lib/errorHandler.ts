import { ErrorCategory, ErrorSeverity, AppErrorPayload } from "../types";

/**
 * Base Abstract AppError Class
 */
export abstract class AppError extends Error {
  abstract code: ErrorCategory | string;
  abstract statusCode: number;
  abstract isOperational: boolean;

  public userMessage: string;
  public timestamp: number;
  public severity: ErrorSeverity;
  public context?: string;
  public details?: string;

  constructor(
    message: string,
    userMessage?: string,
    severity: ErrorSeverity = "error",
    context?: string,
    details?: string
  ) {
    super(message);
    this.name = this.constructor.name;
    this.userMessage = userMessage || message;
    this.timestamp = Date.now();
    this.severity = severity;
    this.context = context;
    this.details = details;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toPayload(): AppErrorPayload {
    return {
      code: this.code,
      statusCode: this.statusCode,
      isOperational: this.isOperational,
      message: this.message,
      userMessage: this.userMessage || getArabicMessageForCode(this.code, this.message),
      timestamp: this.timestamp,
      severity: this.severity,
      context: this.context,
      details: this.details,
    };
  }
}

// 1. ValidationError
export class ValidationError extends AppError {
  code = "VALIDATION_ERROR" as const;
  statusCode = 400;
  isOperational = true;

  constructor(message: string = "البيانات المدخلة غير صالحة", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("VALIDATION_ERROR", message),
      "warning",
      context,
      details
    );
  }
}

// 2. NetworkError
export class NetworkError extends AppError {
  code = "NETWORK_ERROR" as const;
  statusCode = 503;
  isOperational = true;

  constructor(message: string = "فشل الاتصال بالشبكة", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("NETWORK_ERROR", message),
      "warning",
      context,
      details
    );
  }
}

// 3. DatabaseError
export class DatabaseError extends AppError {
  code = "DATABASE_ERROR" as const;
  statusCode = 500;
  isOperational = true;

  constructor(message: string = "خطأ في قاعدة البيانات", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("DATABASE_ERROR", message),
      "error",
      context,
      details
    );
  }
}

// 4. AuthenticationError
export class AuthenticationError extends AppError {
  code = "AUTHENTICATION_ERROR" as const;
  statusCode = 401;
  isOperational = true;

  constructor(message: string = "خطأ في المصادقة", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("AUTHENTICATION_ERROR", message),
      "warning",
      context,
      details
    );
  }
}

// Alias for backward compatibility
export class AuthError extends AuthenticationError {}

// 5. AuthorizationError
export class AuthorizationError extends AppError {
  code = "AUTHORIZATION_ERROR" as const;
  statusCode = 403;
  isOperational = true;

  constructor(message: string = "غير مصرح بالوصول", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("AUTHORIZATION_ERROR", message),
      "warning",
      context,
      details
    );
  }
}

// 6. TamperingDetectedError
export class TamperingDetectedError extends AppError {
  code = "TAMPERING_DETECTED_ERROR" as const;
  statusCode = 403;
  isOperational = true;

  constructor(message: string = "تم كشف محاولة تعديل غير مصرح بها", details?: string, context?: string) {
    super(
      message,
      getArabicMessageForCode("TAMPERING_DETECTED_ERROR", message),
      "critical",
      context,
      details
    );
  }
}

// 7. TimeoutError
export class TimeoutError extends AppError {
  code = "TIMEOUT_ERROR" as const;
  statusCode = 408;
  isOperational = true;

  constructor(message: string = "انتهت مهلة الانتظار", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("TIMEOUT_ERROR", message),
      "warning",
      context,
      details
    );
  }
}

// 8. StorageError
export class StorageError extends AppError {
  code = "STORAGE_ERROR" as const;
  statusCode = 500;
  isOperational = true;

  constructor(message: string = "خطأ في التخزين المحلي", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("STORAGE_ERROR", message),
      "error",
      context,
      details
    );
  }
}

// 9. UnknownError
export class UnknownError extends AppError {
  code = "UNKNOWN_ERROR" as const;
  statusCode = 500;
  isOperational = false;

  constructor(message: string = "حدث خطأ غير متوقع", context?: string, details?: string) {
    super(
      message,
      getArabicMessageForCode("UNKNOWN_ERROR", message),
      "error",
      context,
      details
    );
  }
}

// General AppBaseError for custom backward compatible error instances
export class AppBaseError extends AppError {
  public code: string;
  public statusCode: number = 500;
  public isOperational: boolean = true;

  constructor(
    message: string,
    code: string = "UNKNOWN_ERROR",
    userMessage?: string,
    severity: ErrorSeverity = "error",
    context?: string,
    details?: string
  ) {
    super(message, userMessage || getArabicMessageForCode(code, message), severity, context, details);
    this.code = code;
  }
}

// API Error class
export class ApiError extends AppError {
  public code = "API_ERROR" as const;
  public statusCode: number;
  public isOperational = true;

  constructor(message: string = "خطأ في استجابة الخادم", statusCode: number = 500, context?: string, details?: string) {
    const userMsg = statusCode === 403 || statusCode === 401
      ? "ليس لديك الصلاحيات الكافية لإتمام هذه العملية أو انتهت جلسة الدخول."
      : statusCode === 404
      ? "العنصر المطلوب غير موجود في السيرفر."
      : "حدث خطأ في استجابة الخادم أثناء معالجة الطلب.";
    super(message, userMsg, statusCode >= 500 ? "error" : "warning", context, details);
    this.statusCode = statusCode;
  }
}

// Telegram Bot Error class
export class TelegramBotError extends AppError {
  public code = "TELEGRAM_BOT_ERROR" as const;
  public statusCode = 500;
  public isOperational = true;

  constructor(message: string = "خطأ في سيرفر بوت تيليجرام", context?: string, details?: string) {
    super(message, "تعذر إرسال التنبيه أو استخراج البيانات عبر تيليجرام. يرجى مراجعة إعدادات التوكن.", "warning", context, details);
  }
}

// Helper for Arabic User-Friendly Messages
export function getArabicMessageForCode(code: string, fallbackMsg: string): string {
  const errorMap: Record<string, string> = {
    VALIDATION_ERROR: "البيانات المدخلة تحتوي على قيم غير منطقية أو حقول مفقودة. يرجى التثبت من القيم وإعادة التقديم.",
    NETWORK_ERROR: "تعذر الاتصال بالخادم أو الشبكة المحلية. تم الاحتفاظ بالبيانات في التخزين المحلي الآمن.",
    DATABASE_ERROR: "فشل الوصول لقاعدة البيانات. تم التأكد من حماية البيانات المخزنة محلياً.",
    AUTHENTICATION_ERROR: "رمز الأمان أو كلمة المرور غير صحيحة. يرجى التأكد من بيانات الاعتماد.",
    AUTH_ERROR: "رمز الأمان أو كلمة المرور غير صحيحة. يرجى التأكد من بيانات الاعتماد.",
    AUTHORIZATION_ERROR: "ليس لديك الصلاحيات الكافية لإتمام هذه العملية.",
    TAMPERING_DETECTED_ERROR: "تم كشف محاولة تعديل غير مصرح بها على البيانات المحمية.",
    TIMEOUT_ERROR: "استغرقت العملية وقتاً أطول من المعتاد وانتهت المهلة الزمانية.",
    STORAGE_ERROR: "حدث خطأ أثناء حفظ أو قراءة البيانات في التخزين المحلي.",
    API_ERROR: "استجابة غير صالحة من السيرفر الميداني.",
    TELEGRAM_BOT_ERROR: "فشل التواصل مع بوت تيليجرام الإداري.",
    UNKNOWN_ERROR: "حدث خطأ غير متوقع في النظام.",
  };
  return errorMap[code] || fallbackMsg || "حدث خطأ أثناء معالجة العملية.";
}

// Log Store
const MAX_LOGS = 150;
let inMemoryLogs: AppErrorPayload[] = [];

export class ErrorLogger {
  static getLogs(): AppErrorPayload[] {
    if (inMemoryLogs.length > 0) return inMemoryLogs;
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("kf_error_logs");
        if (stored) {
          inMemoryLogs = JSON.parse(stored);
          return inMemoryLogs;
        }
      } catch {}
    }
    return [];
  }

  static addLog(logPayload: AppErrorPayload): void {
    inMemoryLogs.unshift(logPayload);
    if (inMemoryLogs.length > MAX_LOGS) {
      inMemoryLogs = inMemoryLogs.slice(0, MAX_LOGS);
    }

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("kf_error_logs", JSON.stringify(inMemoryLogs));
        window.dispatchEvent(new CustomEvent("kf_error_logged", { detail: logPayload }));
      } catch {}
    }

    const style = logPayload.severity === "critical" ? "color: red; font-weight: bold;" : "color: #f59e0b;";
    console.warn(`%c[KF_SYSTEM_ERROR] [${logPayload.code}] [${logPayload.context || "General"}]: ${logPayload.message}`, style, logPayload);
  }

  static clearLogs(): void {
    inMemoryLogs = [];
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("kf_error_logs");
      } catch {}
    }
  }

  static exportLogsAsJson(): string {
    return JSON.stringify(this.getLogs(), null, 2);
  }
}

// Centralized Error Handler Class
export class ErrorHandler {
  static handle(error: unknown, options?: { context?: string; severity?: ErrorSeverity }): AppErrorPayload {
    let payload: AppErrorPayload;

    if (error instanceof AppError) {
      payload = error.toPayload();
      if (options?.context) payload.context = options.context;
      if (options?.severity) payload.severity = options.severity;
    } else if (error instanceof Error) {
      const msg = error.message.toLowerCase();
      let createdError: AppError;

      if (msg.includes("fetch") || msg.includes("network") || msg.includes("failed to fetch")) {
        createdError = new NetworkError(error.message, options?.context, error.stack);
      } else if (msg.includes("firestore") || msg.includes("sqlite") || msg.includes("database")) {
        createdError = new DatabaseError(error.message, options?.context, error.stack);
      } else if (msg.includes("tamper") || msg.includes("hmac") || msg.includes("checksum")) {
        createdError = new TamperingDetectedError(error.message, options?.context, error.stack);
      } else if (msg.includes("storage") || msg.includes("localstorage")) {
        createdError = new StorageError(error.message, options?.context, error.stack);
      } else if (msg.includes("auth") || msg.includes("password") || msg.includes("login")) {
        createdError = new AuthenticationError(error.message, options?.context, error.stack);
      } else if (msg.includes("permission") || msg.includes("unauthorized") || msg.includes("forbidden")) {
        createdError = new AuthorizationError(error.message, options?.context, error.stack);
      } else if (msg.includes("timeout") || msg.includes("timed out")) {
        createdError = new TimeoutError(error.message, options?.context, error.stack);
      } else {
        createdError = new UnknownError(error.message, options?.context, error.stack);
      }

      payload = createdError.toPayload();
      if (options?.severity) payload.severity = options.severity;
    } else if (typeof error === "string") {
      const createdError = new UnknownError(error, options?.context);
      payload = createdError.toPayload();
      if (options?.severity) payload.severity = options.severity;
    } else {
      const createdError = new UnknownError("حدث خطأ غير متوقع في نظام إدارة الدواجن", options?.context);
      payload = createdError.toPayload();
      if (options?.severity) payload.severity = options.severity;
    }

    ErrorLogger.addLog(payload);
    return payload;
  }

  static log(error: AppErrorPayload | unknown) {
    if (typeof error === "object" && error !== null && "code" in error && "message" in error) {
      ErrorLogger.addLog(error as AppErrorPayload);
    } else {
      this.handle(error);
    }
  }

  static getDisplayMessage(error: AppErrorPayload | Error | unknown): string {
    if (error instanceof AppError) {
      return error.userMessage;
    }
    if (typeof error === "object" && error !== null && "code" in error && "message" in error) {
      const e = error as AppErrorPayload;
      return e.userMessage || getArabicMessageForCode(e.code, e.message);
    }
    if (error instanceof Error) {
      return getArabicMessageForCode("UNKNOWN_ERROR", error.message);
    }
    if (typeof error === "string") {
      return error;
    }
    return "حدث خطأ غير معروف في تطبيق إدارة المزرعة.";
  }
}

// Exponential Backoff & Retry Logic
export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffFactor?: number;
  jitter?: boolean;
  context?: string;
  shouldRetry?: (error: any) => boolean;
  onRetry?: (attempt: number, error: any, nextDelayMs: number) => void;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const initialDelayMs = options.initialDelayMs ?? 350;
  const maxDelayMs = options.maxDelayMs ?? 5000;
  const backoffFactor = options.backoffFactor ?? 2;
  const useJitter = options.jitter ?? true;

  let attempt = 0;
  let currentDelay = initialDelayMs;

  while (true) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;

      const isRetryable = options.shouldRetry
        ? options.shouldRetry(error)
        : defaultShouldRetry(error);

      if (attempt >= maxRetries || !isRetryable) {
        ErrorHandler.handle(error, {
          context: options.context || "withRetry_Failed",
          severity: attempt >= maxRetries ? "error" : "warning",
        });
        throw error;
      }

      let delay = Math.min(currentDelay * Math.pow(backoffFactor, attempt - 1), maxDelayMs);
      if (useJitter) {
        delay = Math.floor(delay * (0.8 + Math.random() * 0.4));
      }

      if (options.onRetry) {
        options.onRetry(attempt, error, delay);
      } else {
        console.warn(`⚠️ [Retry Engine] Attempt ${attempt}/${maxRetries} failed for [${options.context || "Task"}]. Retrying in ${delay}ms...`, error?.message || error);
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function defaultShouldRetry(error: any): boolean {
  if (!error) return false;
  const msg = (error.message || String(error)).toLowerCase();
  const isNetwork = msg.includes("fetch") || msg.includes("network") || msg.includes("timeout") || msg.includes("econnreset");
  const isServer = error.statusCode ? error.statusCode >= 500 : false;
  const isRateLimit = error.statusCode === 429 || msg.includes("too many requests") || msg.includes("rate limit");
  const isLock = msg.includes("busy") || msg.includes("locked") || msg.includes("unavailable");

  return isNetwork || isServer || isRateLimit || isLock;
}

export function setupGlobalErrorListeners() {
  if (typeof window === "undefined") return;

  window.addEventListener("error", (event) => {
    ErrorHandler.handle(event.error || event.message, {
      context: "Global_WindowError",
      severity: "error",
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    ErrorHandler.handle(event.reason, {
      context: "Global_UnhandledPromise",
      severity: "error",
    });
  });
}

export function isOnline(): boolean {
  if (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean") {
    return navigator.onLine;
  }
  return true;
}
