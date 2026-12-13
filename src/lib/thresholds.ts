export type HallId = "1" | "2";

export interface ProjectThresholds {
  tempMin: number;
  tempMax: number;
  minHumid: number;
  maxHumid: number;
  mortalityPercent: number;
  flockTotal: number;
  sirenEnabled: boolean;
}

const DEFAULT_THRESHOLDS: ProjectThresholds = {
  tempMin: 18,
  tempMax: 32,
  minHumid: 40,
  maxHumid: 75,
  mortalityPercent: 0.15,
  flockTotal: 25000,
  sirenEnabled: true,
};

const HALL_KEY_PREFIX = "kf_threshold_hall_";

const readNumber = (key: string, fallback: number): number => {
  const stored = localStorage.getItem(key);
  if (stored === null || stored.trim() === "") return fallback;
  const value = Number(stored);
  return Number.isFinite(value) ? value : fallback;
};

const readBoolean = (key: string, fallback: boolean): boolean => {
  const value = localStorage.getItem(key);
  return value === null ? fallback : value !== "false";
};

export function getProjectThresholds(hallId?: HallId): ProjectThresholds {
  const defaults = { ...DEFAULT_THRESHOLDS };
  if (typeof window === "undefined") return defaults;

  // Hall-specific settings win; older global keys remain a safe fallback.
  const prefix = hallId ? `${HALL_KEY_PREFIX}${hallId}_` : "";
  return {
    tempMin: readNumber(`${prefix}temp_min`, readNumber("kf_threshold_temp_min", defaults.tempMin)),
    tempMax: readNumber(`${prefix}temp_max`, readNumber("kf_threshold_temp", defaults.tempMax)),
    minHumid: readNumber(`${prefix}min_humid`, readNumber("kf_threshold_min_humid", defaults.minHumid)),
    maxHumid: readNumber(`${prefix}max_humid`, readNumber("kf_threshold_max_humid", defaults.maxHumid)),
    mortalityPercent: readNumber(`${prefix}mortality`, readNumber("kf_threshold_mortality", defaults.mortalityPercent)),
    flockTotal: readNumber(`${prefix}flock_total`, readNumber("kf_flock_total", defaults.flockTotal)),
    sirenEnabled: readBoolean(`${prefix}siren_enabled`, readBoolean("kf_siren_enabled", defaults.sirenEnabled)),
  };
}

export function saveProjectThresholds(thresholds: Partial<ProjectThresholds>, hallId?: HallId) {
  if (typeof window === "undefined") return;

  const prefix = hallId ? `${HALL_KEY_PREFIX}${hallId}_` : "";
  if (thresholds.tempMin !== undefined) localStorage.setItem(`${prefix}temp_min`, String(thresholds.tempMin));
  if (thresholds.tempMax !== undefined) localStorage.setItem(`${prefix}temp_max`, String(thresholds.tempMax));
  if (thresholds.minHumid !== undefined) localStorage.setItem(`${prefix}min_humid`, String(thresholds.minHumid));
  if (thresholds.maxHumid !== undefined) localStorage.setItem(`${prefix}max_humid`, String(thresholds.maxHumid));
  if (thresholds.mortalityPercent !== undefined) localStorage.setItem(`${prefix}mortality`, String(thresholds.mortalityPercent));
  if (thresholds.flockTotal !== undefined) localStorage.setItem(`${prefix}flock_total`, String(thresholds.flockTotal));
  if (thresholds.sirenEnabled !== undefined) localStorage.setItem(`${prefix}siren_enabled`, String(thresholds.sirenEnabled));

  window.dispatchEvent(new Event("storage"));
  window.dispatchEvent(new CustomEvent("thresholds-updated", { detail: { hallId, thresholds: getProjectThresholds(hallId) } }));
}

export function evaluateThresholdViolations(data: {
  tempMax?: number;
  humidity?: number;
  deaths?: number;
  birdsStart?: number;
}, hallId?: HallId) {
  const thresholds = getProjectThresholds(hallId);
  const flockTotal = data.birdsStart && data.birdsStart > 0 ? data.birdsStart : thresholds.flockTotal;
  const maxAllowedDeaths = Math.round(flockTotal * (thresholds.mortalityPercent / 100));
  const violations: { type: "temp" | "humidity" | "mortality"; message: string }[] = [];

  if (data.tempMax !== undefined && data.tempMax > 0) {
    if (data.tempMax < thresholds.tempMin) {
      violations.push({ type: "temp", message: `🥶 درجة الحرارة (${data.tempMax} °م) أقل من الحد الأدنى للقاعة${hallId ? ` ${hallId}` : ""} (${thresholds.tempMin} °م)!` });
    } else if (data.tempMax > thresholds.tempMax) {
      violations.push({ type: "temp", message: `🚨 درجة الحرارة (${data.tempMax} °م) تتجاوز الحد الأقصى للقاعة${hallId ? ` ${hallId}` : ""} (${thresholds.tempMax} °م)!` });
    }
  }

  if (data.humidity !== undefined && data.humidity > 0) {
    if (data.humidity < thresholds.minHumid) {
      violations.push({ type: "humidity", message: `💧 رطوبة القاعة${hallId ? ` ${hallId}` : ""} (${data.humidity}%) أقل من الحد المقبول (${thresholds.minHumid}%)!` });
    } else if (data.humidity > thresholds.maxHumid) {
      violations.push({ type: "humidity", message: `💧 رطوبة القاعة${hallId ? ` ${hallId}` : ""} (${data.humidity}%) أعلى من الحد المقبول (${thresholds.maxHumid}%)!` });
    }
  }

  if (data.deaths !== undefined && data.deaths > maxAllowedDeaths) {
    violations.push({ type: "mortality", message: `⚠️ عدد الهلاكات${hallId ? ` في القاعة ${hallId}` : ""} (${data.deaths} طير) يتجاوز عتبة النفوق المقبولة (${maxAllowedDeaths} طير - ${thresholds.mortalityPercent}%)!` });
  }

  return { hasViolation: violations.length > 0, violations, thresholds, maxAllowedDeaths };
}
