import { EggFloorData, EggSortingData, DailyJointData, FeedInventoryData, FeedDayUsage, TreatmentUsage } from "../types";

const FLOORS = ["السادس", "الخامس", "الرابع", "الثالث", "الثاني", "الأول"];

export const createDefaultEggSortingData = (date: string): EggSortingData => {
  return {
    date,
    hall1: FLOORS.map((floor) => ({
      floor,
      red: 0,
      pale: 0,
      rough: 0,
      broken: 0,
      dirty: 0,
      damaged: 0,
    })),
    hall2: FLOORS.map((floor) => ({
      floor,
      red: 0,
      pale: 0,
      rough: 0,
      broken: 0,
      dirty: 0,
      damaged: 0,
    })),
    hall1CollectionStart: "",
    hall1CollectionEnd: "",
    hall2CollectionStart: "",
    hall2CollectionEnd: "",
  };
};

export const createDefaultDailyJointData = (date: string, farmId: "1" | "2"): DailyJointData => {
  return {
    date,
    farmId,
    ageDays: 0,
    ageWeeks: 0,
    birdsStart: 0,
    deaths: 0,
    birdsEnd: 0,
    feedConsumed: 0,
    waterConsumed: 0,
    lightsOnTime: "",
    lightsOffTime: "",
    treatmentUsages: [],
    feedTreatmentUsages: [],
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
    notes: "",
  };
};

export const createDefaultFeedInventoryData = (monthName: string = "تموز (يوليو) 2026"): FeedInventoryData => {
  const usages: FeedDayUsage[] = [];
  
  for (let d = 1; d <= 31; d++) {
    usages.push({
      day: d,
      corn: 0,
      soya: 0,
      bran: 0,
      oil: 0,
      premix: 0,
      limestone: 0,
      preActive: 0,
      preGrowth: 0,
      antiToxin: 0,
      antiPlus: 0,
      lysine: 0,
      selCage: 0,
      mcp: 0,
    });
  }

  return {
    monthName,
    siloCornInitial: 0,
    siloSoyaInitial: 0,
    siloLimestoneInitial: 0,
    usages,
  };
};

/**
 * Ensures egg sorting data always has valid hall1 and hall2 arrays with all 6 floors.
 * Prevents any "Cannot read properties of undefined (reading 'reduce')" runtime crashes.
 */
export const normalizeEggSortingData = (raw: any, date: string = ""): EggSortingData => {
  const targetDate = raw?.date || date || "";
  const def = createDefaultEggSortingData(targetDate);
  if (!raw || typeof raw !== "object") return def;

  const normalizeHall = (hallList: any, defHall: EggFloorData[]): EggFloorData[] => {
    if (!Array.isArray(hallList) || hallList.length === 0) return defHall;
    return defHall.map((defRow, idx) => {
      const match = hallList.find((r: any) => r && r.floor === defRow.floor) || hallList[idx];
      if (!match) return defRow;
      return {
        floor: defRow.floor,
        red: Number(match.red) || 0,
        pale: Number(match.pale) || 0,
        rough: Number(match.rough) || 0,
        broken: Number(match.broken) || 0,
        dirty: Number(match.dirty) || 0,
        damaged: Number(match.damaged) || 0,
      };
    });
  };

  return {
    ...def,
    ...raw,
    date: targetDate,
    hall1: normalizeHall(raw.hall1, def.hall1),
    hall2: normalizeHall(raw.hall2, def.hall2),
    hall1CollectionStart: typeof raw.hall1CollectionStart === "string" ? raw.hall1CollectionStart : "",
    hall1CollectionEnd: typeof raw.hall1CollectionEnd === "string" ? raw.hall1CollectionEnd : "",
    hall2CollectionStart: typeof raw.hall2CollectionStart === "string" ? raw.hall2CollectionStart : "",
    hall2CollectionEnd: typeof raw.hall2CollectionEnd === "string" ? raw.hall2CollectionEnd : "",
  };
};

