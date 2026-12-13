import { EggSortingData, DailyJointData, FeedInventoryData } from "../../types";
import { getEggSortingFromDb, getJointReportFromDb, getLocalDateString } from "../db";
import { createDefaultEggSortingData, createDefaultDailyJointData } from "../defaultData";
import { calculateFlockMetricsForDate } from "../flockManagement";

/**
 * Calculate array of date strings for the past N days ending at endDateStr (inclusive)
 */
export function getDateRange(endDateStr: string, daysCount: number): string[] {
  let base = new Date(endDateStr);
  if (isNaN(base.getTime())) base = new Date();
  const dates: string[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${day}`);
  }
  return dates;
}

/**
 * Calculate all date strings for a specific month (e.g., '2026-10')
 */
export function getMonthDates(yearMonth: string): string[] {
  const parts = yearMonth.split("-");
  const year = parseInt(parts[0], 10) || new Date().getFullYear();
  const month = parseInt(parts[1], 10) || (new Date().getMonth() + 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    dates.push(dStr);
  }
  return dates;
}

/**
 * Helper to fetch egg sorting record from memory, localStorage, or server DB
 * If no floor breakdown exists but hall logs exist, synthesizes from daily joint production
 */
export async function fetchEggSortingForDate(dateStr: string, fallback?: EggSortingData): Promise<EggSortingData> {
  // 1. If fallback matches date and has real floor entries, use it
  if (fallback && (fallback.date === dateStr || !fallback.date)) {
    const hasData = (fallback.hall1 && fallback.hall1.some(f => (f.red || 0) + (f.broken || 0) + (f.damaged || 0) > 0)) ||
                    (fallback.hall2 && fallback.hall2.some(f => (f.red || 0) + (f.broken || 0) + (f.damaged || 0) > 0));
    if (hasData) {
      return { ...fallback, date: dateStr };
    }
  }

  // 2. Fetch from DB/Server
  try {
    const record = await getEggSortingFromDb(dateStr);
    if (record && ((record.hall1 && record.hall1.length > 0) || (record.hall2 && record.hall2.length > 0))) {
      return record;
    }
  } catch (e) {}

  // 3. Fallback to direct localStorage checks
  if (typeof window !== "undefined") {
    try {
      const candidateKeys = [
        `kf_egg_sorting_${dateStr}`,
        `kf_kv_egg_sorting_${dateStr}`
      ];
      for (const k of candidateKeys) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.hall1 || parsed.hall2)) {
            return { ...parsed, date: dateStr };
          }
        }
      }
    } catch (e) {}
  }

  if (fallback && fallback.date === dateStr) {
    return fallback;
  }

  // 4. Synchronize from daily hall production logs if hall workers entered egg totals
  try {
    const j1 = await fetchJointReportForDate(dateStr, "1");
    const j2 = await fetchJointReportForDate(dateStr, "2");
    if ((j1.eggTotal || 0) > 0 || (j2.eggTotal || 0) > 0) {
      const def = createDefaultEggSortingData(dateStr);
      if ((j1.eggTotal || 0) > 0 && def.hall1[0]) {
        def.hall1[0].red = j1.eggRed || Math.max(0, (j1.eggTotal || 0) - (j1.eggBroken || 0) - (j1.eggDamaged || 0) - (j1.eggDirty || 0));
        def.hall1[0].pale = j1.eggPale || 0;
        def.hall1[0].rough = j1.eggRough || 0;
        def.hall1[0].broken = j1.eggBroken || 0;
        def.hall1[0].dirty = j1.eggDirty || 0;
        def.hall1[0].damaged = j1.eggDamaged || 0;
      }
      if ((j2.eggTotal || 0) > 0 && def.hall2[0]) {
        def.hall2[0].red = j2.eggRed || Math.max(0, (j2.eggTotal || 0) - (j2.eggBroken || 0) - (j2.eggDamaged || 0) - (j2.eggDirty || 0));
        def.hall2[0].pale = j2.eggPale || 0;
        def.hall2[0].rough = j2.eggRough || 0;
        def.hall2[0].broken = j2.eggBroken || 0;
        def.hall2[0].dirty = j2.eggDirty || 0;
        def.hall2[0].damaged = j2.eggDamaged || 0;
      }
      return def;
    }
  } catch (e) {}

  return createDefaultEggSortingData(dateStr);
}

/**
 * Synchronize and load 7 days of real Egg Sorting records
 */
export async function syncWeeklyEggData(endDateStr: string, activeEggSorting?: EggSortingData): Promise<EggSortingData[]> {
  const dates = getDateRange(endDateStr, 7);
  const results: EggSortingData[] = [];

  for (const d of dates) {
    const isToday = activeEggSorting && (activeEggSorting.date === d || !activeEggSorting.date);
    const data = await fetchEggSortingForDate(d, isToday ? activeEggSorting : undefined);
    results.push(data);
  }

  return results;
}

/**
 * Synchronize and load all days of the month for Egg Sorting records
 */
export async function syncMonthlyEggData(yearMonth: string, activeEggSorting?: EggSortingData): Promise<EggSortingData[]> {
  const dates = getMonthDates(yearMonth);
  const results: EggSortingData[] = [];

  for (const d of dates) {
    const isToday = activeEggSorting && activeEggSorting.date === d;
    const data = await fetchEggSortingForDate(d, isToday ? activeEggSorting : undefined);
    results.push(data);
  }

  return results;
}

/**
 * Helper to fetch Joint Report for a hall from DB and localStorage
 */
export async function fetchJointReportForDate(dateStr: string, hall: "1" | "2", fallback?: DailyJointData): Promise<DailyJointData> {
  // 1. Direct active fallback if matching
  if (fallback && (fallback.date === dateStr || !fallback.date)) {
    if ((fallback.birdsStart || 0) > 0 || (fallback.deaths || 0) > 0 || (fallback.eggTotal || 0) > 0) {
      return { ...fallback, date: dateStr, farmId: hall };
    }
  }

  // 2. Fetch from DB
  try {
    const record = await getJointReportFromDb(dateStr, hall);
    if (record && ((record.birdsStart || 0) > 0 || (record.eggTotal || 0) > 0 || (record.deaths || 0) > 0)) {
      return record;
    }
  } catch (e) {}

  // 3. Fallback to localStorage keys
  if (typeof window !== "undefined") {
    try {
      const candidates = [
        `kf_joint_${hall}_${dateStr}`,
        `kf_joint_${dateStr}_${hall}`,
        `kf_kv_joint_${hall}_${dateStr}`,
        `kf_kv_joint_${dateStr}_${hall}`
      ];
      for (const k of candidates) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && ((parsed.birdsStart || 0) > 0 || (parsed.deaths || 0) > 0 || (parsed.eggTotal || 0) > 0)) {
            return { ...parsed, date: dateStr, farmId: hall };
          }
        }
      }
    } catch (e) {}
  }

  if (fallback && (fallback.date === dateStr || !fallback.date)) {
    return { ...fallback, date: dateStr, farmId: hall };
  }

  return createDefaultDailyJointData(dateStr, hall);
}

export interface DayJointPair {
  date: string;
  hall1: DailyJointData;
  hall2: DailyJointData;
}

/**
 * Synchronize and load 7 days of real Birds & Mortality records for Hall 1 & 2
 * Sequentially propagates alive flock numbers across days so reports never show 0 birds
 */
export async function syncWeeklyBirdsData(endDateStr: string, activeJ1?: DailyJointData, activeJ2?: DailyJointData): Promise<DayJointPair[]> {
  const dates = getDateRange(endDateStr, 7);
  const results: DayJointPair[] = [];

  const initMetricsH1 = calculateFlockMetricsForDate(dates[0], "1");
  const initMetricsH2 = calculateFlockMetricsForDate(dates[0], "2");

  let lastH1End = initMetricsH1.birdsStart;
  let lastH2End = initMetricsH2.birdsStart;
  let lastH1Age = initMetricsH1.ageDays;
  let lastH2Age = initMetricsH2.ageDays;

  for (const d of dates) {
    const isToday = (activeJ1 && (activeJ1.date === d || !activeJ1.date)) || (activeJ2 && (activeJ2.date === d || !activeJ2.date));
    let h1 = await fetchJointReportForDate(d, "1", isToday ? activeJ1 : undefined);
    let h2 = await fetchJointReportForDate(d, "2", isToday ? activeJ2 : undefined);

    // Carry forward flock counts if a day has 0 starting birds
    if ((h1.birdsStart || 0) === 0) {
      const autoH1 = calculateFlockMetricsForDate(d, "1");
      h1.birdsStart = lastH1End > 0 ? lastH1End : autoH1.birdsStart;
      h1.birdsEnd = Math.max(0, h1.birdsStart - (h1.deaths || 0));
      h1.ageDays = lastH1Age > 0 ? lastH1Age + 1 : autoH1.ageDays;
      h1.ageWeeks = parseFloat(((h1.ageDays) / 7).toFixed(1));
    }
    if ((h2.birdsStart || 0) === 0) {
      const autoH2 = calculateFlockMetricsForDate(d, "2");
      h2.birdsStart = lastH2End > 0 ? lastH2End : autoH2.birdsStart;
      h2.birdsEnd = Math.max(0, h2.birdsStart - (h2.deaths || 0));
      h2.ageDays = lastH2Age > 0 ? lastH2Age + 1 : autoH2.ageDays;
      h2.ageWeeks = parseFloat(((h2.ageDays) / 7).toFixed(1));
    }

    if ((h1.birdsEnd || 0) > 0) lastH1End = h1.birdsEnd;
    else if ((h1.birdsStart || 0) > 0) lastH1End = Math.max(0, h1.birdsStart - (h1.deaths || 0));

    if ((h2.birdsEnd || 0) > 0) lastH2End = h2.birdsEnd;
    else if ((h2.birdsStart || 0) > 0) lastH2End = Math.max(0, h2.birdsStart - (h2.deaths || 0));

    if ((h1.ageDays || 0) > 0) lastH1Age = h1.ageDays;
    if ((h2.ageDays || 0) > 0) lastH2Age = h2.ageDays;

    results.push({ date: d, hall1: h1, hall2: h2 });
  }

  return results;
}

/**
 * Synchronize and load all days of the month for Birds & Mortality records
 * Sequentially propagates alive flock numbers across days so reports never show 0 birds
 */
export async function syncMonthlyBirdsData(yearMonth: string, activeJ1?: DailyJointData, activeJ2?: DailyJointData): Promise<DayJointPair[]> {
  const dates = getMonthDates(yearMonth);
  const results: DayJointPair[] = [];

  const initMetricsH1 = calculateFlockMetricsForDate(dates[0], "1");
  const initMetricsH2 = calculateFlockMetricsForDate(dates[0], "2");

  let lastH1End = initMetricsH1.birdsStart;
  let lastH2End = initMetricsH2.birdsStart;
  let lastH1Age = initMetricsH1.ageDays;
  let lastH2Age = initMetricsH2.ageDays;

  for (const d of dates) {
    const isToday = (activeJ1 && activeJ1.date === d) || (activeJ2 && activeJ2.date === d);
    let h1 = await fetchJointReportForDate(d, "1", isToday ? activeJ1 : undefined);
    let h2 = await fetchJointReportForDate(d, "2", isToday ? activeJ2 : undefined);

    // Carry forward flock counts if a day has 0 starting birds
    if ((h1.birdsStart || 0) === 0) {
      const autoH1 = calculateFlockMetricsForDate(d, "1");
      h1.birdsStart = lastH1End > 0 ? lastH1End : autoH1.birdsStart;
      h1.birdsEnd = Math.max(0, h1.birdsStart - (h1.deaths || 0));
      h1.ageDays = lastH1Age > 0 ? lastH1Age + 1 : autoH1.ageDays;
      h1.ageWeeks = parseFloat(((h1.ageDays) / 7).toFixed(1));
    }
    if ((h2.birdsStart || 0) === 0) {
      const autoH2 = calculateFlockMetricsForDate(d, "2");
      h2.birdsStart = lastH2End > 0 ? lastH2End : autoH2.birdsStart;
      h2.birdsEnd = Math.max(0, h2.birdsStart - (h2.deaths || 0));
      h2.ageDays = lastH2Age > 0 ? lastH2Age + 1 : autoH2.ageDays;
      h2.ageWeeks = parseFloat(((h2.ageDays) / 7).toFixed(1));
    }

    if ((h1.birdsEnd || 0) > 0) lastH1End = h1.birdsEnd;
    else if ((h1.birdsStart || 0) > 0) lastH1End = Math.max(0, h1.birdsStart - (h1.deaths || 0));

    if ((h2.birdsEnd || 0) > 0) lastH2End = h2.birdsEnd;
    else if ((h2.birdsStart || 0) > 0) lastH2End = Math.max(0, h2.birdsStart - (h2.deaths || 0));

    if ((h1.ageDays || 0) > 0) lastH1Age = h1.ageDays;
    if ((h2.ageDays || 0) > 0) lastH2Age = h2.ageDays;

    results.push({ date: d, hall1: h1, hall2: h2 });
  }

  return results;
}

