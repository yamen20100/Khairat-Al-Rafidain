import { DailyJointData } from "../types";
import { getLocalDateString, addDaysToLocalDateString, saveLocalKv } from "./db";
import { createDefaultDailyJointData, normalizeDailyJointData } from "./defaultData";

export interface FlockBaseline {
  farmId: "1" | "2";
  initialBirds: number;
  initialAgeDays: number;
  initialAgeWeeks: number;
  startDate: string; // YYYY-MM-DD
  isConfigured: boolean;
  notes?: string;
  updatedAt?: number;
}

const DEFAULT_BASELINE_H1: FlockBaseline = {
  farmId: "1",
  initialBirds: 25000,
  initialAgeDays: 140,
  initialAgeWeeks: 20.0,
  startDate: getLocalDateString(),
  isConfigured: false,
};

const DEFAULT_BASELINE_H2: FlockBaseline = {
  farmId: "2",
  initialBirds: 25000,
  initialAgeDays: 140,
  initialAgeWeeks: 20.0,
  startDate: getLocalDateString(),
  isConfigured: false,
};

/**
 * Retrieves the persistent flock baseline for a given hall.
 * Checks localStorage first, then falls back to defaults or existing saved joint data.
 */
export const getFlockBaseline = (farmId: "1" | "2"): FlockBaseline => {
  if (typeof window === "undefined") {
    return farmId === "1" ? { ...DEFAULT_BASELINE_H1 } : { ...DEFAULT_BASELINE_H2 };
  }

  try {
    const raw = localStorage.getItem(`kf_flock_baseline_${farmId}`) ||
                localStorage.getItem(`kf_kv_flock_baseline_${farmId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number(parsed.initialBirds) > 0) {
        return {
          farmId,
          initialBirds: Number(parsed.initialBirds) || 25000,
          initialAgeDays: Number(parsed.initialAgeDays) || 140,
          initialAgeWeeks: Number(parsed.initialAgeWeeks) || parseFloat(((Number(parsed.initialAgeDays) || 140) / 7).toFixed(1)),
          startDate: parsed.startDate || getLocalDateString(),
          isConfigured: Boolean(parsed.isConfigured),
          notes: parsed.notes || "",
          updatedAt: parsed.updatedAt || Date.now(),
        };
      }
    }

    // Secondary fallback: check if there was a previous joint report with birdsStart > 0
    const candidateKeys = [
      `kf_joint_${farmId}`,
      `kf_kv_joint_${farmId}`,
      `kf_joint_1`,
      `kf_joint_2`
    ];
    for (const key of candidateKeys) {
      const rawJoint = localStorage.getItem(key);
      if (rawJoint) {
        try {
          const parsedJoint = JSON.parse(rawJoint);
          if (parsedJoint && Number(parsedJoint.birdsStart) > 0) {
            const birds = Number(parsedJoint.birdsStart);
            const ageD = Number(parsedJoint.ageDays) || 140;
            const baseline: FlockBaseline = {
              farmId,
              initialBirds: birds,
              initialAgeDays: ageD,
              initialAgeWeeks: parseFloat((ageD / 7).toFixed(1)),
              startDate: parsedJoint.date || getLocalDateString(),
              isConfigured: true,
              updatedAt: Date.now(),
            };
            localStorage.setItem(`kf_flock_baseline_${farmId}`, JSON.stringify(baseline));
            localStorage.setItem(`kf_kv_flock_baseline_${farmId}`, JSON.stringify(baseline));
            return baseline;
          }
        } catch {}
      }
    }
  } catch (err) {
    console.warn(`Failed reading flock baseline for hall ${farmId}:`, err);
  }

  return farmId === "1" ? { ...DEFAULT_BASELINE_H1 } : { ...DEFAULT_BASELINE_H2 };
};

/**
 * Saves or updates the flock baseline for a hall.
 */
export const saveFlockBaseline = (baseline: FlockBaseline): void => {
  if (typeof window === "undefined") return;

  const toSave: FlockBaseline = {
    ...baseline,
    initialBirds: Math.max(0, Number(baseline.initialBirds) || 0),
    initialAgeDays: Math.max(0, Number(baseline.initialAgeDays) || 0),
    initialAgeWeeks: parseFloat(((Math.max(0, Number(baseline.initialAgeDays) || 0)) / 7).toFixed(1)),
    startDate: baseline.startDate || getLocalDateString(),
    isConfigured: true,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(`kf_flock_baseline_${baseline.farmId}`, JSON.stringify(toSave));
    localStorage.setItem(`kf_kv_flock_baseline_${baseline.farmId}`, JSON.stringify(toSave));
    saveLocalKv(`flock_baseline_${baseline.farmId}`, toSave).catch(() => {});
  } catch (err) {
    console.warn(`Failed saving flock baseline for hall ${baseline.farmId}:`, err);
  }
};

/**
 * Automatically syncs the flock baseline when a worker or manager enters birdsStart
 */
export const syncFlockBaselineWithBirdsStart = (
  farmId: "1" | "2",
  date: string,
  birdsStart: number,
  ageDays?: number
): void => {
  if (birdsStart <= 0) return;
  const currentBaseline = getFlockBaseline(farmId);
  const effAge = ageDays && ageDays > 0 ? ageDays : currentBaseline.initialAgeDays || 140;
  saveFlockBaseline({
    farmId,
    initialBirds: birdsStart,
    initialAgeDays: effAge,
    initialAgeWeeks: parseFloat((effAge / 7).toFixed(1)),
    startDate: date || getLocalDateString(),
    isConfigured: true,
    updatedAt: Date.now()
  });
};

/**
 * Sums all recorded deaths for a hall between baseline startDate and targetDate (exclusive of targetDate).
 */
export const calculateCumulativeDeathsBeforeDate = (
  farmId: "1" | "2",
  targetDate: string,
  startDate: string
): number => {
  if (typeof window === "undefined" || !targetDate || !startDate) return 0;
  if (targetDate <= startDate) return 0;

  let totalDeaths = 0;
  try {
    let curr = startDate;
    let safeguard = 0;
    while (curr < targetDate && safeguard < 400) {
      safeguard++;
      const candidateKeys = [
        `kf_joint_${farmId}_${curr}`,
        `kf_joint_${curr}_${farmId}`,
        `kf_kv_joint_${farmId}_${curr}`,
        `kf_kv_joint_${curr}_${farmId}`
      ];
      for (const k of candidateKeys) {
        const cached = localStorage.getItem(k);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && Number(parsed.deaths) > 0) {
              totalDeaths += Number(parsed.deaths);
              break;
            }
          } catch {}
        }
      }
      curr = addDaysToLocalDateString(curr, 1);
    }
  } catch (e) {
    console.warn("Error calculating cumulative deaths:", e);
  }

  return totalDeaths;
};

/**
 * Computes automatic flock metrics for a specific date:
 * - Age in days & weeks (increases automatically day-by-day from startDate)
 * - Birds count at the beginning of the day (starts from previous day's end, or initialBirds minus prior deaths)
 */
export const calculateFlockMetricsForDate = (
  targetDate: string,
  farmId: "1" | "2"
): {
  ageDays: number;
  ageWeeks: number;
  birdsStart: number;
  baseline: FlockBaseline;
  cumulativePriorDeaths: number;
} => {
  const baseline = getFlockBaseline(farmId);
  const effDate = targetDate || getLocalDateString();
  const effStartDate = baseline.startDate || effDate;

  // 1. Calculate Age automatically day by day
  let dayDiff = 0;
  try {
    const targetTime = new Date(`${effDate}T12:00:00`).getTime();
    const startTime = new Date(`${effStartDate}T12:00:00`).getTime();
    dayDiff = Math.max(0, Math.floor((targetTime - startTime) / (1000 * 60 * 60 * 24)));
  } catch {
    dayDiff = 0;
  }

  let ageDays = baseline.initialAgeDays + dayDiff;

  // 2. Calculate birdsStart
  let birdsStart = baseline.initialBirds;
  let cumulativePriorDeaths = 0;

  if (typeof window !== "undefined") {
    // Check backwards day by day up to 30 days to find the most recent prior day's alive flock
    let foundPrior = false;
    for (let back = 1; back <= 30; back++) {
      const priorDate = addDaysToLocalDateString(effDate, -back);
      const candidateKeys = [
        `kf_joint_${farmId}_${priorDate}`,
        `kf_joint_${priorDate}_${farmId}`,
        `kf_kv_joint_${farmId}_${priorDate}`,
        `kf_kv_joint_${priorDate}_${farmId}`
      ];
      for (const k of candidateKeys) {
        const raw = localStorage.getItem(k);
        if (raw) {
          try {
            const p = JSON.parse(raw);
            if (p && (Number(p.birdsEnd) > 0 || Number(p.birdsStart) > 0)) {
              const yEnd = Number(p.birdsEnd);
              const yStart = Number(p.birdsStart);
              const yDeaths = Number(p.deaths) || 0;
              const effectiveEnd = yEnd > 0 ? yEnd : Math.max(0, yStart - yDeaths);
              if (effectiveEnd > 0) {
                // Subtract any deaths between priorDate and effDate
                const intermediateDeaths = calculateCumulativeDeathsBeforeDate(farmId, effDate, priorDate);
                birdsStart = Math.max(0, effectiveEnd - intermediateDeaths);
                if (p.ageDays && Number(p.ageDays) > 0) {
                  ageDays = Number(p.ageDays) + back;
                }
                foundPrior = true;
                break;
              }
            }
          } catch {}
        }
      }
      if (foundPrior) break;
    }

    if (!foundPrior) {
      cumulativePriorDeaths = calculateCumulativeDeathsBeforeDate(farmId, effDate, effStartDate);
      birdsStart = Math.max(0, baseline.initialBirds - cumulativePriorDeaths);
    }
  }

  // Safeguard: birdsStart should never fall to 0 if initialBirds was set
  if (birdsStart <= 0 && baseline.initialBirds > 0) {
    birdsStart = baseline.initialBirds;
  }

  const ageWeeks = parseFloat((ageDays / 7).toFixed(1));

  return {
    ageDays,
    ageWeeks,
    birdsStart,
    baseline,
    cumulativePriorDeaths,
  };
};

/**
 * Creates a fresh DailyJointData for a given date with automatic bird count and age
 * while resetting daily operations (deaths, feed, water, eggs) to 0.
 */
export const createAutoCalculatedJointData = (
  targetDate: string,
  farmId: "1" | "2"
): DailyJointData => {
  const def = createDefaultDailyJointData(targetDate, farmId);
  const metrics = calculateFlockMetricsForDate(targetDate, farmId);

  return {
    ...def,
    date: targetDate,
    farmId,
    ageDays: metrics.ageDays,
    ageWeeks: metrics.ageWeeks,
    birdsStart: metrics.birdsStart,
    deaths: 0,
    birdsEnd: metrics.birdsStart,
    feedConsumed: 0,
    waterConsumed: 0,
    tempMax: 0,
    tempMin: 0,
    humidity: 0,
    eggRed: 0,
    eggDirty: 0,
    eggRough: 0,
    eggPale: 0,
    eggBroken: 0,
    eggDamaged: 0,
    eggTotal: 0,
  };
};

/**
 * Completely resets flock baselines back to unconfigured state for factory reset.
 */
export const resetFlockBaselines = (): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("kf_flock_baseline_1");
    localStorage.removeItem("kf_flock_baseline_2");
    saveLocalKv("kf_flock_baseline_1", null).catch(() => {});
    saveLocalKv("kf_flock_baseline_2", null).catch(() => {});
  } catch (err) {
    console.warn("Failed resetting flock baselines:", err);
  }
};
