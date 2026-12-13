import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { Sun, Moon, RotateCcw, X, Sliders, Eye } from "lucide-react";
import { useUIStore } from "../store/useUIStore";

interface BrightnessQuickControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  theme?: {
    bannerBorderDark?: string;
    bannerBorderLight?: string;
    subtitleColorDark?: string;
    subtitleColorLight?: string;
  };
}

export const BrightnessQuickControlModal: React.FC<BrightnessQuickControlModalProps> = ({
  isOpen,
  onClose,
  triggerRef,
  theme
}) => {
  const { isDarkMode, brightness, setBrightness } = useUIStore();
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // Click outside & Escape key listeners
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        triggerRef?.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  const borderClassDark = theme?.bannerBorderDark || "border-amber-500/40";
  const borderClassLight = theme?.bannerBorderLight || "border-amber-300";

  const presets = [
    { label: "كامل ☀️", val: 100, desc: "100%" },
    { label: "مريح 👁️", val: 85, desc: "85%" },
    { label: "خافت 🌙", val: 70, desc: "70%" },
    { label: "ليلي 🌌", val: 50, desc: "50%" },
  ];

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] pointer-events-auto">
        <motion.div
          ref={dropdownRef}
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          style={{
            position: "fixed",
            top: `${pos.top}px`,
            left: `${pos.left}px`,
            width: `${pos.width}px`,
            maxHeight: `${pos.maxHeight}px`
          }}
          className={`rounded-2xl border shadow-2xl overflow-hidden backdrop-blur-2xl flex flex-col transition-colors duration-300 ${
            isDarkMode
              ? `bg-slate-950/75 text-white ${borderClassDark} shadow-black/80`
              : `bg-white/75 text-slate-900 ${borderClassLight} shadow-amber-500/10`
          }`}
          role="dialog"
          aria-label="التحكم بإنواضحة وسُطوع الشاشة"
        >
          {/* Subtle Close Button */}
          <button
            onClick={onClose}
            className={`absolute top-2 left-2 p-1.5 rounded-xl transition-colors duration-200 cursor-pointer z-20 ${
              isDarkMode ? "hover:bg-slate-800/80 text-slate-400 hover:text-white" : "hover:bg-slate-200/80 text-slate-500 hover:text-slate-800"
            }`}
            title="إغلاق"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Body Content */}
          <div className="p-4 space-y-4 overflow-y-auto">
            {/* Current Level Display */}
            <div className={`p-3 rounded-xl border flex items-center justify-between ${
              isDarkMode ? "bg-slate-900/80 border-slate-800 text-amber-400" : "bg-amber-50 border-amber-200 text-amber-900"
            }`}>
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 shrink-0 text-amber-500" />
                <span className="text-xs font-bold">مستوى السطوع الحالي:</span>
              </div>
              <span className="text-sm font-black font-mono bg-amber-500/20 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                {brightness}%
              </span>
            </div>

            {/* Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                <span className="flex items-center gap-1"><Moon className="w-3 h-3" /> خافت (30%)</span>
                <span className="flex items-center gap-1">ساطع (120%) <Sun className="w-3 h-3" /></span>
              </div>

              <input
                type="range"
                min="30"
                max="120"
                step="5"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none"
              />
            </div>

            {/* Presets Grid */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 block text-right">اختيارات سريعة:</span>
              <div className="grid grid-cols-2 gap-1.5">
                {presets.map((p) => {
                  const isActive = brightness === p.val;
                  return (
                    <button
                      key={p.val}
                      onClick={() => setBrightness(p.val)}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center justify-between cursor-pointer ${
                        isActive
                          ? "bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20 font-black scale-[1.02]"
                          : isDarkMode
                          ? "bg-slate-900/60 hover:bg-slate-800 text-slate-200 border-slate-800"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                      }`}
                    >
                      <span>{p.label}</span>
                      <span className="text-[10px] opacity-75 font-mono">{p.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reset Button */}
            {brightness !== 100 && (
              <button
                onClick={() => setBrightness(100)}
                className={`w-full py-2 px-3 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                    : "bg-slate-200 hover:bg-slate-300 text-slate-700 border-slate-300"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة السطوع الافتراضي (100%)</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};
