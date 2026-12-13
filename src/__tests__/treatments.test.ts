import { describe, expect, it } from "vitest";
import { mergeDailyJointData, normalizeDailyJointData } from "../lib/defaultData";

describe("treatment data in daily joint reports", () => {
  it("normalizes legacy records without treatment fields", () => {
    const result = normalizeDailyJointData({ date: "2026-12-04", farmId: "1", birdsStart: 100 }, "2026-12-04", "1");
    expect(result.treatmentUsages).toEqual([]);
    expect(result.feedTreatmentUsages).toEqual([]);
  });

  it("keeps structured medicine and feed-treatment usage through merge", () => {
    const result = mergeDailyJointData(
      normalizeDailyJointData({ date: "2026-12-04", farmId: "1", treatmentUsages: [{ name: "فيتامين", amount: 25, unit: "مل" }] }, "2026-12-04", "1"),
      { date: "2026-12-04", farmId: "1", feedTreatmentUsages: [{ name: "مضاد سموم", amount: 2, unit: "كجم", details: "الصباح" }] },
    );
    expect(result.treatmentUsages?.[0]).toMatchObject({ name: "فيتامين", amount: 25, unit: "مل" });
    expect(result.feedTreatmentUsages?.[0]).toMatchObject({ name: "مضاد سموم", amount: 2, details: "الصباح" });
  });
});
