/**
 * Security Configuration Constants and Features Flags
 * Khairat Management Security Architecture
 */

export const SECURITY_CONFIG = {
  APP_NAME: "Khairat Poultry Management",
  VERSION: "1.0.0",
  ALLOW_DEVTOOLS: process.env.NODE_ENV !== "production",
  ANTI_DEBUG_ENABLED: true,
  INTEGRITY_CHECK_ON_STARTUP: true,
  ENCRYPTION_ALGORITHM: "AES-256-GCM",
  HMAC_ALGORITHM: "SHA-256",
  HMAC_KEY_LENGTH: 256,
  HMAC_VERIFICATION_STRICT: true,
  SALT_ROUNDS: 10000,
  KEY_ROTATION_DAYS: 30, // Automatic key rotation threshold in days
  KEY_HISTORY_LIMIT: 5, // Maintain at least last 3-5 historical keys
  DEFAULT_KEY_ID: "KID-2026-V1",
  KEY_ROTATION_INTERVAL_MS: 30 * 24 * 60 * 60 * 1000,
  MAX_AUDIT_LOG_ENTRIES: 500,
  TOKEN_EXPIRATION_HOURS: 24,
  RATE_LIMIT_MAX_ATTEMPTS: 5,
  RATE_LIMIT_WINDOW_MS: 60 * 1000, // 1 minute
  DEFAULT_THRESHOLDS: {
    tempMax: 32,
    tempMin: 18,
    mortalityPercent: 0.15,
    minHumid: 40,
    maxHumid: 75,
  },
};

export const SECURITY_FLAGS = {
  DISABLE_CONSOLE_IN_PROD: true,
  ENCRYPT_LOCAL_STORAGE: true,
  ENABLE_HMAC_VERIFICATION: true,
  ENABLE_ANTI_TAMPERING: true,
  ENABLE_AUDIT_LOGGING: true,
  ENABLE_AUTO_KEY_ROTATION: true,
  ENABLE_BOT_RATE_LIMITING: true,
  ENFORCE_DESKTOP_ISOLATION: true,
};