export const normalizeDailyJointData = (raw: any, date: string = "", farmId: "1" | "2" = "1"): DailyJointData => {
  const def = createDefaultDailyJointData(date, farmId);
  if (!raw || typeof raw !== "object") return def;
  return {
    ...def,
    ...raw,
    lightsOnTime: typeof raw.lightsOnTime === "string" ? raw.lightsOnTime : "",
    lightsOffTime: typeof raw.lightsOffTime === "string" ? raw.lightsOffTime : "",
    treatmentUsages: normalizeTreatmentUsages(raw.treatmentUsages),
    feedTreatmentUsages: normalizeTreatmentUsages(raw.feedTreatmentUsages),
  };
};

const normalizeTreatmentUsages = (value: unknown): TreatmentUsage[] => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      id: typeof entry.id === "string" ? entry.id : undefined,
      name: typeof entry.name === "string" ? entry.name.trim() : "",
      amount: Math.max(0, Number(entry.amount) || 0),
      unit: typeof entry.unit === "string" && entry.unit.trim() ? entry.unit : "مل",
      details: typeof entry.details === "string" ? entry.details : "",
    }))
    .filter((entry) => entry.name || entry.amount > 0);
};

export const hasBirdMovementData = (d?: Partial<DailyJointData> | null): boolean => {
  if (!d) return false;
  return (
    (Number(d.birdsStart) || 0) > 0 ||
    (Number(d.deaths) || 0) > 0 ||
    (Number(d.birdsEnd) || 0) > 0 ||
    (Number(d.ageDays) || 0) > 0 ||
    (Number(d.feedConsumed) || 0) > 0 ||
    (Number(d.waterConsumed) || 0) > 0 ||
    (Number(d.tempMax) || 0) > 0 ||
    (Number(d.tempMin) || 0) > 0 ||
    (Number(d.humidity) || 0) > 0
  );
};

export const hasEggProductionData = (d?: Partial<DailyJointData> | null): boolean => {
  if (!d) return false;
  return (
    (Number(d.eggTotal) || 0) > 0 ||
    (Number(d.eggRed) || 0) > 0 ||
    (Number(d.eggPale) || 0) > 0 ||
    (Number(d.eggDirty) || 0) > 0 ||
    (Number(d.eggRough) || 0) > 0 ||
    (Number(d.eggBroken) || 0) > 0 ||
    (Number(d.eggDamaged) || 0) > 0
  );
};

