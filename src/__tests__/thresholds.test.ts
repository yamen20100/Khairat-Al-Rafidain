import { describe, it, expect } from "vitest";
import { evaluateThresholdViolations, getProjectThresholds } from "../lib/thresholds";

describe("Thresholds Evaluation Suite", () => {
  it("should return default project thresholds", () => {
    const thresholds = getProjectThresholds();
    expect(thresholds.tempMin).toBe(18);
    expect(thresholds.tempMax).toBe(32);
    expect(thresholds.minHumid).toBe(40);
    expect(thresholds.maxHumid).toBe(75);
    expect(thresholds.mortalityPercent).toBe(0.15);
  });

  it("should detect no violations for normal flock parameters", () => {
    const evaluation = evaluateThresholdViolations({
      tempMax: 25,
      humidity: 50,
      deaths: 10,
      birdsStart: 25000,
    });
    expect(evaluation.hasViolation).toBe(false);
    expect(evaluation.violations).toHaveLength(0);
  });

  it("should trigger temperature violation when above threshold", () => {
    const evaluation = evaluateThresholdViolations({
      tempMax: 38,
      humidity: 55,
      deaths: 5,
      birdsStart: 25000,
    });
    expect(evaluation.hasViolation).toBe(true);
    expect(evaluation.violations.some((v) => v.type === "temp")).toBe(true);
  });

  it("should trigger mortality violation when deaths exceed allowed percentage", () => {
    // 25000 * 0.15% = 37.5 -> 38 max deaths allowed
    const evaluation = evaluateThresholdViolations({
      tempMax: 25,
      humidity: 50,
      deaths: 100,
      birdsStart: 25000,
    });
    expect(evaluation.hasViolation).toBe(true);
    expect(evaluation.violations.some((v) => v.type === "mortality")).toBe(true);
  });
});
