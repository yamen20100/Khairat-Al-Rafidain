import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { User } from "firebase/auth";
import { X, RefreshCw, LogOut, ShieldCheck, Cloud, LogIn, AlertCircle } from "lucide-react";
import { useUIStore } from "../store/useUIStore";
import { googleSignIn, googleSignInWithRedirect } from "../lib/googleApi";

interface GoogleAuthQuickDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  isLoggingIn: boolean;
  isSyncing: boolean;
  onSync: () => void;
  onGoogleSuccess?: (user: User, token: string) => void;
  theme?: {
    bannerBorderDark?: string;
    bannerBorderLight?: string;
    subtitleColorDark?: string;
    subtitleColorLight?: string;
  };
}

// Authentic Google Multi-Color 'G' Icon Component
export const GoogleGIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

export const GoogleAuthQuickDrawer: React.FC<GoogleAuthQuickDrawerProps> = ({
  isOpen,
  onClose,
  triggerRef,
  user,
  onLogin,
  onLogout,
  isLoggingIn,
  isSyncing,
  onSync,
  onGoogleSuccess,
  theme
}) => {
  const { isDarkMode } = useUIStore();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [localLoading, setLocalLoading] = useState(false);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  const borderClassDark = theme?.bannerBorderDark || "border-sky-500/40";
  const borderClassLight = theme?.bannerBorderLight || "border-sky-300";
  const subtitleColorDark = theme?.subtitleColorDark || "text-sky-400";

  const handleDirectGoogleSignIn = async () => {
    setLocalLoading(true);
    setLocalNotice(null);
    try {
      const result = await googleSignIn();
      if (result && result.user && result.accessToken) {
        if (onGoogleSuccess) {
          onGoogleSuccess(result.user, result.accessToken);
        }
        onClose();
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        setLocalNotice("تم إغلاق نافذة تسجيل الدخول. يمكنك الضغط للبدء مجدداً.");
      } else if (err?.code === 'auth/popup-blocked') {
        setLocalNotice("تم حظر النافذة المنبثقة من قبل المتصفح. يمكنك استخدام رابط إعادة التوجيه Direct.");
      } else {
        setLocalNotice(err?.message || "تعذر الربط، يرجى إعادة المحاولة.");
      }
    } finally {
      setLocalLoading(false);
    }
  };

  const handleRedirectSignIn = async () => {
    try {
      await googleSignInWithRedirect();
    } catch (err) {
      console.error(err);
    }
  };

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
      width: 310,
      arrowLeft: 155,
      maxHeight: 480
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

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        drawerRef.current &&
        !drawerRef.current.contains(event.target as Node) &&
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

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-drawer-title"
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
          className={`z-[99999] rounded-2xl p-4 shadow-2xl border overflow-y-auto backdrop-blur-2xl ${
            isDarkMode
              ? `bg-slate-900/75 ${borderClassDark} text-slate-100 shadow-slate-950/80`
              : `bg-white/75 border-slate-200 text-slate-800 shadow-xl shadow-slate-900/15`
          }`}
          dir="rtl"
        >
          {/* Arrow Indicator */}
          <div
            style={{ left: `${pos.arrowLeft}px` }}
            className={`absolute -top-1.5 -translate-x-1/2 w-3 h-3 rotate-45 border-t border-r ${
              isDarkMode ? `bg-slate-900/80 ${borderClassDark}` : `bg-white/80 border-slate-200`
            }`}
            aria-hidden="true"
          />

          {/* Drawer Header */}
          <div
            className={`flex items-center justify-between pb-2.5 mb-3 border-b relative z-10 ${
              isDarkMode ? "border-slate-800" : "border-slate-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <GoogleGIcon className="w-5 h-5 shrink-0" />
              <div className="text-right">
                <h4 id="google-drawer-title" className={`font-black text-xs ${isDarkMode ? subtitleColorDark : "text-slate-800"}`}>
                  حساب غوغل والمزامنة
                </h4>
                <p className={`text-[10px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  مزامنة البيانات السحابية السريعة
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق قائمة مزامنة غوغل"
              className={`p-1 rounded-lg transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                isDarkMode
                  ? "text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
              }`}
              title="إغلاق"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* User Account Info Box */}
          <div className="space-y-3 relative z-10">
            {user ? (
              <div
                className={`p-3 rounded-xl border relative overflow-hidden ${
                  isDarkMode
                    ? "bg-slate-800/60 border-emerald-500/40 text-slate-100"
                    : "bg-emerald-50/90 border-emerald-300/80 text-emerald-950 shadow-xs"
                }`}
              >
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || "Google Account"}
                      className="w-10 h-10 rounded-full object-cover border-2 border-emerald-400 shrink-0 shadow-xs"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center shrink-0 text-sm shadow-xs">
                      {user.displayName?.charAt(0) || user.email?.charAt(0) || "G"}
                    </div>
                  )}
                  <div className="text-right overflow-hidden">
                    <div className="flex items-center gap-1.5">
                      <h5 className="font-bold text-xs truncate">
                        {user.displayName || "حساب غوغل"}
                      </h5>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-400/30">
                        <ShieldCheck className="w-2.5 h-2.5" />
                        موثق
                      </span>
                    </div>
                    <p className={`text-[11px] truncate font-mono mt-0.5 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                      {user.email || "متصل بسحابة المشروع"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-emerald-500/20 flex items-center justify-between text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <Cloud className="w-3.5 h-3.5 animate-pulse" />
                    المزامنة السحابية نشطة
                  </span>
                  <button
                    onClick={() => {
                      onSync();
                      onClose();
                    }}
                    disabled={isSyncing}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer text-[10px]"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`} />
                    <span>{isSyncing ? "مزامنة..." : "تحديث المزامنة"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`p-3 rounded-xl border text-center ${
                  isDarkMode
                    ? "bg-slate-800/40 border-slate-700 text-slate-300"
                    : "bg-amber-50/80 border-amber-200/80 text-amber-950"
                }`}
              >
                <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300">
                  <GoogleGIcon className="w-6 h-6" />
                </div>
                <h5 className="font-bold text-xs">لم يتم تسجيل الدخول بعد</h5>
                <p className={`text-[11px] mt-1 ${isDarkMode ? "text-slate-400" : "text-amber-800"}`}>
                  قم بتسجيل الدخول للحفاظ على نسخ احتياطي سحابي تلقائي لبيانات المزرعة وسجلات الفرز.
                </p>

                <button
                  onClick={handleDirectGoogleSignIn}
                  disabled={isLoggingIn || localLoading}
                  className="mt-3 w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-bold text-xs shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <GoogleGIcon className="w-4.5 h-4.5 shrink-0" />
                  <span>{isLoggingIn || localLoading ? "جاري الاتصال بـ Google..." : "تسجيل الدخول باستخدام Google"}</span>
                </button>

                {localNotice && (
                  <div className="mt-2.5 p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-[11px] font-bold text-center animate-fade-in flex flex-col gap-1.5 items-center">
                    <div className="flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{localNotice}</span>
                    </div>
                    {localNotice.includes("حظر") && (
                      <button
                        onClick={handleRedirectSignIn}
                        className="px-2 py-1 bg-amber-600 text-white rounded-md text-[10px] font-bold hover:bg-amber-700 transition-colors"
                      >
                        الدخول عبر التوجيه المباشر Redirect
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Additional Quick Actions if logged in */}
            {user && (
              <div className="pt-1">
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className={`w-full py-1.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                    isDarkMode
                      ? "bg-rose-950/40 hover:bg-rose-900/60 border-rose-500/40 text-rose-300"
                      : "bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-800 shadow-xs"
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>تسجيل الخروج من الحساب</span>
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
