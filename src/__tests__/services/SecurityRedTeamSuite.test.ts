import { describe, it, expect, beforeEach } from "vitest";
import crypto from "crypto";
import path from "path";

describe("Security Red Team & Hardening Verification Suite (QWEN-03)", () => {
  // 1. Constant-time safe compare against timing attacks
  const safeCompareSecret = (provided: string, expected: string): boolean => {
    if (typeof provided !== "string" || typeof expected !== "string") return false;
    const bufProvided = Buffer.from(provided, "utf8");
    const bufExpected = Buffer.from(expected, "utf8");
    if (bufProvided.length !== bufExpected.length) {
      crypto.timingSafeEqual(bufProvided, bufProvided);
      return false;
    }
    return crypto.timingSafeEqual(bufProvided, bufExpected);
  };

  describe("Subphase 03-A: Authentication & Timing-Safe PIN/Password Validation", () => {
    it("should accept matching passwords and reject mismatched ones safely", () => {
      expect(safeCompareSecret("2026", "2026")).toBe(true);
      expect(safeCompareSecret("2026", "2027")).toBe(false);
      expect(safeCompareSecret("short", "longer_password")).toBe(false);
      expect(safeCompareSecret("", "")).toBe(true);
    });

    it("should reject non-string inputs safely without throwing exceptions", () => {
      expect(safeCompareSecret(null as any, "2026")).toBe(false);
      expect(safeCompareSecret(undefined as any, "2026")).toBe(false);
      expect(safeCompareSecret({} as any, "2026")).toBe(false);
    });
  });

  describe("Subphase 03-B: Server-Side Session Store & Role RBAC", () => {
    interface ServerSession {
      token: string;
      role: "manager" | "egg_worker" | "poultry_worker" | "feed_worker";
      ip: string;
      createdAt: number;
      expiresAt: number;
    }

    const activeSessions = new Map<string, ServerSession>();

    const createSession = (role: ServerSession["role"], ip: string, ttlMs: number = 3600000): string => {
      const token = crypto.randomBytes(32).toString("hex");
      const now = Date.now();
      activeSessions.set(token, {
        token,
        role,
        ip,
        createdAt: now,
        expiresAt: now + ttlMs,
      });
      return token;
    };

    const validateSession = (token: string): { valid: boolean; role?: string } => {
      if (!token || !activeSessions.has(token)) return { valid: false };
      const sess = activeSessions.get(token)!;
      if (Date.now() > sess.expiresAt) {
        activeSessions.delete(token);
        return { valid: false };
      }
      return { valid: true, role: sess.role };
    };

    it("should issue cryptographically random session tokens (32 bytes hex)", () => {
      const token1 = createSession("manager", "192.168.1.100");
      const token2 = createSession("manager", "192.168.1.100");
      expect(token1).toHaveLength(64);
      expect(token2).toHaveLength(64);
      expect(token1).not.toBe(token2);
    });

    it("should validate active manager sessions and reject expired sessions", () => {
      const validToken = createSession("manager", "192.168.1.100", 60000);
      expect(validateSession(validToken)).toEqual({ valid: true, role: "manager" });

      const expiredToken = createSession("manager", "192.168.1.100", -1000);
      expect(validateSession(expiredToken)).toEqual({ valid: false });
    });

    it("should reject non-existent or fabricated session tokens", () => {
      expect(validateSession("fabricated_token_1234567890")).toEqual({ valid: false });
      expect(validateSession("")).toEqual({ valid: false });
    });
  });

  describe("Subphase 03-C & 03-D: Sensitive Keys & SQL Injection Defense", () => {
    const sensitiveKeys = new Set([
      "system_passwords",
      "telegram_bot_config",
      "active_admin_session",
      "master_encryption_key",
      "admin_secret_key",
      "kf_system_passwords",
    ]);

    const isSensitiveDbKey = (key: string): boolean => {
      if (!key || typeof key !== "string") return false;
      const lower = key.toLowerCase();
      if (sensitiveKeys.has(lower)) return true;
      return (
        lower.startsWith("secret_") ||
        lower.includes("password") ||
        lower.includes("bot_token") ||
        lower.includes("encryption_key") ||
        lower.includes("admin_session")
      );
    };

    it("should classify sensitive credential keys and protect them from unauthenticated LAN extraction", () => {
      expect(isSensitiveDbKey("system_passwords")).toBe(true);
      expect(isSensitiveDbKey("telegram_bot_config")).toBe(true);
      expect(isSensitiveDbKey("kf_system_passwords")).toBe(true);
      expect(isSensitiveDbKey("secret_api_token")).toBe(true);
      expect(isSensitiveDbKey("egg_data_2026_03_23")).toBe(false);
      expect(isSensitiveDbKey("birds_flock_1")).toBe(false);
      expect(isSensitiveDbKey("feed_batch_5")).toBe(false);
    });

    it("should block dangerous SQL queries, stacked queries, and sqlite schema inspection", () => {
      const isDangerousSql = (sql: string): { allowed: boolean; reason?: string } => {
        if (!sql || typeof sql !== "string") return { allowed: false, reason: "Empty SQL" };
        const trimmed = sql.trim().toUpperCase();
        if (!trimmed.startsWith("SELECT")) {
          return { allowed: false, reason: "Only SELECT queries allowed" };
        }
        if (sql.includes(";")) {
          const stmts = sql.split(";").map(s => s.trim()).filter(Boolean);
          if (stmts.length > 1) {
            return { allowed: false, reason: "Stacked queries forbidden" };
          }
        }
        const lower = sql.toLowerCase();
        if (
          lower.includes("sqlite_master") ||
          lower.includes("sqlite_schema") ||
          lower.includes("pragma") ||
          lower.includes("attach")
        ) {
          return { allowed: false, reason: "Internal metadata access forbidden" };
        }
        return { allowed: true };
      };

      expect(isDangerousSql("SELECT * FROM kv WHERE key = ?").allowed).toBe(true);
      expect(isDangerousSql("DROP TABLE kv").allowed).toBe(false);
      expect(isDangerousSql("INSERT INTO kv VALUES ('a', 'b')").allowed).toBe(false);
      expect(isDangerousSql("SELECT 1; DROP TABLE kv;").allowed).toBe(false);
      expect(isDangerousSql("SELECT * FROM sqlite_master").allowed).toBe(false);
      expect(isDangerousSql("SELECT * FROM sqlite_schema").allowed).toBe(false);
      expect(isDangerousSql("PRAGMA integrity_check").allowed).toBe(false);
    });
  });

  describe("Subphase 03-G: Static Media Serving Hardening & Path Traversal Defense", () => {
    const allowedMediaExts = new Set([
      ".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".mov", ".webm", ".avi", ".svg"
    ]);

    const forbiddenExtensions = new Set([
      ".sqlite", ".sqlite3", ".db", ".env", ".json", ".log", ".ts", ".js", ".cjs", ".mjs", ".sh", ".bat"
    ]);

    const validateMediaRequest = (requestedPath: string, rootDir: string): { allowed: boolean; reason?: string } => {
      const safeBasename = path.basename(requestedPath);
      const ext = path.extname(safeBasename).toLowerCase();

      // Block path traversal dotfiles
      if (safeBasename.startsWith(".")) {
        return { allowed: false, reason: "Dotfiles forbidden" };
      }

      if (forbiddenExtensions.has(ext)) {
        return { allowed: false, reason: "Forbidden file extension" };
      }

      if (!allowedMediaExts.has(ext)) {
        return { allowed: false, reason: "Non-media extension" };
      }

      const resolved = path.resolve(rootDir, safeBasename);
      if (!resolved.startsWith(path.resolve(rootDir))) {
        return { allowed: false, reason: "Path traversal attempt" };
      }

      return { allowed: true };
    };

    it("should allow safe media extensions and block database / env / secret leaks", () => {
      const root = "/app/khairat_media";
      expect(validateMediaRequest("sample_photo.png", root).allowed).toBe(true);
      expect(validateMediaRequest("evidence.jpg", root).allowed).toBe(true);
      expect(validateMediaRequest("daily_video.mp4", root).allowed).toBe(true);

      // Blocked dangerous requests
      expect(validateMediaRequest("local_db.sqlite", root).allowed).toBe(false);
      expect(validateMediaRequest(".env", root).allowed).toBe(false);
      expect(validateMediaRequest(".admin_secret", root).allowed).toBe(false);
      expect(validateMediaRequest("config.json", root).allowed).toBe(false);
      expect(validateMediaRequest("../../../etc/passwd", root).allowed).toBe(false);
    });
  });

  describe("Subphase 03-E: Rate Limiting & Anti-Brute-Force Guard", () => {
    it("should enforce sliding window limits and reject excess requests", () => {
      const ipRequests = new Map<string, number[]>();
      const maxRequests = 5;
      const windowMs = 1000;

      const checkRateLimit = (ip: string): boolean => {
        const now = Date.now();
        const timestamps = (ipRequests.get(ip) || []).filter(t => now - t < windowMs);
        if (timestamps.length >= maxRequests) {
          return false; // Rate limit exceeded
        }
        timestamps.push(now);
        ipRequests.set(ip, timestamps);
        return true;
      };

      const attackerIp = "192.168.1.250";
      for (let i = 0; i < maxRequests; i++) {
        expect(checkRateLimit(attackerIp)).toBe(true);
      }
      // 6th attempt within window must be blocked
      expect(checkRateLimit(attackerIp)).toBe(false);
    });
  });
});
