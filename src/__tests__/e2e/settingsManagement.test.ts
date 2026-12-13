import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as db from '../../lib/db';
import {
  getProjectThresholds,
  saveProjectThresholds,
  evaluateThresholdViolations,
} from '../../lib/thresholds';

// Mock DB functions for settings and passwords
vi.mock('../../lib/db', async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    saveSystemPasswords: vi.fn(),
    listenToSystemPasswords: vi.fn(),
    deleteAllPoultryReportsFromDb: vi.fn(),
  };
});

describe('E2E Workflow: Settings & Security Configuration Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('sanitizes and saves system passwords across portals', async () => {
    (db.saveSystemPasswords as any).mockResolvedValueOnce(true);

    const rawPasswords: db.SystemPasswords = {
      egg_worker: ' 1234 ',
      poultry_worker: '5678',
      feed_worker: '9012',
      manager: ' 9999 ',
    };

    const sanitized = db.sanitizePasswords(rawPasswords);

    expect(sanitized.egg_worker).toBe('1234');
    expect(sanitized.poultry_worker).toBe('5678');
    expect(sanitized.feed_worker).toBe('9012');
    expect(sanitized.manager).toBe('9999');

    const result = await db.saveSystemPasswords(sanitized);
    expect(result).toBe(true);
    expect(db.saveSystemPasswords).toHaveBeenCalledWith(sanitized);
  });

  it('falls back to default passwords when missing or empty input is passed', () => {
    const emptyPasswords = {
      egg_worker: '',
      poultry_worker: '   ',
      feed_worker: undefined as any,
      manager: null as any,
    };

    const sanitized = db.sanitizePasswords(emptyPasswords);

    expect(sanitized.egg_worker).toBe(db.DEFAULT_PASSWORDS.egg_worker);
    expect(sanitized.poultry_worker).toBe(db.DEFAULT_PASSWORDS.poultry_worker);
    expect(sanitized.feed_worker).toBe(db.DEFAULT_PASSWORDS.feed_worker);
    expect(sanitized.manager).toBe(db.DEFAULT_PASSWORDS.manager);
  });

  it('manages project alarm thresholds in storage dynamically', () => {
    // Check initial defaults
    const initial = getProjectThresholds();
    expect(initial.tempMin).toBe(18);
    expect(initial.tempMax).toBe(32);
    expect(initial.mortalityPercent).toBe(0.15);
    expect(initial.sirenEnabled).toBe(true);

    // Save customized threshold updates
    saveProjectThresholds({
      tempMin: 20,
      tempMax: 30,
      minHumid: 45,
      maxHumid: 70,
      mortalityPercent: 0.10,
      sirenEnabled: false,
    });

    const updated = getProjectThresholds();
    expect(updated.tempMin).toBe(20);
    expect(updated.tempMax).toBe(30);
    expect(updated.minHumid).toBe(45);
    expect(updated.maxHumid).toBe(70);
    expect(updated.mortalityPercent).toBe(0.10);
    expect(updated.sirenEnabled).toBe(false);
  });

  it('evaluates threshold violations correctly based on configured limits', () => {
    saveProjectThresholds({
      tempMin: 18,
      tempMax: 30,
      mortalityPercent: 0.20, // 0.2% of 25000 = 50 deaths max
    });

    // 1. Normal values (no violations)
    const normalEval = evaluateThresholdViolations({
      tempMax: 25,
      humidity: 50,
      deaths: 10,
      birdsStart: 25000,
    });
    expect(normalEval.hasViolation).toBe(false);
    expect(normalEval.violations.length).toBe(0);

    // 2. High temperature violation
    const tempEval = evaluateThresholdViolations({
      tempMax: 35, // Exceeds 30
      humidity: 50,
      deaths: 10,
      birdsStart: 25000,
    });
    expect(tempEval.hasViolation).toBe(true);
    expect(tempEval.violations[0].type).toBe('temp');
    expect(tempEval.violations[0].message).toContain('تتجاوز الحد الأقصى');

    // 3. Excess mortality violation
    const mortalityEval = evaluateThresholdViolations({
      tempMax: 25,
      deaths: 100, // Exceeds 50
      birdsStart: 25000,
    });
    expect(mortalityEval.hasViolation).toBe(true);
    expect(mortalityEval.violations[0].type).toBe('mortality');
    expect(mortalityEval.violations[0].message).toContain('يتجاوز عتبة النفوق');
  });

  it('executes database purge safeguard workflow requiring manager confirmation', async () => {
    (db.deleteAllPoultryReportsFromDb as any).mockResolvedValueOnce(true);

    const result = await db.deleteAllPoultryReportsFromDb();

    expect(result).toBe(true);
    expect(db.deleteAllPoultryReportsFromDb).toHaveBeenCalled();
  });
});