export const mergeDailyJointData = (
  base?: Partial<DailyJointData> | null,
  incoming?: Partial<DailyJointData> | null
): DailyJointData => {
  const targetDate = incoming?.date || base?.date || "";
  const farmId = (incoming?.farmId || base?.farmId || "1") as "1" | "2";
  const def = createDefaultDailyJointData(targetDate, farmId);

  if (!base && !incoming) return def;
  if (!base) return { ...def, ...incoming, date: targetDate, farmId };
  if (!incoming) return { ...def, ...base, date: targetDate, farmId };

  // CRITICAL: If base belongs to a different date than targetDate, DO NOT MERGE base's operational metrics!
  // Daily operational fields (deaths, feed, water, eggs, weather) belong strictly to their specific calendar date.
  if (base.date && targetDate && base.date !== targetDate) {
    return { ...def, ...incoming, date: targetDate, farmId };
  }

  const merged: DailyJointData = {
    ...def,
    ...base,
    ...incoming,
    date: targetDate,
    farmId,
  };

  // 1. Granular Bird Movement & Environment Field Preservation:
  // If base has positive recorded values but incoming has 0 or undefined, preserve base's numbers!
  if ((Number(base.deaths) || 0) > 0 && !(Number(incoming.deaths) > 0)) {
    merged.deaths = base.deaths!;
  }
  if ((Number(base.feedConsumed) || 0) > 0 && !(Number(incoming.feedConsumed) > 0)) {
    merged.feedConsumed = base.feedConsumed!;
  }
  if ((Number(base.waterConsumed) || 0) > 0 && !(Number(incoming.waterConsumed) > 0)) {
    merged.waterConsumed = base.waterConsumed!;
  }
  if ((Number(base.tempMax) || 0) > 0 && !(Number(incoming.tempMax) > 0)) {
    merged.tempMax = base.tempMax!;
  }
  if ((Number(base.tempMin) || 0) > 0 && !(Number(incoming.tempMin) > 0)) {
    merged.tempMin = base.tempMin!;
  }
  if ((Number(base.humidity) || 0) > 0 && !(Number(incoming.humidity) > 0)) {
    merged.humidity = base.humidity!;
  }
  if ((Number(base.birdsStart) || 0) > 0 && !(Number(incoming.birdsStart) > 0)) {
    merged.birdsStart = base.birdsStart!;
  }
  if ((Number(base.ageDays) || 0) > 0 && !(Number(incoming.ageDays) > 0)) {
    merged.ageDays = base.ageDays!;
    merged.ageWeeks = base.ageWeeks!;
  }
  if (base.notes && !incoming.notes) merged.notes = base.notes;
  if (base.workerName && !incoming.workerName) merged.workerName = base.workerName;
  if (base.imageUrl && !incoming.imageUrl) merged.imageUrl = base.imageUrl;

  // 2. Granular Egg Production Field Preservation:
  // If base has recorded egg numbers but incoming has 0 or undefined, preserve base's numbers!
  if ((Number(base.eggRed) || 0) > 0 && !(Number(incoming.eggRed) > 0)) merged.eggRed = base.eggRed!;
  if ((Number(base.eggDirty) || 0) > 0 && !(Number(incoming.eggDirty) > 0)) merged.eggDirty = base.eggDirty!;
  if ((Number(base.eggRough) || 0) > 0 && !(Number(incoming.eggRough) > 0)) merged.eggRough = base.eggRough!;
  if ((Number(base.eggPale) || 0) > 0 && !(Number(incoming.eggPale) > 0)) merged.eggPale = base.eggPale!;
  if ((Number(base.eggBroken) || 0) > 0 && !(Number(incoming.eggBroken) > 0)) merged.eggBroken = base.eggBroken!;
  if ((Number(base.eggDamaged) || 0) > 0 && !(Number(incoming.eggDamaged) > 0)) merged.eggDamaged = base.eggDamaged!;

  // Recalculate end bird count if birdsStart is available
  if (merged.birdsStart > 0) {
    merged.birdsEnd = Math.max(0, merged.birdsStart - (merged.deaths || 0));
  } else if ((Number(base.birdsEnd) || 0) > 0 && !(Number(incoming.birdsEnd) > 0)) {
    merged.birdsEnd = base.birdsEnd!;
  }

  // Recalculate egg total
  const calculatedEggTotal =
    (merged.eggRed || 0) +
    (merged.eggDirty || 0) +
    (merged.eggRough || 0) +
    (merged.eggPale || 0) +
    (merged.eggBroken || 0) +
    (merged.eggDamaged || 0);
  if (calculatedEggTotal > 0 || !merged.eggTotal) {
    merged.eggTotal = calculatedEggTotal;
  }

  merged.version = Math.max(Number(base.version) || 0, Number(incoming.version) || 0) + 1;
  merged.updatedAt = Date.now();

  return merged;
};

export const normalizeFeedInventoryData = (raw: any, monthName: string = ""): FeedInventoryData => {
  const def = createDefaultFeedInventoryData(monthName);
  if (!raw || typeof raw !== "object") return def;
  return {
    ...def,
    ...raw,
    usages: Array.isArray(raw.usages) && raw.usages.length > 0 ? raw.usages : def.usages,
    feedTreatmentInventory: Array.isArray(raw.feedTreatmentInventory) ? raw.feedTreatmentInventory.map((item: any, index: number) => ({
      id: typeof item?.id === "string" && item.id ? item.id : `feed-treatment-${index}`,
      name: typeof item?.name === "string" ? item.name : "",
      unit: item?.unit === "طن" ? "طن" : "كجم",
      initialStock: Math.max(0, Number(item?.initialStock) || 0),
      stock: Math.max(0, Number(item?.stock) || 0),
      consumed: Math.max(0, Number(item?.consumed) || 0),
      details: typeof item?.details === "string" ? item.details : "",
    })) : [],
  };
};
