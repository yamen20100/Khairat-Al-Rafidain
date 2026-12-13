import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Volume2,
  VolumeX,
  Bell,
  Siren,
  X,
  Play
} from "lucide-react";
import { useUIStore } from "../store/useUIStore";
import {
  playSyncNotificationSound,
  playSirenSound,
  stopEmergencySirenLoop,
  AUDIO_STORAGE_KEYS,
  getAudioToneSetting
} from "../lib/audio";

interface AudioQuickControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  theme?: {
    bannerBorderDark?: string;
    bannerBorderLight?: string;
    subtitleColorDark?: string;
    subtitleColorLight?: string;
    headerBorderBottomDark?: string;
    headerBorderBottomLight?: string;
    soundBtnTextDark?: string;
    soundBtnTextLight?: string;
  };
}

export const AudioQuickControlModal: React.FC<AudioQuickControlModalProps> = ({
  isOpen,
  onClose,
  triggerRef,
  theme
}) => {
  const { isDarkMode, syncAudioEnabled, setSyncAudioEnabled } = useUIStore();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const borderClassDark = theme?.bannerBorderDark || "border-rose-500/40";
  const borderClassLight = theme?.bannerBorderLight || "border-rose-300";
  const subtitleColorDark = theme?.subtitleColorDark || "text-rose-400";
  const subtitleColorLight = theme?.subtitleColorLight || "text-rose-900";

  const calcPos = useCallback(() => {
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const popupWidth = Math.min(320, screenWidth - 24);
      const buttonCenter = rect.left + rect.width / 2;

      let calculatedLeft = buttonCenter - popupWidth / 2;
      calculatedLeft = Math.max(12, Math.min(calculatedLeft, screenWidth - popupWidth - 12));

      const arrowX = Math.max(20, Math.min(buttonCenter - calculatedLeft, popupWidth - 20));
      const topPos = rect.bottom + 8;
      const availableHeight = screenHeight - topPos - 16;

      return {
        top: topPos,
        left: calculatedLeft,
        width: popupWidth,
        arrowLeft: arrowX,
        maxHeight: Math.max(200, availableHeight)
      };
    }
    return {
      top: 80,
      left: 16,
      width: 300,
      arrowLeft: 150,
      maxHeight: 500
    };
  }, [triggerRef]);

  const [pos, setPos] = useState(calcPos);

  useLayoutEffect(() => {
    if (isOpen) {
      setPos(calcPos());
    }
  }, [isOpen, calcPos]);

  useEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      setPos(calcPos());
    };
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, calcPos]);

  const [alarmVolume, setAlarmVolume] = useState<number>(() => {
    try {
      const stored = localStorage.getItem(AUDIO_STORAGE_KEYS.ALARM_VOLUME);
      return stored !== null ? Math.max(0, Math.min(100, Number(stored))) : 90;
    } catch {
      return 90;
    }
  });

  const [notifVolume, setNotifVolume] = useState<number>(() => {
    try {
      const stored = localStorage.getItem(AUDIO_STORAGE_KEYS.NOTIF_VOLUME);
      return stored !== null ? Math.max(0, Math.min(100, Number(stored))) : 80;
    } catch {
      return 80;
    }
  });

  const [alarmTone] = useState<string>(() =>
    getAudioToneSetting(AUDIO_STORAGE_KEYS.ALARM_TONE, "industrial")
  );
  const [notifTone] = useState<string>(() =>
    getAudioToneSetting(AUDIO_STORAGE_KEYS.NOTIF_TONE, "chime")
  );

  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        triggerRef?.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose, triggerRef]);

  // Auto-sync storage on change
  const handleAlarmVolumeChange = (newVal: number) => {
    setAlarmVolume(newVal);
    try {
      localStorage.setItem(AUDIO_STORAGE_KEYS.ALARM_VOLUME, String(newVal));
    } catch {}
    if (!syncAudioEnabled && newVal > 0) {
      setSyncAudioEnabled(true);
    }
  };

  const handleNotifVolumeChange = (newVal: number) => {
    setNotifVolume(newVal);
    try {
      localStorage.setItem(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, String(newVal));
    } catch {}
    if (!syncAudioEnabled && newVal > 0) {
      setSyncAudioEnabled(true);
    }
  };

  // Quick Preset Mute Modes
  const handlePresetMode = (mode: "mute_all" | "enable_all" | "notif_only" | "alarm_only") => {
    if (mode === "mute_all") {
      stopEmergencySirenLoop();
      setSyncAudioEnabled(false);
      setTestFeedback("🔇 تم كتم الصوت بالكامل");
    } else if (mode === "enable_all") {
      setSyncAudioEnabled(true);
      const targetAlarm = alarmVolume > 0 ? alarmVolume : 90;
      const targetNotif = notifVolume > 0 ? notifVolume : 80;
      if (alarmVolume === 0) handleAlarmVolumeChange(90);
      if (notifVolume === 0) handleNotifVolumeChange(80);
      playSyncNotificationSound(targetNotif, notifTone);
      setTestFeedback("🔊 تم تفعيل الأصوات العامة");
    } else if (mode === "notif_only") {
      setSyncAudioEnabled(true);
      const targetNotif = notifVolume > 0 ? notifVolume : 80;
      if (notifVolume === 0) handleNotifVolumeChange(80);
      handleAlarmVolumeChange(0);
      stopEmergencySirenLoop();
      playSyncNotificationSound(targetNotif, notifTone);
      setTestFeedback("🔔 إشعارات فقط (الصفارة مكتومة)");
    } else if (mode === "alarm_only") {
      setSyncAudioEnabled(true);
      const targetAlarm = alarmVolume > 0 ? alarmVolume : 90;
      if (alarmVolume === 0) handleAlarmVolumeChange(90);
      handleNotifVolumeChange(0);
      playSirenSound(targetAlarm, alarmTone);
      setTestFeedback("🚨 إنذار فقط (الإشعارات مكتومة)");
    }
  };

  const testNotifSound = () => {
    const vol = notifVolume > 0 ? notifVolume : 80;
    playSyncNotificationSound(vol, notifTone);
    setTestFeedback(`🔔 تجربة صوت الإشعار (${vol}%)`);
  };

  const testAlarmSound = () => {
    const vol = alarmVolume > 0 ? alarmVolume : 90;
    playSirenSound(vol, alarmTone);
    setTestFeedback(`🚨 تجربة صوت الصفارة (${vol}%)`);
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dropdownRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="audio-modal-heading"
          tabIndex={-1}
          initial={{ opacity: 0, y: -16, scaleY: 0.88 }}
          animate={{ opacity: 1, y: 0, scaleY: 1 }}
          exit={{ opacity: 0, y: -12, scaleY: 0.88 }}
          transition={{ type: "spring", stiffness: 400, damping: 28 }}
          style={{
            position: "fixed",
            top: `${pos.top}px`,
            left: `${pos.left}px`,
            width: `${pos.width}px`,
            maxHeight: `${pos.maxHeight}px`,
            transformOrigin: "top center"
          }}
          className={`z-[99999] rounded-2xl p-3.5 shadow-2xl border overflow-y-auto backdrop-blur-2xl ${
            isDarkMode
              ? `bg-slate-900/75 border-rose-500/30 text-slate-100 shadow-slate-950/80`
              : `bg-white/75 border-rose-200 text-slate-800 shadow-xl shadow-slate-900/15`
          }`}
          dir="rtl"
        >
          {/* Subtle Close Button */}
          <button
            onClick={onClose}
            aria-label="إغلاق نافذة التحكم السريع في الصوت"
            className={`absolute top-2 left-2 p-1.5 rounded-xl transition-colors duration-200 cursor-pointer z-20 ${
              isDarkMode ? "hover:bg-slate-800/80 text-slate-400 hover:text-white" : "hover:bg-slate-200/80 text-slate-500 hover:text-slate-800"
            }`}
            title="إغلاق"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Master Toggle Pill */}
          <div
            className={`p-2 rounded-xl mb-2.5 border flex items-center justify-between transition-all text-xs relative z-10 backdrop-blur-md ${
              syncAudioEnabled
                ? isDarkMode
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                  : "bg-emerald-50/70 border-emerald-300/80 text-emerald-900 font-bold shadow-xs"
                : isDarkMode
                ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                : "bg-rose-50/70 border-rose-300/80 text-rose-900 font-bold shadow-xs"
            }`}
          >
            <span className="font-bold" id="master-audio-status-text">
              {syncAudioEnabled ? "الصوت العام: مفعل 🔊" : "الصوت العام: مكتوم 🔇"}
            </span>

            <button
              onClick={() => {
                const next = !syncAudioEnabled;
                if (!next) {
                  stopEmergencySirenLoop();
                } else {
                  playSyncNotificationSound(notifVolume || 80, notifTone);
                }
                setSyncAudioEnabled(next);
                setTestFeedback(next ? "🔊 تم التفعيل" : "🔇 تم الكتم");
              }}
              aria-describedby="master-audio-status-text"
              aria-label={syncAudioEnabled ? "كتم الصوت العام للمنظومة" : "تشغيل الصوت العام للمنظومة"}
              className={`px-2.5 py-1 rounded-lg font-black transition-all cursor-pointer shadow-xs active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                syncAudioEnabled
                  ? "bg-rose-500 hover:bg-rose-600 text-white"
                  : "bg-emerald-500 hover:bg-emerald-600 text-white"
              }`}
            >
              {syncAudioEnabled ? "كتم" : "تشغيل"}
            </button>
          </div>

          {/* Quick Mode Preset Buttons */}
          <div className="mb-3 relative z-10" role="group" aria-label="أنماط التحكم السريع بالصوت">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handlePresetMode("enable_all")}
                aria-label="تفعيل كافة أصوات الإشعارات والإنذار"
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  syncAudioEnabled && alarmVolume > 0 && notifVolume > 0
                    ? "bg-emerald-600 text-white border-emerald-500 shadow-xs font-black"
                    : isDarkMode
                    ? "bg-slate-800/80 border-slate-700 hover:bg-slate-800 text-slate-200"
                    : "bg-slate-200/60 border-slate-300/70 hover:bg-slate-200 text-slate-800 font-medium"
                }`}
              >
                <Volume2 className={`h-3 w-3 ${isDarkMode ? "text-emerald-400" : "text-emerald-600"}`} aria-hidden="true" />
                <span>تفعيل الكل</span>
              </button>

              <button
                onClick={() => handlePresetMode("mute_all")}
                aria-label="كتم كافة الأصوات بالكامل"
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                  !syncAudioEnabled || (alarmVolume === 0 && notifVolume === 0)
                    ? "bg-rose-600 text-white border-rose-500 shadow-xs font-black"
                    : isDarkMode
                    ? "bg-slate-800/80 border-slate-700 hover:bg-slate-800 text-slate-200"
                    : "bg-slate-200/60 border-slate-300/70 hover:bg-slate-200 text-slate-800 font-medium"
                }`}
              >
                <VolumeX className={`h-3 w-3 ${isDarkMode ? "text-rose-400" : "text-rose-600"}`} aria-hidden="true" />
                <span>كتم الكل</span>
              </button>

              <button
                onClick={() => handlePresetMode("notif_only")}
                aria-label="تفعيل أصوات الإشعارات فقط وكتم الصفارة"
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  syncAudioEnabled && notifVolume > 0 && alarmVolume === 0
                    ? "bg-amber-600 text-white border-amber-500 shadow-xs font-black"
                    : isDarkMode
                    ? "bg-slate-800/80 border-slate-700 hover:bg-slate-800 text-slate-200"
                    : "bg-slate-200/60 border-slate-300/70 hover:bg-slate-200 text-slate-800 font-medium"
                }`}
              >
                <Bell className={`h-3 w-3 ${isDarkMode ? "text-amber-400" : "text-amber-600"}`} aria-hidden="true" />
                <span>إشعارات فقط</span>
              </button>

              <button
                onClick={() => handlePresetMode("alarm_only")}
                aria-label="تفعيل صوت صفارة الإنذار والطوارئ فقط"
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                  syncAudioEnabled && alarmVolume > 0 && notifVolume === 0
                    ? "bg-purple-600 text-white border-purple-500 shadow-xs font-black"
                    : isDarkMode
                    ? "bg-slate-800/80 border-slate-700 hover:bg-slate-800 text-slate-200"
                    : "bg-slate-200/60 border-slate-300/70 hover:bg-slate-200 text-slate-800 font-medium"
                }`}
              >
                <Siren className={`h-3 w-3 ${isDarkMode ? "text-purple-400" : "text-purple-600"}`} aria-hidden="true" />
                <span>إنذار فقط</span>
              </button>
            </div>
          </div>

          {/* Volume Controls */}
          <div className="space-y-2 mb-2.5 relative z-10">
            {/* Notif Volume */}
            <div className={`p-2 rounded-xl border ${isDarkMode ? "bg-slate-800/40 border-slate-700/60 text-slate-100" : "bg-slate-100/70 border-slate-200 text-slate-800"}`}>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="notif-vol-slider" className="text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                  <Bell className={`h-3.5 w-3.5 ${isDarkMode ? "text-emerald-400" : "text-emerald-600"}`} aria-hidden="true" />
                  <span>الإشعارات</span>
                </label>
                <span className={`text-[11px] font-mono font-bold ${isDarkMode ? "text-emerald-400" : "text-emerald-700"}`}>
                  {notifVolume}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="notif-vol-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={notifVolume}
                  aria-label="مستوى صوت الإشعارات"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={notifVolume}
                  onChange={(e) => handleNotifVolumeChange(Number(e.target.value))}
                  className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer ${
                    isDarkMode ? "bg-slate-700 accent-emerald-500" : "bg-slate-300 accent-emerald-600"
                  }`}
                />
                <button
                  onClick={testNotifSound}
                  aria-label="اختبار صوت الإشعار"
                  className={`p-1 rounded-lg text-[10px] font-bold shrink-0 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                    isDarkMode 
                      ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30" 
                      : "bg-emerald-100 border border-emerald-300/60 text-emerald-800 hover:bg-emerald-200/80"
                  }`}
                  title="تجربة الصوت"
                >
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Alarm Volume */}
            <div className={`p-2 rounded-xl border ${isDarkMode ? "bg-slate-800/40 border-slate-700/60 text-slate-100" : "bg-slate-100/70 border-slate-200 text-slate-800"}`}>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="alarm-vol-slider" className="text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                  <Siren className={`h-3.5 w-3.5 ${isDarkMode ? "text-rose-400" : "text-rose-600"}`} aria-hidden="true" />
                  <span>الإنذار والطوارئ</span>
                </label>
                <span className={`text-[11px] font-mono font-bold ${isDarkMode ? "text-rose-400" : "text-rose-700"}`}>
                  {alarmVolume}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="alarm-vol-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={alarmVolume}
                  aria-label="مستوى صوت صفارة الإنذار"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={alarmVolume}
                  onChange={(e) => handleAlarmVolumeChange(Number(e.target.value))}
                  className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer ${
                    isDarkMode ? "bg-slate-700 accent-rose-500" : "bg-slate-300 accent-rose-600"
                  }`}
                />
                <button
                  onClick={testAlarmSound}
                  aria-label="اختبار صوت صفارة الإنذار"
                  className={`p-1 rounded-lg text-[10px] font-bold shrink-0 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    isDarkMode 
                      ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30" 
                      : "bg-rose-100 border border-rose-300/60 text-rose-800 hover:bg-rose-200/80"
                  }`}
                  title="تجربة الصفارة"
                >
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Dynamic Feedback Toast */}
          {testFeedback && (
            <div role="status" aria-live="polite" className={`p-1.5 rounded-lg text-[11px] text-center font-bold animate-fade-in relative z-10 ${
              isDarkMode 
                ? "bg-amber-500/15 border border-amber-500/30 text-amber-300" 
                : "bg-amber-100/90 border border-amber-300 text-amber-900"
            }`}>
              {testFeedback}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
