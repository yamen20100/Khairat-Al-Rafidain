import { describe, expect, it } from "vitest";
import { durationHours, offDurationHours } from "../lib/timeCalculations";

describe("time calculations", () => {
  it("calculates a same-day duration", () => {
    expect(durationHours("06:00", "18:00")).toBe(12);
    expect(offDurationHours("06:00", "18:00")).toBe(12);
  });

  it("handles crossing midnight", () => {
    expect(durationHours("18:00", "06:00")).toBe(12);
    expect(offDurationHours("18:00", "06:00")).toBe(12);
  });

  it("returns null for incomplete or invalid times", () => {
    expect(durationHours("", "06:00")).toBeNull();
    expect(durationHours("25:00", "06:00")).toBeNull();
  });
});
