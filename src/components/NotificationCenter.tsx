import React, { useState } from "react";
import { useUIStore } from "../store/useUIStore";
import { EmptyState } from "./common/EmptyState";
import { ConfirmModal } from "./common/ConfirmModal";
import { 
  AppNotification, 
  markNotificationAsReadInDb, 
  markAllNotificationsAsReadInDb, 
  clearAllNotificationsInDb 
} from "../lib/db";
import { 
  Bell, 
  Siren, 
  AlertTriangle, 
  Egg, 
  Bird, 
  Wheat, 
  CheckCircle2, 
  Trash2, 
  Search, 
  Filter, 
  ExternalLink, 
  RefreshCw,
  Clock,
  ShieldAlert,
  Inbox,
  CheckCheck,
  Zap,
  Layers,
  Info,
  X,
  Camera,
  Eye
} from "lucide-react";

interface NotificationCenterProps {
  notifications: AppNotification[];
  onNavigateToTab: (tabId: string) => void;
  onRefresh?: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  onNavigateToTab,
  onRefresh
}) => {
  const isDarkMode = useUIStore((state) => state.isDarkMode);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const handleInstantRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (onRefresh) {
        await onRefresh();
      }
      window.dispatchEvent(new Event("kf_notifications_updated"));
      useUIStore.getState().addNotification("success", "✓ تم تحديث واسترجاع سجل الإشعارات بنجاح من الخادم");
    } catch (e) {
      console.warn("Refresh notifications notice:", e);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Statistics
  const totalCount = notifications.length;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const emergencyCount = notifications.filter(
    (n) => n.type === "emergency" || n.type === "biosecurity" || n.priority === "urgent"
  ).length;
  const workerEntriesCount = notifications.filter(
    (n) => n.type === "worker_entry"
  ).length;

  // Filtered list
  const filteredNotifications = notifications.filter((notif) => {
    // 1. Category/Type filter
    if (activeFilter === "unread" && notif.read) return false;
    if (activeFilter === "emergency" && notif.type !== "emergency" && notif.type !== "biosecurity" && notif.priority !== "urgent") return false;
    if (activeFilter === "worker" && notif.type !== "worker_entry") return false;
    if (activeFilter === "biosecurity" && notif.type !== "biosecurity") return false;

    // 2. Search query filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const matchTitle = notif.title.toLowerCase().includes(query);
      const matchMsg = notif.message.toLowerCase().includes(query);
      const matchRole = notif.role?.toLowerCase().includes(query);
      const matchHall = notif.hall?.toLowerCase().includes(query);
      return matchTitle || matchMsg || matchRole || matchHall;
    }

    return true;
  });

  const handleMarkAllRead = async () => {
    await markAllNotificationsAsReadInDb();
    if (onRefresh) onRefresh();
  };

  const handleClearAll = async () => {
    await clearAllNotificationsInDb();
    if (onRefresh) await onRefresh();
    window.dispatchEvent(new Event("kf_notifications_updated"));
    setShowClearConfirm(false);
  };

  const formatFullDate = (notif: AppNotification) => {
    if (notif.timestamp) return notif.timestamp;
    if (notif.createdAt) {
      const d = new Date(notif.createdAt);
      return d.toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return "الآن";
  };

  const formatRelativeTime = (createdAt?: number) => {
    if (!createdAt) return "الآن";
    const diffSec = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
    if (diffSec < 45) return "الآن";
    if (diffSec < 3600) return `منذ ${Math.floor(diffSec / 60)} دقيقة`;
    if (diffSec < 86400) return `منذ ${Math.floor(diffSec / 3600)} ساعة`;
    return `منذ ${Math.floor(diffSec / 86400)} يوم`;
  };

  const getNotificationIcon = (notif: AppNotification) => {
    if (notif.type === "emergency") return <Siren className="h-6 w-6 text-rose-500 animate-pulse" />;
    if (notif.type === "biosecurity") return <AlertTriangle className="h-6 w-6 text-amber-500" />;
    if (notif.category === "egg") return <Egg className="h-6 w-6 text-emerald-500" />;
    if (notif.category === "joint") return <Bird className="h-6 w-6 text-blue-500" />;
    if (notif.category === "feed") return <Wheat className="h-6 w-6 text-yellow-500" />;
    return <Info className="h-6 w-6 text-cyan-500" />;
  };

  const getNotificationBadgeClass = (notif: AppNotification) => {
    if (notif.type === "emergency") return isDarkMode ? "bg-rose-500/20 text-rose-300 border-rose-500/40" : "bg-rose-100 text-rose-950 border-rose-300 font-black shadow-sm";
    if (notif.type === "biosecurity") return isDarkMode ? "bg-amber-500/20 text-amber-300 border-amber-500/40" : "bg-amber-100 text-amber-950 border-amber-300 font-black shadow-sm";
    if (notif.category === "egg") return isDarkMode ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" : "bg-emerald-100 text-emerald-950 border-emerald-300 font-black shadow-sm";
    if (notif.category === "joint") return isDarkMode ? "bg-blue-500/20 text-blue-300 border-blue-500/40" : "bg-blue-100 text-blue-950 border-blue-300 font-black shadow-sm";
    if (notif.category === "feed") return isDarkMode ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/40" : "bg-yellow-100 text-yellow-950 border-yellow-300 font-black shadow-sm";
    return isDarkMode ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" : "bg-cyan-100 text-cyan-950 border-cyan-300 font-black shadow-sm";
  };

  return (
    <div className="space-y-6 select-none animate-fade-in pb-12" dir="rtl">
      
      {/* 1. HEADER BANNER */}
      <div className={`p-6 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden transition-all duration-300 ${
        isDarkMode
          ? "bg-slate-900 text-white border-slate-800"
          : "bg-white text-slate-900 border-amber-200/80 shadow-amber-900/5"
      }`}>
        {/* Ambient background glow */}
        <div className={`absolute top-0 right-0 w-96 h-96 rounded-full filter blur-3xl pointer-events-none ${isDarkMode ? "bg-amber-500/10" : "bg-amber-400/15"}`} />
        <div className={`absolute bottom-0 left-0 w-96 h-96 rounded-full filter blur-3xl pointer-events-none ${isDarkMode ? "bg-blue-500/10" : "bg-blue-400/15"}`} />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className={`p-3 border rounded-2xl shadow-lg ${
                isDarkMode ? "bg-amber-500/20 border-amber-400/30 text-amber-300" : "bg-amber-100 border-amber-300 text-amber-900"
              }`}>
                <Bell className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className={`text-2xl sm:text-3xl font-black font-arabic-title ${isDarkMode ? "text-white" : "text-slate-950"}`}>مركز الإشعارات والتنبيهات المباشرة</h1>
                </div>
                <p className={`text-xs sm:text-sm font-medium mt-1 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  سجل حي وشامل يوثق كل تنبيهات الطوارئ وإدخالات العمال وعتبات الأمان في مشروع الخيرات
                </p>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleInstantRefresh}
              disabled={isRefreshing}
              className={`px-4 py-2.5 rounded-xl text-xs font-black border transition-all flex items-center gap-2 shadow-sm active:scale-95 cursor-pointer disabled:opacity-75 ${
                isDarkMode
                  ? "bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700"
                  : "bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 shadow-sm"
              }`}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin text-amber-500" : ""}`} />
              <span>{isRefreshing ? "جاري التحديث..." : "تحديث فوري"}</span>
            </button>

            <button
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className={`px-4 py-2.5 rounded-xl disabled:opacity-50 text-xs font-black border transition-all flex items-center gap-2 shadow-sm active:scale-95 cursor-pointer ${
                isDarkMode
                  ? "bg-slate-800 hover:bg-slate-700 text-white border-slate-700"
                  : "bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border-emerald-300 shadow-sm"
              }`}
            >
              <CheckCheck className={`h-4 w-4 ${isDarkMode ? "text-emerald-400" : "text-emerald-700"}`} />
              <span>تحديد الكل كُمقروء</span>
            </button>

            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={totalCount === 0}
              className={`px-4 py-2.5 rounded-xl disabled:opacity-50 text-xs font-black border transition-all flex items-center gap-2 shadow-sm active:scale-95 cursor-pointer ${
                isDarkMode
                  ? "bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border-rose-500/40"
                  : "bg-rose-100 hover:bg-rose-200 text-rose-950 border-rose-300 shadow-sm"
              }`}
            >
              <Trash2 className={`h-4 w-4 ${isDarkMode ? "text-rose-400" : "text-rose-700"}`} />
              <span>تفريغ السجل</span>
            </button>
          </div>
        </div>

        {/* 2. STATS OVERVIEW CARDS */}
        <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t ${isDarkMode ? "border-slate-800/80" : "border-slate-200"}`}>
          {/* Card 1: Total */}
          <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
            isDarkMode ? "bg-slate-800/60 border-slate-700/60" : "bg-slate-50 border-slate-200 shadow-sm"
          }`}>
            <div className={`p-3 rounded-xl border shrink-0 ${
              isDarkMode ? "bg-blue-500/20 text-blue-300 border-blue-500/30" : "bg-blue-100 text-blue-900 border-blue-300"
            }`}>
              <Inbox className="h-5 w-5" />
            </div>
            <div>
              <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>إجمالي السجل</span>
              <h3 className={`text-xl font-black font-mono ${isDarkMode ? "text-white" : "text-slate-950"}`}>{totalCount}</h3>
            </div>
          </div>

          {/* Card 2: Unread */}
          <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
            isDarkMode ? "bg-slate-800/60 border-slate-700/60" : "bg-slate-50 border-slate-200 shadow-sm"
          }`}>
            <div className={`p-3 rounded-xl border shrink-0 ${
              isDarkMode ? "bg-amber-500/20 text-amber-300 border-amber-500/30" : "bg-amber-100 text-amber-900 border-amber-300"
            }`}>
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>غير مقروءة</span>
              <h3 className={`text-xl font-black font-mono ${isDarkMode ? "text-amber-300" : "text-amber-950"}`}>{unreadCount}</h3>
            </div>
          </div>

          {/* Card 3: Emergency */}
          <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
            isDarkMode ? "bg-slate-800/60 border-slate-700/60" : "bg-slate-50 border-slate-200 shadow-sm"
          }`}>
            <div className={`p-3 rounded-xl border shrink-0 ${
              isDarkMode ? "bg-rose-500/20 text-rose-300 border-rose-500/30" : "bg-rose-100 text-rose-900 border-rose-300"
            }`}>
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>طوارئ وتنبيهات</span>
              <h3 className={`text-xl font-black font-mono ${isDarkMode ? "text-rose-400" : "text-rose-950"}`}>{emergencyCount}</h3>
            </div>
          </div>

          {/* Card 4: Worker Entries */}
          <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
            isDarkMode ? "bg-slate-800/60 border-slate-700/60" : "bg-slate-50 border-slate-200 shadow-sm"
          }`}>
            <div className={`p-3 rounded-xl border shrink-0 ${
              isDarkMode ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" : "bg-emerald-100 text-emerald-900 border-emerald-300"
            }`}>
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>إدخالات الميدان</span>
              <h3 className={`text-xl font-black font-mono ${isDarkMode ? "text-emerald-300" : "text-emerald-950"}`}>{workerEntriesCount}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CONTROLS BAR: SEARCH & FILTERS */}
      <div className={`p-4 rounded-3xl border flex flex-col md:flex-row items-center justify-between gap-4 ${
        isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200 shadow-sm"
      }`}>
        {/* Search input */}
        <div className="relative w-full md:w-80">
          <Search className={`absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`} aria-hidden="true" />
          <input
            id="notif-search-input"
            aria-label="البحث في الإشعارات والتنبيهات"
            aria-describedby="notif-search-desc"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث في الإشعارات والتنبيهات..."
            className={`w-full pl-4 pr-10 py-2.5 rounded-2xl border text-xs font-bold focus:outline-none transition-all ${
              isDarkMode
                ? "bg-slate-800 border-slate-700 text-white placeholder:text-slate-400 focus:border-amber-400"
                : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500 focus:border-amber-500 shadow-sm"
            }`}
          />
          <span id="notif-search-desc" className="sr-only">ابحث بالعنوان أو الرسالة أو القاعة أو الدور</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              aria-label="مسح كلمة البحث"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar w-full md:w-auto pb-1 md:pb-0" role="tablist" aria-label="تصفية الإشعارات والتنبيهات">
          {[
            { id: "all", label: "الكل", count: totalCount, icon: Layers },
            { id: "unread", label: "غير المقروءة 📬", count: unreadCount, color: "bg-amber-100 text-amber-800 border-amber-300" },
            { id: "emergency", label: "الطوارئ 🔴", count: emergencyCount, color: "bg-rose-100 text-rose-800 border-rose-300" },
            { id: "worker", label: "إدخالات العمال 📥", count: workerEntriesCount, color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
            { id: "biosecurity", label: "عتبات الأمان ⚠️", count: notifications.filter(n => n.type === "biosecurity").length, color: "bg-amber-100 text-amber-800 border-amber-300" },
          ].map((chip) => {
            const isActive = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                role="tab"
                aria-selected={isActive}
                aria-label={`تصفية حسب ${chip.label} (${chip.count})`}
                onClick={() => setActiveFilter(chip.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap flex items-center gap-1.5 border cursor-pointer ${
                  isActive
                    ? isDarkMode ? "bg-slate-900 text-amber-300 border-slate-900 shadow-md scale-105" : "bg-amber-400 text-slate-950 border-amber-400 font-black shadow-md scale-105"
                    : isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700" : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-200 font-bold shadow-sm"
                }`}
              >
                <span>{chip.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                  isActive
                    ? isDarkMode ? "bg-amber-400/20 text-amber-200" : "bg-slate-950/20 text-slate-950 font-black"
                    : isDarkMode ? "bg-slate-700 text-slate-300" : "bg-slate-200 text-slate-800 font-bold"
                }`}>
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. NOTIFICATIONS TIMELINE LIST */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <EmptyState
            title="لا توجد إشعارات تطابق اختيارك"
            description={
              searchQuery || activeFilter !== "all"
                ? `لم يتم العثور على تنبيهات أو رسائل تطابق البحث "${searchQuery}" أو الفئة المحددة.`
                : "جميع التنبيهات وإدخالات العمال الجديدة وسجلات البيئة ستظهر هنا تلقائياً وفي الوقت الفعلي."
            }
            icon={Bell}
            helperTip="تظهر إشعارات الطوارئ باللون الأحمر مع صوت تنبيهي مباشر للمشرفين."
            primaryAction={
              searchQuery || activeFilter !== "all"
                ? {
                    label: "إعادة تعيين البحث والفلترة 🔄",
                    onClick: () => {
                      setSearchQuery("");
                      setActiveFilter("all");
                    },
                  }
                : {
                    label: "استرجاع وتحديث الإشعارات من الخادم 🔄",
                    onClick: handleInstantRefresh,
                  }
            }
          />
        ) : (
          filteredNotifications.map((notif) => {
            const isUnread = !notif.read;
            return (
              <div
                key={notif.id}
                className={`group p-5 rounded-3xl border transition-all duration-300 shadow-sm hover:shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden ${
                  isDarkMode
                    ? isUnread
                      ? "border-amber-500/50 bg-slate-900/90 ring-1 ring-amber-500/30"
                      : "border-slate-800 bg-slate-900/80 hover:border-slate-700"
                    : isUnread
                      ? "border-amber-400 bg-amber-50/70 ring-1 ring-amber-400/50 shadow-md"
                      : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                {/* Status indicator bar */}
                <div className={`absolute right-0 top-0 bottom-0 w-2 ${
                  notif.priority === "urgent"
                    ? "bg-rose-500 animate-pulse"
                    : notif.priority === "high"
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                }`} />

                {/* Main Notification info */}
                <div className="flex items-start gap-4 pr-3 min-w-0">
                  {/* Icon Avatar */}
                  <div className={`p-3 rounded-2xl border shrink-0 ${getNotificationBadgeClass(notif)}`}>
                    {getNotificationIcon(notif)}
                  </div>

                  <div className="space-y-1.5 min-w-0 text-right">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-sm font-black transition-colors ${
                        isDarkMode ? "text-white group-hover:text-amber-300" : "text-slate-950 group-hover:text-amber-700 font-black"
                      }`}>
                        {notif.title}
                      </h3>

                      {/* Unread Pill */}
                      {isUnread && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black animate-pulse">
                          جديد
                        </span>
                      )}

                      {/* Priority Tag */}
                      {notif.priority === "urgent" && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black shadow-sm">
                          🚨 طوارئ عاجلة
                        </span>
                      )}

                      {/* Role or Hall Badge */}
                      {notif.role && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          isDarkMode
                            ? "bg-slate-800 text-slate-300 border-slate-700"
                            : "bg-slate-100 text-slate-800 border-slate-300 font-bold"
                        }`}>
                          {notif.role}
                        </span>
                      )}
                      {notif.hall && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          isDarkMode
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                            : "bg-amber-100 text-amber-950 border-amber-300 font-bold"
                        }`}>
                          {notif.hall}
                        </span>
                      )}
                    </div>

                    <p className={`text-xs font-bold leading-relaxed ${
                      isDarkMode ? "text-slate-300" : "text-slate-800"
                    }`}>
                      {notif.message}
                    </p>

                    {/* Media Photo Attachment Preview */}
                    {notif.mediaUrl && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setPreviewImageUrl(notif.mediaUrl!)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer shadow-sm active:scale-95 ${
                            isDarkMode
                              ? "bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700"
                              : "bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300"
                          }`}
                        >
                          <Camera className="h-3.5 w-3.5 text-amber-500" />
                          <span>معاينة الصورة المرفقة بالتقرير</span>
                          <Eye className="h-3.5 w-3.5 opacity-80" />
                        </button>
                      </div>
                    )}

                    {/* Timestamp */}
                    <div className={`flex items-center gap-3 text-[11px] font-bold pt-1 ${
                      isDarkMode ? "text-slate-400" : "text-slate-600"
                    }`}>
                      <div className="flex items-center gap-1 font-mono">
                        <Clock className={`h-3.5 w-3.5 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`} />
                        <span>{formatFullDate(notif)}</span>
                      </div>
                      <span className={`font-bold px-2 py-0.5 rounded border ${
                        isDarkMode
                          ? "text-amber-300 bg-amber-500/10 border-amber-500/30"
                          : "text-amber-950 bg-amber-100 border-amber-300 font-bold"
                      }`}>
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right / Left Action Controls */}
                <div className="flex items-center gap-2 self-end md:self-center shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  {/* Mark Read/Unread Toggle */}
                  <button
                    onClick={() => {
                      markNotificationAsReadInDb(notif.id, isUnread);
                      if (onRefresh) onRefresh();
                    }}
                    className={`px-3 py-2 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 border ${
                      isUnread
                        ? "bg-amber-500 text-slate-950 font-black border-amber-500 hover:bg-amber-600 shadow-sm"
                        : isDarkMode
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30 font-bold"
                          : "bg-emerald-100 text-emerald-950 border-emerald-300 hover:bg-emerald-200 font-black shadow-sm"
                    }`}
                    title={isUnread ? "تحديد هذا الإشعار كمقروء" : "إعادة الإشعار لغير مقروء"}
                  >
                    <CheckCircle2 className={`h-4 w-4 ${isUnread ? "text-slate-950" : isDarkMode ? "text-emerald-400" : "text-emerald-800"}`} />
                    <span>{isUnread ? "تحديد كمقروء" : "تمت المراجعة ✓"}</span>
                  </button>

                  {/* Jump Action Button */}
                  {notif.actionTab && (
                    <button
                      onClick={() => {
                        markNotificationAsReadInDb(notif.id);
                        onNavigateToTab(notif.actionTab!);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 ${
                        isDarkMode
                          ? "bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-800"
                          : "bg-slate-950 hover:bg-slate-800 text-amber-300 border-slate-950"
                      }`}
                    >
                      <span>الانتقال للقسم</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* PHOTO PREVIEW LIGHTBOX MODAL */}
      {previewImageUrl && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewImageUrl(null)}
        >
          <div 
            className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-4 relative shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-black text-amber-300 flex items-center gap-2">
                <Camera className="h-4 w-4" />
                معاينة الصورة المرفقة بتقرير العامل
              </span>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="w-full mt-4 max-h-[75vh] flex items-center justify-center overflow-auto rounded-2xl bg-black/40 p-2">
              <img
                src={previewImageUrl}
                alt="صورة التقرير المرفقة"
                className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* CLEAR ALL CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={handleClearAll}
        title="تأكيد مسح وتفريغ سجل الإشعارات"
        message="هل أنت متاكد من رغبتك في تفريغ كافة الإشعارات والتنبيهات المسجلة نهائياً؟ سيتم مسح السجل فوراً ولن يمكن استعادته."
        confirmLabel="نعم، تفريغ السجل نهائياً"
        cancelLabel="إلغاء الإجراء"
        isDestructive={true}
      />

    </div>
  );
};

export default NotificationCenter;
