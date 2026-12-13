import React, { useState, useEffect, useMemo } from "react";
import { ShieldAlert, Volume2, VolumeX, Bell, AlertTriangle, CheckCircle, Database, Save, Thermometer, Droplets, Activity, Music, Sliders, Search, Zap, Calendar, Clock } from "lucide-react";
import { DailyJointData } from "../types";
import { saveProjectThresholds, getProjectThresholds, HallId, ProjectThresholds } from "../lib/thresholds";
import { 
  playLoudWorkerAlertSound, 
  playSirenSound as audioPlaySirenSound,
  startEmergencySirenLoop,
  stopEmergencySirenLoop,
  playSyncNotificationSound,
  AUDIO_STORAGE_KEYS 
} from "../lib/audio";
import { useResponsive } from "../lib/hooks/useResponsive";

interface BiosecurityAlarmsProps {
  joint1?: DailyJointData;
  joint2?: DailyJointData;
}

export const BiosecurityAlarms: React.FC<BiosecurityAlarmsProps> = ({
  joint1,
  joint2,
}) => {
  const { isMobile, isLandscape } = useResponsive();

  // Threshold States: each hall has an independent set, with legacy global fallback.
  const [minTempThreshold, setMinTempThreshold] = useState<number>(() => {
    return Number(localStorage.getItem("kf_threshold_temp_min") || "18");
  });
  const [tempThreshold, setTempThreshold] = useState<number>(() => {
    return Number(localStorage.getItem("kf_threshold_temp") || "32");
  });
  const [minHumidThreshold, setMinHumidThreshold] = useState<number>(() => {
    return Number(localStorage.getItem("kf_threshold_min_humid") || "40");
  });
  const [maxHumidThreshold, setMaxHumidThreshold] = useState<number>(() => {
    return Number(localStorage.getItem("kf_threshold_max_humid") || "75");
  });
  const [mortalityThreshold, setMortalityThreshold] = useState<number>(() => {
    return Number(localStorage.getItem("kf_threshold_mortality") || "0.15");
  });
  const [hallFlockTotals, setHallFlockTotals] = useState<Record<"1" | "2", number>>(() => {
    const legacyTotal = Number(localStorage.getItem("kf_flock_total")) || 25000;
    return {
      "1": Number(localStorage.getItem("kf_flock_total_hall_1")) || joint1?.birdsStart || Math.ceil(legacyTotal / 2),
      "2": Number(localStorage.getItem("kf_flock_total_hall_2")) || joint2?.birdsStart || Math.floor(legacyTotal / 2),
    };
  });
  const [sirenEnabled, setSirenEnabled] = useState<boolean>(() => {
    return getProjectThresholds("1").sirenEnabled;
  });
  const [hallThresholds, setHallThresholds] = useState<Record<HallId, ProjectThresholds>>(() => ({
    "1": getProjectThresholds("1"),
    "2": getProjectThresholds("2"),
  }));

  // Audio Volumes & Tone States (Separated for Alarm Siren vs Notification Chime)
  const [alarmVolume, setAlarmVolume] = useState<number>(() => {
    const val = localStorage.getItem(AUDIO_STORAGE_KEYS.ALARM_VOLUME);
    return val !== null ? Number(val) : 90;
  });
  const [alarmTone, setAlarmTone] = useState<string>(() => {
    return localStorage.getItem(AUDIO_STORAGE_KEYS.ALARM_TONE) || "industrial";
  });

  const [notifVolume, setNotifVolume] = useState<number>(() => {
    const val = localStorage.getItem(AUDIO_STORAGE_KEYS.NOTIF_VOLUME);
    return val !== null ? Number(val) : 80;
  });
  const [notifTone, setNotifTone] = useState<string>(() => {
    return localStorage.getItem(AUDIO_STORAGE_KEYS.NOTIF_TONE) || "chime";
  });

  const [testBeepFeedback, setTestBeepFeedback] = useState<string | null>(null);
  const [testNotifFeedback, setTestNotifFeedback] = useState<string | null>(null);

  // Flock Mortality Calculations
  const flockTotalInput = hallFlockTotals["1"] + hallFlockTotals["2"];
  const totalFlockBirds = flockTotalInput;
  const maxAllowedBirdDeaths = Math.round(totalFlockBirds * (mortalityThreshold / 100));
  const todayActualDeaths = (joint1?.deaths || 0) + (joint2?.deaths || 0);
  const todayActualMortalityRate = totalFlockBirds > 0 ? (todayActualDeaths / totalFlockBirds) * 100 : 0;

  // Temperature & Humidity Actuals
  const hallMetrics = [
    { id: "1" as const, label: "القاعة الأولى", flock: hallFlockTotals["1"], data: joint1 },
    { id: "2" as const, label: "القاعة الثانية", flock: hallFlockTotals["2"], data: joint2 },
  ].map((hall) => ({
    ...hall,
    temperature: hall.data?.tempMax || hall.data?.temperature || 0,
    humidity: hall.data?.humidity || 0,
    deaths: hall.data?.deaths || 0,
  }));
  const maxActualTemp = Math.max(...hallMetrics.map((hall) => hall.temperature));
  const activeHumidities = hallMetrics.map((hall) => hall.humidity).filter((humidity) => humidity > 0);
  const avgActualHumid = activeHumidities.length > 0
    ? Math.round(activeHumidities.reduce((sum, humidity) => sum + humidity, 0) / activeHumidities.length)
    : 0;

  // Trigger Status
  const isTempTriggered = hallMetrics.some((hall) => {
    const t = hallThresholds[hall.id];
    return hall.temperature > 0 && (hall.temperature > t.tempMax || hall.temperature < t.tempMin);
  });
  const isHumidityTriggered = hallMetrics.some((hall) => {
    const t = hallThresholds[hall.id];
    return hall.humidity > 0 && (hall.humidity < t.minHumid || hall.humidity > t.maxHumid);
  });
  const isMortalityTriggered = hallMetrics.some((hall) => hall.deaths > Math.round(hall.flock * (hallThresholds[hall.id].mortalityPercent / 100)));
  const isEmergency = isTempTriggered || isHumidityTriggered || isMortalityTriggered;

  useEffect(() => {
    if (isEmergency && sirenEnabled) {
      startEmergencySirenLoop(alarmVolume, alarmTone);
    } else {
      stopEmergencySirenLoop();
    }
    return () => stopEmergencySirenLoop();
  }, [isEmergency, sirenEnabled, alarmVolume, alarmTone]);

  useEffect(() => {
    const syncThresholds = () => setHallThresholds({ "1": getProjectThresholds("1"), "2": getProjectThresholds("2") });
    window.addEventListener("thresholds-updated", syncThresholds);
    window.addEventListener("storage", syncThresholds);
    return () => {
      window.removeEventListener("thresholds-updated", syncThresholds);
      window.removeEventListener("storage", syncThresholds);
    };
  }, []);

  const handleSaveAllThresholds = () => {
    saveProjectThresholds({
      tempMin: minTempThreshold,
      tempMax: tempThreshold,
      minHumid: minHumidThreshold,
      maxHumid: maxHumidThreshold,
      mortalityPercent: mortalityThreshold,
      flockTotal: totalFlockBirds,
      sirenEnabled: sirenEnabled,
    });
    (Object.keys(hallThresholds) as HallId[]).forEach((hallId) => {
      saveProjectThresholds({ ...hallThresholds[hallId], sirenEnabled }, hallId);
    });

    localStorage.setItem(AUDIO_STORAGE_KEYS.ALARM_VOLUME, String(alarmVolume));
    localStorage.setItem(AUDIO_STORAGE_KEYS.ALARM_TONE, alarmTone);
    localStorage.setItem(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, String(notifVolume));
    localStorage.setItem(AUDIO_STORAGE_KEYS.NOTIF_TONE, notifTone);

    if (sirenEnabled) audioPlaySirenSound(alarmVolume, alarmTone);

    const alertDiv = document.createElement("div");
    alertDiv.className = "fixed bottom-5 left-5 bg-emerald-600 text-white font-bold py-3 px-5 rounded-2xl text-xs shadow-2xl z-50 text-right animate-fade-in border border-emerald-400";
    alertDiv.innerText = `✓ تم حفظ وتفعيل إعدادات الأصوات والعتبات (صوت الإنذار: ${alarmVolume}% | صوت الإشعارات: ${notifVolume}%) بنجاح!`;
    document.body.appendChild(alertDiv);
    setTimeout(() => alertDiv.remove(), 4500);
  };

  return (
    <div className="space-y-3.5 text-right animate-fade-in pb-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900/60 via-indigo-950/50 to-slate-900/60 dark:from-slate-900/70 dark:via-indigo-950/60 dark:to-slate-900/70 backdrop-blur-2xl text-white p-4 rounded-2xl border border-slate-700/40 dark:border-slate-800/60 shadow-lg space-y-2.5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-700/40 dark:border-slate-800/60 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 justify-end">
              <span className="text-[10px] bg-rose-500/20 text-rose-300 font-bold px-2.5 py-0.5 rounded-full border border-rose-500/30">
                الأمن الحيوي والإنذارات البيئية
              </span>
              <h2 className="text-lg sm:text-xl font-black text-amber-400 flex items-center gap-2">
                <span>⚙️ عتبات الإنذار والأمن الحيوي</span>
                <ShieldAlert className="h-5 w-5 text-rose-400" />
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              مركز التحكم المستقل بحدود الأمان للحرارة، الرطوبة، ومعدلات النفوق اليومي للقطيع. أي تجاوز لهذه العتبات المخصصة يقوم فوراً بإطلاق التنبيهات الصوتية وتفعيل الإشعارات الحمراء في كافة الشاشات والمحركات التحليلية.
            </p>
          </div>

          <button
            onClick={handleSaveAllThresholds}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-6 py-3.5 min-h-[48px] touch-manipulation rounded-2xl text-xs sm:text-sm transition-all shadow-lg shadow-amber-500/20 active:scale-95 cursor-pointer flex items-center justify-center gap-2 shrink-0 border border-amber-300 w-full sm:w-auto"
          >
            <Save className="h-4 w-4 text-slate-950" />
            <span>حفظ وتعميم عتبات الأمان</span>
          </button>
        </div>

        {/* Quick Stats Line */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center">
          <div className="bg-slate-950/35 dark:bg-slate-950/45 backdrop-blur-md p-3 rounded-2xl border border-slate-700/30 dark:border-slate-800/50">
            <span className="text-[10px] text-slate-300 dark:text-slate-400 block mb-0.5">إجمالي القطيع المسجل</span>
            <span className="text-sm font-black font-mono text-amber-300">{totalFlockBirds.toLocaleString()} رأس</span>
          </div>
          <div className="bg-slate-950/35 dark:bg-slate-950/45 backdrop-blur-md p-3 rounded-2xl border border-slate-700/30 dark:border-slate-800/50">
            <span className="text-[10px] text-slate-300 dark:text-slate-400 block mb-0.5">حد النفوق اليومي المسموح</span>
            <span className="text-sm font-black font-mono text-rose-400">{maxAllowedBirdDeaths.toLocaleString()} طير ({mortalityThreshold}%)</span>
          </div>
          <div className="bg-slate-950/35 dark:bg-slate-950/45 backdrop-blur-md p-3 rounded-2xl border border-slate-700/30 dark:border-slate-800/50">
            <span className="text-[10px] text-slate-300 dark:text-slate-400 block mb-0.5">أقصى حرارة مسموحة</span>
            <span className="text-sm font-black font-mono text-indigo-300">{tempThreshold} °م</span>
          </div>
          <div className="bg-slate-950/35 dark:bg-slate-950/45 backdrop-blur-md p-3 rounded-2xl border border-slate-700/30 dark:border-slate-800/50">
            <span className="text-[10px] text-slate-300 dark:text-slate-400 block mb-0.5">نطاق الرطوبة الآمن</span>
            <span className="text-sm font-black font-mono text-sky-300">{minHumidThreshold}% - {maxHumidThreshold}%</span>
          </div>
        </div>
      </div>

      {/* Per-hall live cards: each hall keeps its flock and environmental alarm state together. */}
      <section aria-label="حالة القاعات والقطعان" className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {hallMetrics.map((hall) => {
          const hallThreshold = hallThresholds[hall.id];
          const hallTempAlert = hall.temperature > 0 && (hall.temperature > hallThreshold.tempMax || hall.temperature < hallThreshold.tempMin);
          const hallHumidityAlert = hall.humidity > 0 && (hall.humidity < hallThreshold.minHumid || hall.humidity > hallThreshold.maxHumid);
          const hallMortalityLimit = Math.round(hall.flock * (hallThreshold.mortalityPercent / 100));
          const hallMortalityAlert = hall.deaths > hallMortalityLimit;
          const hallAlert = hallTempAlert || hallHumidityAlert || hallMortalityAlert;
          const tone = hallAlert
            ? "rose"
            : hall.temperature === 0 && hall.humidity === 0
              ? "amber"
              : "emerald";
          const toneClasses = tone === "rose"
            ? { shell: "bg-rose-50 border-rose-200", title: "text-rose-900", icon: "bg-rose-100 text-rose-700 border-rose-200", value: "text-rose-700", badge: "bg-rose-100 text-rose-800 border-rose-200" }
            : tone === "amber"
              ? { shell: "bg-amber-50 border-amber-200", title: "text-amber-950", icon: "bg-amber-100 text-amber-700 border-amber-200", value: "text-amber-700", badge: "bg-amber-100 text-amber-800 border-amber-200" }
              : { shell: "bg-emerald-50 border-emerald-200", title: "text-emerald-950", icon: "bg-emerald-100 text-emerald-700 border-emerald-200", value: "text-emerald-700", badge: "bg-emerald-100 text-emerald-800 border-emerald-200" };

          return (
            <article key={hall.id} className={`rounded-3xl border-2 p-4 shadow-sm transition-colors ${toneClasses.shell}`}>
              <div className="flex items-center justify-between gap-3 border-b border-black/5 pb-3">
                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-black ${toneClasses.badge}`}>
                  {hallAlert ? "تنبيه يحتاج متابعة" : hall.temperature === 0 && hall.humidity === 0 ? "بانتظار قراءة" : "الوضع آمن"}
                </span>
                <h3 className={`text-base font-black flex items-center gap-2 ${toneClasses.title}`}>
                  <span>{hall.label}</span>
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-3">
                <div className={`rounded-2xl border p-3 ${toneClasses.icon}`}>
                  <div className="text-[10px] font-bold opacity-80">القطيع</div>
                  <div className={`text-lg font-black font-mono ${toneClasses.value}`}>{hall.flock.toLocaleString()}</div>
                  <div className="text-[10px] font-bold">رأس</div>
                </div>
                <div className={`rounded-2xl border p-3 ${hallTempAlert ? "bg-rose-100 text-rose-800 border-rose-200" : "bg-white/70 text-indigo-800 border-indigo-100"}`}>
                  <div className="flex items-center gap-1 text-[10px] font-bold"><Thermometer className="h-3.5 w-3.5" /> الحرارة</div>
                  <div className="text-lg font-black font-mono">{hall.temperature > 0 ? `${hall.temperature}°م` : "—"}</div>
                  <div className="text-[10px] font-bold">{hallThreshold.tempMin}–{hallThreshold.tempMax}°م</div>
                </div>
                <div className={`rounded-2xl border p-3 ${hallHumidityAlert ? "bg-rose-100 text-rose-800 border-rose-200" : "bg-white/70 text-sky-800 border-sky-100"}`}>
                  <div className="flex items-center gap-1 text-[10px] font-bold"><Droplets className="h-3.5 w-3.5" /> الرطوبة</div>
                  <div className="text-lg font-black font-mono">{hall.humidity > 0 ? `${hall.humidity}%` : "—"}</div>
                  <div className="text-[10px] font-bold">{hallThreshold.minHumid}–{hallThreshold.maxHumid}%</div>
                </div>
                <div className={`rounded-2xl border p-3 ${hallMortalityAlert ? "bg-rose-100 text-rose-800 border-rose-200" : "bg-white/70 text-slate-700 border-slate-200"}`}>
                  <div className="flex items-center gap-1 text-[10px] font-bold"><AlertTriangle className="h-3.5 w-3.5" /> النفوق اليوم</div>
                  <div className="text-lg font-black font-mono">{hall.deaths.toLocaleString()}</div>
                  <div className="text-[10px] font-bold">المسموح {hallMortalityLimit.toLocaleString()}</div>
                </div>
              </div>

              <div className="mt-3 rounded-2xl border border-slate-200 bg-white/80 p-3">
                <div className="text-[10px] font-black text-slate-700 mb-2">عتبات {hall.label} الخاصة</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {([
                    ["tempMin", "حرارة دنيا"], ["tempMax", "حرارة قصوى"],
                    ["minHumid", "رطوبة دنيا"], ["maxHumid", "رطوبة قصوى"],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="text-[10px] font-bold text-slate-600">
                      <span className="block mb-1">{label}</span>
                      <input
                        type="number"
                        step="0.1"
                        value={hallThreshold[key]}
                        aria-label={`${hall.label} ${label}`}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setHallThresholds((previous) => ({
                            ...previous,
                            [hall.id]: { ...previous[hall.id], [key]: Number.isFinite(value) ? value : 0 },
                          }));
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center font-mono font-black text-slate-800"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className={`mt-3 rounded-2xl border px-3 py-2.5 flex items-center justify-between gap-3 ${hallAlert ? "bg-rose-600 text-white border-rose-700" : "bg-white/70 text-slate-700 border-black/5"}`}>
                <span className="text-[11px] font-bold">{hallAlert ? "تم تفعيل تنبيه هذه القاعة" : "صفارة الإنذار مرتبطة بقراءات هذه القاعة"}</span>
                {hallAlert ? <Volume2 className="h-4 w-4 animate-pulse" aria-label="إنذار صوتي" /> : <CheckCircle className="h-4 w-4 text-emerald-600" aria-label="آمن" />}
              </div>
            </article>
          );
        })}
      </section>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Real-time Live Status & Siren Controls */}
        <div className="space-y-6 lg:col-span-1">
          {/* Realtime Monitor Status Card */}
          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h4 className="font-black text-sm text-slate-800 flex items-center justify-end gap-2 border-b border-slate-100 pb-3">
              <span>حالة الأمن الحيوي الحالية اليوم</span>
              <Activity className="h-4.5 w-4.5 text-indigo-600" />
            </h4>

            {/* Emergency or Safe Banner */}
            <div className={`p-4 rounded-2xl border transition-all ${
              isEmergency 
                ? "bg-rose-50 border-rose-200 text-rose-950" 
                : "bg-emerald-50 border-emerald-200 text-emerald-950"
            }`}>
              <div className="flex items-start gap-3">
                {isEmergency ? (
                  <AlertTriangle className="h-6 w-6 text-rose-600 shrink-0 animate-bounce" />
                ) : (
                  <CheckCircle className="h-6 w-6 text-emerald-600 shrink-0" />
                )}
                <div>
                  <h5 className="font-bold text-xs">
                    {isEmergency ? "🚨 تم رصد تجاوز لبعض عتبات الأمان!" : "🟢 الوضع المستقر والآمن مستمر"}
                  </h5>
                  <p className="text-[11px] opacity-80 mt-1 leading-relaxed">
                    {isEmergency 
                      ? "يرجى مراجعة منظومة التبريد أو تدقيق سجلات النفوق اليومية فوراً اتخاذ الإجراءات الوقائية." 
                      : "جميع درجات الحرارة ونسب النفوق المسجلة بالقاعتين تقع ضمن حدود الأمن الحيوي المعينة."}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Metrics Comparison Table */}
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className={`font-mono font-bold ${todayActualDeaths > maxAllowedBirdDeaths ? 'text-rose-700 bg-rose-100 px-2 py-0.5 rounded' : 'text-emerald-700'}`}>
                  {todayActualDeaths.toLocaleString()} طير ({todayActualMortalityRate.toFixed(2)}%)
                </span>
                <span className="font-bold text-slate-600">وفيات اليوم الفعلية:</span>
              </div>

              <div className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-mono font-bold text-rose-800">
                  {maxAllowedBirdDeaths.toLocaleString()} طير ({mortalityThreshold}%)
                </span>
                <span className="font-bold text-slate-600">الحد الأقصى المسموح:</span>
              </div>

              <div className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className={`font-mono font-bold ${maxActualTemp > tempThreshold ? 'text-rose-700 bg-rose-100 px-2 py-0.5 rounded' : 'text-slate-800'}`}>
                  {maxActualTemp > 0 ? `${maxActualTemp} °م` : "غير مسجل"}
                </span>
                <span className="font-bold text-slate-600">أعلى حرارة مسجلة بالقاعتين:</span>
              </div>

              <div className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-mono font-bold text-indigo-700">{tempThreshold} °م</span>
                <span className="font-bold text-slate-600">حد الحرارة الأقصى المسموح:</span>
              </div>
            </div>
          </div>

          {/* 1. Alarm Siren & Buzzer Settings Panel */}
          <div className="bg-slate-900 text-slate-100 p-5 rounded-3xl border border-slate-850 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${sirenEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                {sirenEnabled ? "الإنذار الصوتي مفعّل 🔊" : "معطّل مؤقتاً 🔇"}
              </span>
              <h4 className="font-black text-sm text-amber-400 flex items-center gap-1.5">
                <span>صفارات الإنذار الصوتية (Buzzer)</span>
                <Volume2 className="h-4.5 w-4.5 text-amber-400" />
              </h4>
            </div>

            {/* Enable/Disable Toggle */}
            <div className="flex justify-between items-center bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
              <button
                onClick={() => {
                  const val = !sirenEnabled;
                  setSirenEnabled(val);
                  localStorage.setItem("kf_siren_enabled", String(val));
                  window.dispatchEvent(new Event("storage"));
                  audioPlaySirenSound(alarmVolume, alarmTone);
                }}
                aria-label={sirenEnabled ? "إيقاف الإنذار الصوتي الآلي" : "تشغيل الإنذار الصوتي التلقائي"}
                aria-pressed={sirenEnabled}
                className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer ${
                  sirenEnabled 
                    ? "bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-950/50" 
                    : "bg-slate-800 hover:bg-slate-750 text-slate-300"
                }`}
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sirenEnabled ? "إيقاف الإنذار الآلي" : "تشغيل الإنذار الصوتي التلقائي"}</span>
              </button>
              <span className="text-[11px] text-slate-400 font-bold">حالة صوت الإنذار:</span>
            </div>

            {/* Alarm Volume Control */}
            <div className="space-y-2 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono font-bold text-amber-400 flex items-center gap-1">
                  {alarmVolume}%
                  {alarmVolume === 0 ? <VolumeX className="h-3.5 w-3.5 text-rose-400 inline" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5 text-amber-400 inline" aria-hidden="true" />}
                </span>
                <label htmlFor="alarm-volume-input" className="font-bold text-slate-300 flex items-center gap-1.5">
                  <span>مستوى صوت الإنذار (Volume):</span>
                  <Sliders className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                </label>
              </div>
              <input
                id="alarm-volume-input"
                aria-label="مستوى صوت الإنذار"
                aria-describedby="alarm-volume-desc"
                type="range"
                min="0"
                max="100"
                step="5"
                value={alarmVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAlarmVolume(val);
                  localStorage.setItem(AUDIO_STORAGE_KEYS.ALARM_VOLUME, String(val));
                  window.dispatchEvent(new Event("storage"));
                }}
                className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <span id="alarm-volume-desc" className="sr-only">حدد نسبة شدة صوت صفارة الإنذار</span>
            </div>

            {/* Alarm Tone Type Selector */}
            <div className="space-y-1.5 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800 text-right">
              <label htmlFor="alarm-tone-select" className="text-[11px] font-bold text-slate-300 flex items-center justify-end gap-1.5">
                <span>نوع نغمة صفارة الإنذار:</span>
                <Music className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              </label>
              <select
                id="alarm-tone-select"
                aria-label="نوع نغمة صفارة الإنذار"
                aria-describedby="alarm-tone-desc"
                value={alarmTone}
                onChange={(e) => {
                  const val = e.target.value;
                  setAlarmTone(val);
                  localStorage.setItem(AUDIO_STORAGE_KEYS.ALARM_TONE, val);
                  window.dispatchEvent(new Event("storage"));
                  audioPlaySirenSound(alarmVolume, val);
                }}
                className="w-full bg-slate-900 border border-slate-750 text-slate-200 text-xs rounded-xl p-2 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="industrial">🚨 صفارة صناعية شديدة النفاذ (Industrial Siren)</option>
                <option value="piercing">⚡ صفارة حادة عالية التردد (Piercing Siren)</option>
                <option value="pulsing">📢 بوق نبضي عميق (Deep Pulsing Horn)</option>
                <option value="dual_horn">🎺 بوق طوارئ مزدوج متناوب (Dual Heavy Horn)</option>
              </select>
              <span id="alarm-tone-desc" className="sr-only">اختر نغمة الصفارة التي ستنطلق عند الطوارئ</span>
            </div>

            {/* Alarm Sound Test Button */}
            <div className="pt-1 space-y-2">
              <button
                onClick={() => {
                  audioPlaySirenSound(alarmVolume, alarmTone);
                  setTestBeepFeedback(`🚨 تم إطلاق صفارة إنذار طوارئ اختبارية (صوت: ${alarmVolume}%) للتحقق من الميكروفونات ومكبرات الصوت!`);
                  setTimeout(() => setTestBeepFeedback(null), 4500);
                }}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-black py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-950/50 active:scale-95"
              >
                <Volume2 className="h-4 w-4 text-amber-300 animate-bounce" />
                <span>اختبار نغمة صفارة الإنذار الميدانية 🚨</span>
              </button>

              {testBeepFeedback && (
                <div className="text-[10.5px] font-bold text-amber-300 bg-amber-950/90 p-2.5 rounded-xl border border-amber-700/60 flex items-center gap-2 animate-fade-in">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                  <span>{testBeepFeedback}</span>
                </div>
              )}
            </div>
          </div>

          {/* 2. Notification Chime & Sync Alert Settings Panel */}
          <div className="bg-slate-900 text-slate-100 p-5 rounded-3xl border border-slate-850 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
                منفصل عن صفارات الإنذار 🔔
              </span>
              <h4 className="font-black text-sm text-emerald-400 flex items-center gap-1.5">
                <span>تنبيهات الإشعارات والمزامنة</span>
                <Bell className="h-4.5 w-4.5 text-emerald-400" />
              </h4>
            </div>

            {/* Notification Volume Control */}
            <div className="space-y-2 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                  {notifVolume}%
                  {notifVolume === 0 ? <VolumeX className="h-3.5 w-3.5 text-rose-400 inline" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400 inline" aria-hidden="true" />}
                </span>
                <label htmlFor="notif-volume-input" className="font-bold text-slate-300 flex items-center gap-1.5">
                  <span>مستوى صوت التنبيه (Volume):</span>
                  <Sliders className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                </label>
              </div>
              <input
                id="notif-volume-input"
                type="range"
                min="0"
                max="100"
                step="5"
                aria-label="مستوى صوت التنبيه والإشعارات"
                aria-describedby="notif-volume-desc"
                value={notifVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setNotifVolume(val);
                  localStorage.setItem(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, String(val));
                  window.dispatchEvent(new Event("storage"));
                }}
                className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <span id="notif-volume-desc" className="sr-only">حدد نسبة شدة صوت التنبيهات والإشعارات اليومية</span>
            </div>

            {/* Notification Tone Type Selector */}
            <div className="space-y-1.5 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800 text-right">
              <label htmlFor="notif-tone-select" className="text-[11px] font-bold text-slate-300 flex items-center justify-end gap-1.5">
                <span>تفاصيل ونوع نغمة الإشعارات:</span>
                <Music className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              </label>
              <select
                id="notif-tone-select"
                aria-label="نوع نغمة الإشعارات"
                aria-describedby="notif-tone-desc"
                value={notifTone}
                onChange={(e) => {
                  const val = e.target.value;
                  setNotifTone(val);
                  localStorage.setItem(AUDIO_STORAGE_KEYS.NOTIF_TONE, val);
                  window.dispatchEvent(new Event("storage"));
                  playSyncNotificationSound(notifVolume, val);
                }}
                className="w-full bg-slate-900 border border-slate-750 text-slate-200 text-xs rounded-xl p-2 font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="chime">🎵 نغمة تشايم رباعية متناسقة (Melodic Chime)</option>
                <option value="bell">🔔 جرس نقي مرتفع (Resonant Bell Ping)</option>
                <option value="ping">🎶 بوب ثنائي ناعم (Soft Double Ping)</option>
                <option value="double_beep">📟 بيپ رقمي مزدوج (Digital Beep)</option>
              </select>
              <span id="notif-tone-desc" className="sr-only">اختر نغمة التنبيه الخاصة بالمزامنة اليومية</span>
            </div>

            {/* Notification Sound Test Button */}
            <div className="pt-1 space-y-2">
              <button
                onClick={() => {
                  playSyncNotificationSound(notifVolume, notifTone);
                  setTestNotifFeedback(`🔔 تم إطلاق نغمة الإشعارات الاختبارية (صوت: ${notifVolume}%) بنجاح!`);
                  setTimeout(() => setTestNotifFeedback(null), 4500);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-950/50 active:scale-95"
              >
                <Bell className="h-4 w-4 text-emerald-200" />
                <span>اختبار نغمة الإشعارات والمزامنة 🔔</span>
              </button>

              {testNotifFeedback && (
                <div className="text-[10.5px] font-bold text-emerald-300 bg-emerald-950/90 p-2.5 rounded-xl border border-emerald-700/60 flex items-center gap-2 animate-fade-in">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <span>{testNotifFeedback}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Threshold Adjusters */}
        <div className="space-y-6 lg:col-span-2">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-3 py-1 rounded-full border border-indigo-100">
                مزامنة شاملة لمشروع خیرات الرافدین
              </span>
              <h3 className="font-black text-base text-slate-800 flex items-center gap-2">
                <span>ضبط عتبات الأمن الحيوي والحرارة والنفوق</span>
                <Database className="h-5 w-5 text-indigo-600" />
              </h3>
            </div>

            {/* Section 1: Flock Mortality Thresholds */}
            <div className="space-y-4 bg-rose-50/40 p-5 rounded-2xl border border-rose-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-rose-100/80 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-black text-rose-700 bg-rose-100 px-3 py-1 rounded-xl border border-rose-200 shadow-sm">
                    {mortalityThreshold}% ({maxAllowedBirdDeaths.toLocaleString()} طير/يوم)
                  </span>
                  <span className="text-[11px] bg-rose-200/60 text-rose-800 font-bold px-3 py-0.5 rounded-full">
                    إجمالي القطيع: {totalFlockBirds.toLocaleString()} رأس
                  </span>
                </div>
                <label className="text-xs font-bold text-slate-800">
                  1️⃣ عتبة النفوق اليومي المقبول (نسبة مئوية وأرقام صريحة):
                </label>
              </div>

              {/* Per-hall flock inputs, percentage and calculated daily count */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                {/* Input 1: Hall flock totals */}
                <div className="space-y-1.5 text-right">
                  <div className="flex justify-between items-center text-[11px] text-slate-600 font-bold">
                    <span className="text-slate-900 font-mono font-black">{totalFlockBirds.toLocaleString()} رأس</span>
                    <span>القطيع حسب القاعة</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {hallMetrics.map((hall) => (
                      <label key={hall.id} className="text-[10px] font-bold text-slate-700">
                        <span className="block mb-1">{hall.label}</span>
                        <input
                          type="number"
                          min="1"
                          step="100"
                          value={hall.flock}
                          aria-label={`عدد القطيع في ${hall.label}`}
                          onChange={(e) => {
                            const newTotal = Math.max(1, parseInt(e.target.value) || 1);
                            setHallFlockTotals((prev) => ({ ...prev, [hall.id]: newTotal }));
                            localStorage.setItem(`kf_flock_total_hall_${hall.id}`, String(newTotal));
                            localStorage.setItem("kf_flock_total", String(hall.id === "1" ? newTotal + hallFlockTotals["2"] : hallFlockTotals["1"] + newTotal));
                            window.dispatchEvent(new Event("storage"));
                          }}
                          className="w-full px-2 py-2 bg-white border border-slate-300 rounded-xl font-mono font-black text-xs text-slate-900 text-center focus:ring-2 focus:ring-amber-500 focus:outline-none shadow-sm"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Input 2: Percentage */}
                <div className="space-y-1.5 text-right">
                  <div className="flex justify-between items-center text-[11px] text-slate-600 font-bold">
                    <span className="text-rose-700 font-mono font-bold">{mortalityThreshold}%</span>
                    <span>النسبة المئوية المسموحة (%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max="5.00"
                      value={mortalityThreshold}
                      onChange={(e) => {
                        const val = Math.max(0.01, parseFloat(e.target.value) || 0.05);
                        setMortalityThreshold(val);
                        localStorage.setItem("kf_threshold_mortality", String(val));
                        window.dispatchEvent(new Event("storage"));
                      }}
                      className="w-20 px-2 py-2 bg-white border border-rose-200 rounded-xl text-center font-mono font-black text-xs text-rose-950 focus:ring-2 focus:ring-rose-500 focus:outline-none shadow-sm"
                    />
                    <input
                      type="range"
                      min="0.05"
                      max="0.50"
                      step="0.01"
                      value={mortalityThreshold}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setMortalityThreshold(val);
                        localStorage.setItem("kf_threshold_mortality", String(val));
                        window.dispatchEvent(new Event("storage"));
                      }}
                      className="w-full accent-rose-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Input 3: Absolute Bird Count */}
                <div className="space-y-1.5 text-right">
                  <div className="flex justify-between items-center text-[11px] text-slate-600 font-bold">
                    <span className="text-rose-700 font-mono font-bold">{maxAllowedBirdDeaths.toLocaleString()} طير/يوم</span>
                    <span>أدخل عدد الطيور الصريح (طير)</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max={totalFlockBirds}
                      value={maxAllowedBirdDeaths}
                      onChange={(e) => {
                        const count = Math.max(1, parseInt(e.target.value) || 1);
                        const calculatedRate = Number(((count / totalFlockBirds) * 100).toFixed(2));
                        setMortalityThreshold(calculatedRate);
                        localStorage.setItem("kf_threshold_mortality", String(calculatedRate));
                        window.dispatchEvent(new Event("storage"));
                      }}
                      className="w-full px-3 py-2 bg-white border border-rose-200 rounded-xl font-mono font-black text-xs text-rose-950 text-center focus:ring-2 focus:ring-rose-500 focus:outline-none shadow-sm"
                      placeholder="أدخل عدد الطيور..."
                    />
                    <span className="absolute left-2.5 top-2 text-[10px] font-bold text-slate-400 pointer-events-none">طير/يوم</span>
                  </div>
                </div>
              </div>

              <p className="text-[10.5px] text-slate-500 leading-relaxed pt-1">
                معدل نفوق طبيعي آمن في مزارع الدواجن البياضة يتراوح بين <strong>0.05%</strong> (أي {Math.round(totalFlockBirds * 0.0005)} طير) إلى <strong>0.15%</strong> (أي {Math.round(totalFlockBirds * 0.0015)} طير) يومياً.
              </p>
            </div>

            {/* Section 2: Temperature Limits */}
            <div className="space-y-4 bg-indigo-50/40 p-5 rounded-2xl border border-indigo-100">
              <div className="flex justify-between items-center border-b border-indigo-100/80 pb-2.5">
                <span className="text-xs font-mono font-black text-indigo-700 bg-indigo-100 px-3 py-1 rounded-xl border border-indigo-200 shadow-sm">
                  {minTempThreshold} °م إلى {tempThreshold} °م
                </span>
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <span>2️⃣ نطاق درجة الحرارة المسموحة بالقاعات:</span>
                  <Thermometer className="h-4 w-4 text-indigo-600" />
                </label>
              </div>

              {/* Min Temp */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                  <span className="text-indigo-900 font-mono font-black">{minTempThreshold} °م</span>
                  <span>الحد الأدنى لدرجة الحرارة:</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="10"
                    max="30"
                    value={minTempThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMinTempThreshold(val);
                      localStorage.setItem("kf_threshold_temp_min", String(val));
                      window.dispatchEvent(new Event("storage"));
                    }}
                    className="w-20 px-2 py-1.5 bg-white border border-indigo-200 rounded-xl text-center font-mono font-black text-xs text-indigo-950 focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm"
                  />
                  <input
                    type="range"
                    min="10"
                    max="30"
                    step="1"
                    value={minTempThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMinTempThreshold(val);
                      localStorage.setItem("kf_threshold_temp_min", String(val));
                      window.dispatchEvent(new Event("storage"));
                    }}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Max Temp */}
              <div className="space-y-1.5 pt-2 border-t border-indigo-100/60">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                  <span className="text-indigo-900 font-mono font-black">{tempThreshold} °م</span>
                  <span>الحد الأقصى لدرجة الحرارة:</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="20"
                    max="45"
                    value={tempThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTempThreshold(val);
                      localStorage.setItem("kf_threshold_temp", String(val));
                      window.dispatchEvent(new Event("storage"));
                    }}
                    className="w-20 px-2 py-1.5 bg-white border border-indigo-200 rounded-xl text-center font-mono font-black text-xs text-indigo-950 focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm"
                  />
                  <input
                    type="range"
                    min="20"
                    max="45"
                    step="1"
                    value={tempThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTempThreshold(val);
                      localStorage.setItem("kf_threshold_temp", String(val));
                      window.dispatchEvent(new Event("storage"));
                    }}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              <p className="text-[10px] text-slate-500">أي قراءة حرارة تقل عن الحد الأدنى أو تتخطى الحد الأقصى ستؤدي فوراً إلى تفعيل التنبيه الأحمر في لوحة المراقبة الرئيسية.</p>
            </div>

            {/* Section 3: Humidity Limits */}
            <div className="space-y-3 bg-sky-50/40 p-5 rounded-2xl border border-sky-100">
              <div className="flex justify-between items-center border-b border-sky-100/80 pb-2.5">
                <span className="text-xs font-mono font-black text-sky-700 bg-sky-100 px-3 py-1 rounded-xl border border-sky-200 shadow-sm">
                  {minHumidThreshold}% إلى {maxHumidThreshold}%
                </span>
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <span>3️⃣ نطاق الرطوبة النسبية المقبولة:</span>
                  <Droplets className="h-4 w-4 text-sky-600" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[11px] font-bold text-slate-700">
                    <span className="text-sky-700 font-mono">{minHumidThreshold}%</span>
                    <span>الحد الأدنى للرطوبة:</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="60"
                    step="5"
                    value={minHumidThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMinHumidThreshold(val);
                      localStorage.setItem("kf_threshold_min_humid", String(val));
                      window.dispatchEvent(new Event("storage"));
                    }}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[11px] font-bold text-slate-700">
                    <span className="text-blue-700 font-mono">{maxHumidThreshold}%</span>
                    <span>الحد الأقصى للرطوبة:</span>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="90"
                    step="5"
                    value={maxHumidThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMaxHumidThreshold(val);
                      localStorage.setItem("kf_threshold_max_humid", String(val));
                      window.dispatchEvent(new Event("storage"));
                    }}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Save Action */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={handleSaveAllThresholds}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3.5 px-8 rounded-2xl text-xs transition-all shadow-lg shadow-indigo-600/20 active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <Save className="h-4 w-4 text-amber-300" />
                <span>حفظ كافة عتبات الإنذار والأمن الحيوي وتطبيقها على المشروع</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default BiosecurityAlarms;
