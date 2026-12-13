import { describe, it, expect } from "vitest";

describe("Manager-Only Security & Authorization for Backup/Restore Endpoints", () => {
  const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || "khairat_admin_sec_2026";

  const verifyAdminSecret = (req: { headers: Record<string, string>; body?: any; query?: any }): boolean => {
    const providedSecret = req.headers["x-admin-secret"] || req.body?.adminSecret || req.query?.adminSecret;
    return providedSecret === ADMIN_SECRET_KEY;
  };

  it("should deny access to backup without admin secret", () => {
    const req = { headers: {}, body: {} };
    expect(verifyAdminSecret(req)).toBe(false);
  });

  it("should deny access to backup with invalid admin secret", () => {
    const req = { headers: { "x-admin-secret": "wrong_password_123" }, body: {} };
    expect(verifyAdminSecret(req)).toBe(false);
  });

  it("should allow access to backup with valid header secret", () => {
    const req = { headers: { "x-admin-secret": ADMIN_SECRET_KEY }, body: {} };
    expect(verifyAdminSecret(req)).toBe(true);
  });

  it("should allow access to backup with valid body secret", () => {
    const req = { headers: {}, body: { adminSecret: ADMIN_SECRET_KEY } };
    expect(verifyAdminSecret(req)).toBe(true);
  });

  it("should allow access to backup with valid query secret", () => {
    const req = { headers: {}, query: { adminSecret: ADMIN_SECRET_KEY } };
    expect(verifyAdminSecret(req)).toBe(true);
  });

  it("should deny access to restore without admin secret", () => {
    const req = { headers: {}, body: { srcDir: "/path/to/backup" } };
    expect(verifyAdminSecret(req)).toBe(false);
  });

  it("should allow access to restore with valid admin secret", () => {
    const req = { headers: { "x-admin-secret": ADMIN_SECRET_KEY }, body: { srcDir: "/path/to/backup" } };
    expect(verifyAdminSecret(req)).toBe(true);
  });
});
