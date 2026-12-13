import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AppNotification, markNotificationAsReadInDb } from "../lib/db";
import { 
  Bell, 
  Siren, 
  AlertTriangle, 
  Egg, 
  Bird, 
  Wheat, 
  X, 
  ChevronUp, 
  ChevronDown, 
  ExternalLink,
  Info,
  Trash2,
  EyeOff
} from "lucide-react";

interface StackedNotificationPopupProps {
  notifications: AppNotification[];
  onNavigateToTab: (tabId: string) => void;
  onMarkRead: (id: string) => void;
  onClearAll?: () => void;
}

export const StackedNotificationPopup: React.FC<StackedNotificationPopupProps> = ({
  notifications,
  onNavigateToTab,
  onMarkRead,
  onClearAll,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  // Filter unread and undismissed notifications
  const activeNotifs = notifications.filter(
    (n) => !n.read && !dismissedIds.has(n.id)
  );

  useEffect(() => {
    if (activeNotifs.length === 0) {
      setIsExpanded(false);
    }
  }, [activeNotifs.length]);

  if (activeNotifs.length === 0) return null;

  const topNotif = activeNotifs[0];
  const remainingCount = activeNotifs.length - 1;

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => new Set(prev).add(id));
    markNotificationAsReadInDb(id);
    onMarkRead(id);
  };

  const handleClearAll = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    // Dismiss all currently active popups from floating view so they don't block the screen
    setDismissedIds((prev) => {
      const next = new Set(prev);
      notifications.forEach((n) => next.add(n.id));
      return next;
    });
    setIsExpanded(false);
    // Mark as read in DB so unread badges clear, BUT DO NOT DELETE THEM from the database!
    // They will remain preserved and accessible in "خانة الإشعارات" (NotificationCenter)
    notifications.forEach((n) => {
      markNotificationAsReadInDb(n.id).catch(console.error);
    });
    if (onClearAll) {
      onClearAll();
    }
  };

  const handleAction = (e: React.MouseEvent, notif: AppNotification) => {
    e.stopPropagation();
    markNotificationAsReadInDb(notif.id);
    onMarkRead(notif.id);
    if (notif.actionTab) {
      onNavigateToTab(notif.actionTab);
    } else {
      onNavigateToTab("notifications");
    }
  };

  const getCategoryIcon = (notif: AppNotification) => {
    if (notif.type === "emergency") return <Siren className="h-5 w-5 text-amber-300 animate-bounce" />;
    if (notif.type === "biosecurity") return <AlertTriangle className="h-5 w-5 text-amber-400" />;
    if (notif.category === "egg") return <Egg className="h-5 w-5 text-emerald-300" />;
    if (notif.category === "joint") return <Bird className="h-5 w-5 text-blue-300" />;
    if (notif.category === "feed") return <Wheat className="h-5 w-5 text-amber-400" />;
    return <Info className="h-5 w-5 text-slate-200" />;
  };

  const getCategoryBg = (_notif: AppNotification) => {
    return "bg-slate-800/80 border-slate-700/70 text-slate-200";
  };

  const formatRelativeTime = (timestamp: string | number) => {
    if (!timestamp) return "الآن";
    const notifTime = typeof timestamp === "number" ? timestamp : new Date(timestamp).getTime();
    if (isNaN(notifTime)) return "الآن";
    const diffSec = Math.max(0, Math.floor((Date.now() - notifTime) / 1000));
    if (diffSec < 45) return "الآن";
    if (diffSec < 3600) return `منذ ${Math.floor(diffSec / 60)} د`;
    if (diffSec < 86400) return `منذ ${Math.floor(diffSec / 3600)} س`;
    return `منذ ${Math.floor(diffSec / 86400)} ي`;
  };

  return (
    <div 
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[94vw] sm:w-[500px] select-none pointer-events-none"
      dir="rtl"
    >
      <AnimatePresence mode="wait">
        {/* 1. EXPANDED STACK VIEW */}
        {isExpanded ? (
          <motion.div 
            key="expanded-list"
            initial={{ y: -40, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -40, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="pointer-events-auto flex flex-col gap-2.5"
          >
            {/* Clean Floating Header Bar */}
            <div className="bg-slate-950/90 backdrop-blur-2xl border border-slate-700/80 rounded-3xl px-4 py-3 flex items-center justify-between text-white shadow-2xl">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shadow-md">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-100">تنبيهات خـيرات الرافدين</span>
                  <span className="text-[10px] font-bold text-slate-400">({activeNotifs.length}) إشعارات غير مقروءة</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleClearAll}
                  className="text-xs font-black text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-700/60 transition-all flex items-center gap-1 shadow-sm active:scale-95 cursor-pointer"
                  title="إخفاء التنبيهات المنبثقة (تبقى السجلات محفوظة في خانة الإشعارات)"
                >
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                  <span>إخفاء التنبيهات</span>
                </button>
                <button
                  onClick={() => onNavigateToTab("notifications")}
                  className="text-xs font-black text-amber-200 hover:text-white bg-amber-500/20 hover:bg-amber-500/40 px-3 py-1.5 rounded-xl border border-amber-400/30 transition-all flex items-center gap-1 shadow-sm"
                >
                  <span>المركز</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="p-1.5 rounded-xl bg-slate-900/50 hover:bg-slate-800/80 border border-slate-700/40 text-slate-300 transition-colors"
                  title="طي الإشعارات"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* List of active notifications */}
            <div className="flex flex-col gap-2.5 max-h-[70vh] overflow-y-auto custom-scrollbar p-0.5">
              {activeNotifs.map((notif) => (
                <motion.div
                  key={notif.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 100 }}
                  onClick={(e) => handleAction(e, notif)}
                  className="relative bg-slate-950/80 backdrop-blur-2xl border border-slate-800 rounded-3xl p-4 shadow-xl text-white transition-all hover:border-amber-400/50 hover:bg-slate-900/90 cursor-pointer group overflow-hidden"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Category Icon */}
                    <div className={`p-2.5 rounded-2xl border shrink-0 ${getCategoryBg(notif)}`}>
                      {getCategoryIcon(notif)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 text-right">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs sm:text-sm font-black text-white truncate group-hover:text-amber-300 transition-colors">
                          {notif.title}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0 font-mono bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-700/40">
                          {formatRelativeTime(notif.createdAt || notif.timestamp)}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-200 leading-relaxed">
                        {notif.message}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-800/80 text-[11px] font-bold text-slate-300">
                        <div className="flex items-center gap-1.5">
                          {notif.role && (
                            <span className="bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700/40 text-slate-300 text-[10px]">
                              {notif.role}
                            </span>
                          )}
                          {notif.hall && (
                            <span className="bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-400/30 text-amber-300 text-[10px]">
                              {notif.hall}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-amber-300 font-black group-hover:translate-x-[-2px] transition-transform">
                          <span>عرض والتنفيذ</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </div>

                    {/* Close button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDismiss(notif.id);
                      }}
                      className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors shrink-0"
                      title="إغلاق"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ) : (
          /* 2. COLLAPSED SWIPEABLE iOS BANNER */
          <motion.div
            key={topNotif.id}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.4}
            onDragEnd={(_, info) => {
              // Swipe up or fast drag to dismiss
              if (info.offset.y < -30 || info.velocity.y < -200 || Math.abs(info.offset.x) > 80) {
                handleDismiss(topNotif.id);
              }
            }}
            initial={{ y: -80, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -80, opacity: 0, scale: 0.85 }}
            transition={{ type: "spring", stiffness: 450, damping: 28 }}
            className="pointer-events-auto relative group cursor-grab active:cursor-grabbing"
            onClick={() => setIsExpanded(true)}
          >
            {/* Background Stack Cards for remaining count */}
            {remainingCount > 0 && (
              <>
                <div 
                  className="absolute inset-x-3 -bottom-2 h-12 bg-slate-950/40 backdrop-blur-xl border border-slate-700/40 rounded-3xl shadow-lg pointer-events-none transition-transform group-hover:translate-y-1" 
                  style={{ transform: "scale(0.95)" }}
                />
                {remainingCount > 1 && (
                  <div 
                    className="absolute inset-x-6 -bottom-4 h-10 bg-slate-950/25 backdrop-blur-md border border-slate-700/30 rounded-3xl shadow-md pointer-events-none transition-transform group-hover:translate-y-1.5" 
                    style={{ transform: "scale(0.90)" }}
                  />
                )}
              </>
            )}

            {/* Main Primary Notification Banner */}
            <div className="relative bg-slate-950/90 backdrop-blur-2xl border border-slate-700/80 rounded-[26px] p-4 shadow-2xl text-white transition-all group-hover:border-amber-400/50 group-hover:bg-slate-950">
              
              {/* Header Bar within Banner */}
              <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shadow-sm">
                    <Bell className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[11px] font-black text-slate-200 tracking-wide">خيرات الرافدين • تنبيه نظام</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 font-mono bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700/40">
                    {formatRelativeTime(topNotif.createdAt || topNotif.timestamp)}
                  </span>
                  <button
                    onClick={handleClearAll}
                    className="px-2 py-0.5 rounded-lg text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-700/60 text-[10px] font-black flex items-center gap-1 transition-all shadow-xs active:scale-95 cursor-pointer"
                    title="إخفاء التنبيه المنبثق (يبقى محفوظاً في خانة الإشعارات)"
                  >
                    <EyeOff className="h-3 w-3 text-slate-400" />
                    <span>إخفاء</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDismiss(topNotif.id);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
                    title="تجاهل"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Body Content */}
              <div className="flex items-start gap-3">
                <div className={`p-2.5 rounded-2xl border shrink-0 ${getCategoryBg(topNotif)}`}>
                  {getCategoryIcon(topNotif)}
                </div>

                <div className="flex-1 min-w-0 text-right">
                  <h4 className="text-xs sm:text-sm font-black text-white truncate mb-0.5 group-hover:text-amber-300 transition-colors">
                    {topNotif.title}
                  </h4>
                  <p className="text-xs font-semibold text-slate-200 leading-snug line-clamp-2">
                    {topNotif.message}
                  </p>
                </div>
              </div>

              {/* Bottom Actions & Swipe Indicator Bar */}
              <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  {remainingCount > 0 ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsExpanded(true);
                      }}
                      className="text-[10px] font-black text-amber-200 flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 px-2.5 py-1 rounded-full border border-amber-400/30 transition-all cursor-pointer"
                    >
                      <span>+{remainingCount} إشعارات أخرى</span>
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <span>اسحب للأعلى للإغلاق ☝️</span>
                    </span>
                  )}
                </div>

                <button 
                  onClick={(e) => handleAction(e, topNotif)}
                  className="text-xs font-black text-slate-950 bg-amber-500 hover:bg-amber-400 px-3.5 py-1 rounded-xl border border-amber-300 flex items-center gap-1 transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <span>فتح 🚀</span>
                </button>
              </div>

              {/* Touch Pill Handle at bottom center */}
              <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto mt-2 transition-all group-hover:bg-slate-500 group-hover:w-14" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
