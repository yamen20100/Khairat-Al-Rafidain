import React, { useState, useEffect, useRef } from "react";
import { User } from "firebase/auth";
import { useUIStore } from "../store/useUIStore";
import { 
  TrendingUp, 
  Volume2, 
  Camera, 
  UserCheck, 
  Egg, 
  Bird, 
  Wheat, 
  FileSpreadsheet, 
  Settings,
  Bell,
  GripVertical,
  LayoutGrid,
  Command,
  AlignRight,
  Minimize2,
  Pin,
  MapPin
  ,PackageOpen
} from "lucide-react";

interface SidebarNavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  unreadCounts?: {
    egg: number;
    joint1: number;
    joint2: number;
    feed: number;
    portals: number;
    notifications?: number;
  };
  notificationsCount?: number;
  user?: User | null;
}

interface Position {
  x: number;
  y: number;
}

const getDotStyles = (color: string, isDarkMode: boolean) => {
  const map: Record<
    string,
    {
      container: string;
      icon: string;
      aura: string;
      text: string;
      subText: string;
      tooltipText: string;
      tooltipIcon: string;
    }
  > = {
    amber: {
      container: isDarkMode
        ? "bg-slate-950/80 border-amber-400/80 text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.25)] hover:border-amber-300 hover:bg-slate-900/90"
        : "bg-white/95 border-amber-500 text-amber-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:border-amber-600 hover:bg-amber-50 ring-2 ring-amber-400/50",
      icon: isDarkMode
        ? "bg-amber-500/30 border-amber-400/70 text-amber-300 shadow-inner"
        : "bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/40",
      aura: "from-amber-500/40 via-yellow-400/30 to-amber-300/20",
      text: isDarkMode ? "text-amber-200" : "text-amber-950 font-black",
      subText: isDarkMode ? "text-amber-400/90" : "text-amber-800",
      tooltipText: "text-amber-400",
      tooltipIcon: "text-amber-500",
    },
    orange: {
      container: isDarkMode
        ? "bg-slate-950/80 border-orange-400/80 text-orange-300 shadow-[0_0_25px_rgba(249,115,22,0.25)] hover:border-orange-300 hover:bg-slate-900/90"
        : "bg-white/95 border-orange-500 text-orange-950 shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:border-orange-600 hover:bg-orange-50 ring-2 ring-orange-400/50",
      icon: isDarkMode
        ? "bg-orange-500/30 border-orange-400/70 text-orange-300 shadow-inner"
        : "bg-orange-500 text-slate-950 border-orange-400 shadow-md shadow-orange-500/40",
      aura: "from-orange-500/40 via-amber-400/30 to-orange-300/20",
      text: isDarkMode ? "text-orange-200" : "text-orange-950 font-black",
      subText: isDarkMode ? "text-orange-400/90" : "text-orange-800",
      tooltipText: "text-orange-400",
      tooltipIcon: "text-orange-500",
    },
    rose: {
      container: isDarkMode
        ? "bg-slate-950/80 border-rose-400/80 text-rose-300 shadow-[0_0_25px_rgba(244,63,94,0.25)] hover:border-rose-300 hover:bg-slate-900/90"
        : "bg-white/95 border-rose-500 text-rose-950 shadow-[0_0_20px_rgba(244,63,94,0.3)] hover:border-rose-600 hover:bg-rose-50 ring-2 ring-rose-400/50",
      icon: isDarkMode
        ? "bg-rose-500/30 border-rose-400/70 text-rose-300 shadow-inner"
        : "bg-rose-500 text-white border-rose-400 shadow-md shadow-rose-500/40",
      aura: "from-rose-500/40 via-pink-400/30 to-rose-300/20",
      text: isDarkMode ? "text-rose-200" : "text-rose-950 font-black",
      subText: isDarkMode ? "text-rose-400/90" : "text-rose-800",
      tooltipText: "text-rose-400",
      tooltipIcon: "text-rose-500",
    },
    purple: {
      container: isDarkMode
        ? "bg-slate-950/80 border-purple-400/80 text-purple-300 shadow-[0_0_25px_rgba(168,85,247,0.25)] hover:border-purple-300 hover:bg-slate-900/90"
        : "bg-white/95 border-purple-500 text-purple-950 shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:border-purple-600 hover:bg-purple-50 ring-2 ring-purple-400/50",
      icon: isDarkMode
        ? "bg-purple-500/30 border-purple-400/70 text-purple-300 shadow-inner"
        : "bg-purple-500 text-white border-purple-400 shadow-md shadow-purple-500/40",
      aura: "from-purple-500/40 via-violet-400/30 to-purple-300/20",
      text: isDarkMode ? "text-purple-200" : "text-purple-950 font-black",
      subText: isDarkMode ? "text-purple-400/90" : "text-purple-800",
      tooltipText: "text-purple-400",
      tooltipIcon: "text-purple-500",
    },
    cyan: {
      container: isDarkMode
        ? "bg-slate-950/80 border-cyan-400/80 text-cyan-300 shadow-[0_0_25px_rgba(6,182,212,0.25)] hover:border-cyan-300 hover:bg-slate-900/90"
        : "bg-white/95 border-cyan-500 text-cyan-950 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:border-cyan-600 hover:bg-cyan-50 ring-2 ring-cyan-400/50",
      icon: isDarkMode
        ? "bg-cyan-500/30 border-cyan-400/70 text-cyan-300 shadow-inner"
        : "bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/40",
      aura: "from-cyan-500/40 via-sky-400/30 to-cyan-300/20",
      text: isDarkMode ? "text-cyan-200" : "text-cyan-950 font-black",
      subText: isDarkMode ? "text-cyan-400/90" : "text-cyan-800",
      tooltipText: "text-cyan-400",
      tooltipIcon: "text-cyan-500",
    },
    emerald: {
      container: isDarkMode
        ? "bg-slate-950/80 border-emerald-400/80 text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.25)] hover:border-emerald-300 hover:bg-slate-900/90"
        : "bg-white/95 border-emerald-500 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:border-emerald-600 hover:bg-emerald-50 ring-2 ring-emerald-400/50",
      icon: isDarkMode
        ? "bg-emerald-500/30 border-emerald-400/70 text-emerald-300 shadow-inner"
        : "bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/40",
      aura: "from-emerald-500/40 via-green-400/30 to-emerald-300/20",
      text: isDarkMode ? "text-emerald-200" : "text-emerald-950 font-black",
      subText: isDarkMode ? "text-emerald-400/90" : "text-emerald-800",
      tooltipText: "text-emerald-400",
      tooltipIcon: "text-emerald-500",
    },
    blue: {
      container: isDarkMode
        ? "bg-slate-950/80 border-blue-400/80 text-blue-300 shadow-[0_0_25px_rgba(59,130,246,0.25)] hover:border-blue-300 hover:bg-slate-900/90"
        : "bg-white/95 border-blue-500 text-blue-950 shadow-[0_0_20px_rgba(59,130,246,0.3)] hover:border-blue-600 hover:bg-blue-50 ring-2 ring-blue-400/50",
      icon: isDarkMode
        ? "bg-blue-500/30 border-blue-400/70 text-blue-300 shadow-inner"
        : "bg-blue-500 text-white border-blue-400 shadow-md shadow-blue-500/40",
      aura: "from-blue-500/40 via-sky-400/30 to-blue-300/20",
      text: isDarkMode ? "text-blue-200" : "text-blue-950 font-black",
      subText: isDarkMode ? "text-blue-400/90" : "text-blue-800",
      tooltipText: "text-blue-400",
      tooltipIcon: "text-blue-500",
    },
    yellow: {
      container: isDarkMode
        ? "bg-slate-950/80 border-yellow-400/80 text-yellow-300 shadow-[0_0_25px_rgba(234,179,8,0.25)] hover:border-yellow-300 hover:bg-slate-900/90"
        : "bg-white/95 border-yellow-500 text-yellow-950 shadow-[0_0_20px_rgba(234,179,8,0.3)] hover:border-yellow-600 hover:bg-yellow-50 ring-2 ring-yellow-400/50",
      icon: isDarkMode
        ? "bg-yellow-500/30 border-yellow-400/70 text-yellow-300 shadow-inner"
        : "bg-yellow-500 text-slate-950 border-yellow-400 shadow-md shadow-yellow-500/40",
      aura: "from-yellow-500/40 via-amber-400/30 to-yellow-300/20",
      text: isDarkMode ? "text-yellow-200" : "text-yellow-950 font-black",
      subText: isDarkMode ? "text-yellow-400/90" : "text-yellow-800",
      tooltipText: "text-yellow-400",
      tooltipIcon: "text-yellow-500",
    },
    lime: {
      container: isDarkMode
        ? "bg-slate-950/80 border-lime-400/80 text-lime-300 shadow-[0_0_25px_rgba(132,204,22,0.25)] hover:border-lime-300 hover:bg-slate-900/90"
        : "bg-white/95 border-lime-500 text-lime-950 shadow-[0_0_20px_rgba(132,204,22,0.3)] hover:border-lime-600 hover:bg-lime-50 ring-2 ring-lime-400/50",
      icon: isDarkMode
        ? "bg-lime-500/30 border-lime-400/70 text-lime-300 shadow-inner"
        : "bg-lime-500 text-slate-950 border-lime-400 shadow-md shadow-lime-500/40",
      aura: "from-lime-500/40 via-emerald-400/30 to-lime-300/20",
      text: isDarkMode ? "text-lime-200" : "text-lime-950 font-black",
      subText: isDarkMode ? "text-lime-400/90" : "text-lime-800",
      tooltipText: "text-lime-400",
      tooltipIcon: "text-lime-500",
    },
    indigo: {
      container: isDarkMode
        ? "bg-slate-950/80 border-indigo-400/80 text-indigo-300 shadow-[0_0_25px_rgba(99,102,241,0.25)] hover:border-indigo-300 hover:bg-slate-900/90"
        : "bg-white/95 border-indigo-500 text-indigo-950 shadow-[0_0_20px_rgba(99,102,241,0.3)] hover:border-indigo-600 hover:bg-indigo-50 ring-2 ring-indigo-400/50",
      icon: isDarkMode
        ? "bg-indigo-500/30 border-indigo-400/70 text-indigo-300 shadow-inner"
        : "bg-indigo-500 text-white border-indigo-400 shadow-md shadow-indigo-500/40",
      aura: "from-indigo-500/40 via-purple-400/30 to-indigo-300/20",
      text: isDarkMode ? "text-indigo-200" : "text-indigo-950 font-black",
      subText: isDarkMode ? "text-indigo-400/90" : "text-indigo-800",
      tooltipText: "text-indigo-400",
      tooltipIcon: "text-indigo-500",
    },
  };

  return map[color] || map.amber;
};

export const SidebarNavigation: React.FC<SidebarNavigationProps> = React.memo(({
  activeTab,
  setActiveTab,
  unreadCounts,
  notificationsCount = 0,
}) => {
  // State for Dot Mode vs Expanded Panel (default to true so user immediately sees their sidebar)
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("kf_sidebar_expanded");
      return saved ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // State for Pinned Panel (stays open when clicking tabs)
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("kf_sidebar_pinned");
      return saved ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // State for Shortcuts (Icons-Only) Mode vs Full Text Mode
  const [isShortcutsMode, setIsShortcutsMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("kf_sidebar_shortcuts_mode");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const isDarkMode = useUIStore((state) => state.isDarkMode);

  // Floating Draggable Position (default position: right side, top 120px)
  const [position, setPosition] = useState<Position>(() => {
    try {
      const saved = localStorage.getItem("kf_sidebar_pos_v4");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          const maxX = typeof window !== "undefined" ? Math.max(16, window.innerWidth - 80) : 1000;
          const maxY = typeof window !== "undefined" ? Math.max(80, window.innerHeight - 80) : 1000;
          return {
            x: Math.min(Math.max(16, parsed.x), maxX),
            y: Math.min(Math.max(80, parsed.y), maxY),
          };
        }
      }
    } catch (e) {
      console.error(e);
    }
    if (typeof window !== "undefined") {
      return { x: Math.max(16, window.innerWidth - 340), y: 120 };
    }
    return { x: 20, y: 120 };
  });

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialPosRef = useRef<Position>({ x: 0, y: 0 });
  const hasDraggedRef = useRef<boolean>(false);

  // Listen to toggle event from Header button
  useEffect(() => {
    const handleToggleNav = () => {
      setIsExpanded((prev) => {
        const next = !prev;
        if (next) {
          setPosition((pos) => {
            const maxX = typeof window !== "undefined" ? Math.max(16, window.innerWidth - 340) : 20;
            const maxY = typeof window !== "undefined" ? Math.max(80, window.innerHeight - 300) : 120;
            return {
              x: Math.min(Math.max(16, pos.x), maxX),
              y: Math.min(Math.max(80, pos.y), maxY)
            };
          });
        }
        return next;
      });
    };
    window.addEventListener("toggle-sidebar-nav", handleToggleNav);
    return () => window.removeEventListener("toggle-sidebar-nav", handleToggleNav);
  }, []);

  // Save state preferences
  useEffect(() => {
    try {
      localStorage.setItem("kf_sidebar_expanded", JSON.stringify(isExpanded));
    } catch (e) {
      console.error(e);
    }
  }, [isExpanded]);

  useEffect(() => {
    try {
      localStorage.setItem("kf_sidebar_pinned", JSON.stringify(isPinned));
    } catch (e) {
      console.error(e);
    }
  }, [isPinned]);

  useEffect(() => {
    try {
      localStorage.setItem("kf_sidebar_shortcuts_mode", JSON.stringify(isShortcutsMode));
    } catch (e) {
      console.error(e);
    }
  }, [isShortcutsMode]);

  useEffect(() => {
    try {
      localStorage.setItem("kf_sidebar_pos_v4", JSON.stringify(position));
    } catch (e) {
      console.error(e);
    }
  }, [position]);

  const getBadgeCount = (tabId: string): number => {
    if (tabId === "notifications") return notificationsCount || unreadCounts?.notifications || 0;
    if (!unreadCounts) return 0;
    if (tabId === "egg") return unreadCounts.egg || 0;
    if (tabId === "joint") return (unreadCounts.joint1 || 0) + (unreadCounts.joint2 || 0);
    if (tabId === "feed") return unreadCounts.feed || 0;
    if (tabId === "worker_portals") return unreadCounts.portals || 0;
    return 0;
  };

  const totalUnreadBadges = (notificationsCount || 0) + 
    (unreadCounts?.egg || 0) + 
    (unreadCounts?.joint1 || 0) + 
    (unreadCounts?.joint2 || 0) + 
    (unreadCounts?.feed || 0) + 
    (unreadCounts?.portals || 0);

  const tabs = [
    { 
      id: "dashboard", 
      label: "الرئيسية والتحاليل الميدانية", 
      sub: "المؤشرات والرسوم البيانية",
      shortLabel: "الرئيسية",
      icon: TrendingUp,
      accentColor: "amber",
      themeDark: {
        activeBg: "bg-amber-500/30 border-amber-400/80 text-amber-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/40",
        iconBgInactive: "bg-amber-500/15 text-amber-400 border border-amber-500/30"
      },
      themeLight: {
        activeBg: "bg-amber-100/90 border-amber-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-amber-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30",
        iconBgInactive: "bg-amber-100/80 text-amber-900 border border-amber-300/80"
      }
    },
    { 
      id: "notifications", 
      label: "مركز الإشعارات والتنبيهات", 
      sub: "الأحداث والتنبيهات المباشرة",
      shortLabel: "التنبيهات",
      icon: Bell,
      accentColor: "orange",
      themeDark: {
        activeBg: "bg-orange-500/30 border-orange-400/80 text-orange-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-orange-500 text-slate-950 shadow-md shadow-orange-500/40",
        iconBgInactive: "bg-orange-500/15 text-orange-400 border border-orange-500/30"
      },
      themeLight: {
        activeBg: "bg-orange-100/90 border-orange-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-orange-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-orange-500 text-slate-950 shadow-md shadow-orange-500/30",
        iconBgInactive: "bg-orange-100/80 text-orange-900 border border-orange-300/80"
      }
    },
    { 
      id: "biosecurity_alarms", 
      label: "عتبات الإنذار والأمان الحيوي", 
      sub: "الصفارات والأصوات الميدانية",
      shortLabel: "الأمان",
      icon: Volume2,
      accentColor: "emerald",
      themeDark: {
        activeBg: "bg-emerald-500/30 border-emerald-400/80 text-emerald-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/40",
        iconBgInactive: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
      },
      themeLight: {
        activeBg: "bg-emerald-100/90 border-emerald-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-emerald-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30",
        iconBgInactive: "bg-emerald-100/80 text-emerald-900 border border-emerald-300/80"
      }
    },
    { 
      id: "gallery", 
      label: "معرض الصور والتوثيق الميداني", 
      sub: "الصور والمرفقات اليومية",
      shortLabel: "الصور",
      icon: Camera,
      accentColor: "purple",
      themeDark: {
        activeBg: "bg-purple-500/30 border-purple-400/80 text-purple-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-purple-500 text-white shadow-md shadow-purple-500/40",
        iconBgInactive: "bg-purple-500/15 text-purple-400 border border-purple-500/30"
      },
      themeLight: {
        activeBg: "bg-purple-100/90 border-purple-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-purple-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-purple-500 text-white shadow-md shadow-purple-500/30",
        iconBgInactive: "bg-purple-100/80 text-purple-900 border border-purple-300/80"
      }
    },
    { 
      id: "worker_portals", 
      label: "بوابات ومدخلات العمال", 
      sub: "سجلات الإدخال اليومي",
      shortLabel: "العمال",
      icon: UserCheck,
      accentColor: "cyan",
      themeDark: {
        activeBg: "bg-cyan-500/30 border-cyan-400/80 text-cyan-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/40",
        iconBgInactive: "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
      },
      themeLight: {
        activeBg: "bg-cyan-100/90 border-cyan-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-cyan-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30",
        iconBgInactive: "bg-cyan-100/80 text-cyan-900 border border-cyan-300/80"
      }
    },
    { 
      id: "egg", 
      label: "سجل فرز وتصنيف البيض", 
      sub: "الإنتاج اليومي للقاعات",
      shortLabel: "البيض",
      icon: Egg,
      accentColor: "emerald",
      themeDark: {
        activeBg: "bg-emerald-500/30 border-emerald-400/80 text-emerald-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/40",
        iconBgInactive: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
      },
      themeLight: {
        activeBg: "bg-emerald-100/90 border-emerald-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-emerald-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30",
        iconBgInactive: "bg-emerald-100/80 text-emerald-900 border border-emerald-300/80"
      }
    },
    { 
      id: "joint", 
      label: "التقرير اليومي المشترك للمزارع", 
      sub: "إحصاء النفوق وتكييف الحرارة",
      shortLabel: "التقرير",
      icon: Bird,
      accentColor: "blue",
      themeDark: {
        activeBg: "bg-blue-500/30 border-blue-400/80 text-blue-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-blue-500 text-white shadow-md shadow-blue-500/40",
        iconBgInactive: "bg-blue-500/15 text-blue-400 border border-blue-500/30"
      },
      themeLight: {
        activeBg: "bg-blue-100/90 border-blue-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-blue-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-blue-500 text-white shadow-md shadow-blue-500/30",
        iconBgInactive: "bg-blue-100/80 text-blue-900 border border-blue-300/80"
      }
    },
    { 
      id: "feed", 
      label: "سجل ومخزون الأعلاف والصوامع", 
      sub: "الخام وتراكيب العليقة",
      shortLabel: "الأعلاف",
      icon: Wheat,
      accentColor: "yellow",
      themeDark: {
        activeBg: "bg-yellow-500/30 border-yellow-400/80 text-yellow-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-yellow-500 text-slate-950 shadow-md shadow-yellow-500/40",
        iconBgInactive: "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30"
      },
      themeLight: {
        activeBg: "bg-yellow-100/90 border-yellow-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-yellow-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-yellow-500 text-slate-950 shadow-md shadow-yellow-500/30",
        iconBgInactive: "bg-yellow-100/80 text-yellow-900 border border-amber-300/80"
      }
    },
    {
      id: "treatments",
      label: "مخزن العلاجات",
      sub: "مخزون وجرعات القاعتين",
      shortLabel: "العلاجات",
      icon: PackageOpen,
      accentColor: "purple",
      themeDark: { activeBg: "bg-purple-500/30 border-purple-400/90 text-purple-200 shadow-md", inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white", iconBgActive: "bg-purple-500 text-white shadow-md", iconBgInactive: "bg-purple-500/15 text-purple-400 border border-purple-500/30" },
      themeLight: { activeBg: "bg-purple-100/90 border-purple-400/90 shadow-sm text-slate-950 font-black", inactiveBg: "bg-white/50 hover:bg-purple-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950", iconBgActive: "bg-purple-500 text-white shadow-md", iconBgInactive: "bg-purple-100/80 text-purple-900 border border-purple-300/80" }
    },
    { 
      id: "reports_export", 
      label: "تصدير التقارير وسجلات الطباعة", 
      sub: "ملفات Excel و PDF الرسمية",
      shortLabel: "التصدير",
      icon: FileSpreadsheet,
      accentColor: "lime",
      themeDark: {
        activeBg: "bg-lime-500/30 border-lime-400/80 text-lime-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-lime-500 text-slate-950 shadow-md shadow-lime-500/40",
        iconBgInactive: "bg-lime-500/15 text-lime-400 border border-lime-500/30"
      },
      themeLight: {
        activeBg: "bg-lime-100/90 border-lime-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-lime-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-lime-500 text-slate-950 shadow-md shadow-lime-500/30",
        iconBgInactive: "bg-lime-100/80 text-lime-900 border border-lime-300/80"
      }
    },
    { 
      id: "settings", 
      label: "الإعدادات العامة والأمان والمزامنة", 
      sub: "رمز الحماية والربط السحابي",
      shortLabel: "الإعدادات",
      icon: Settings,
      accentColor: "indigo",
      themeDark: {
        activeBg: "bg-indigo-500/30 border-indigo-400/80 text-indigo-200 shadow-md",
        inactiveBg: "bg-slate-900/40 hover:bg-slate-800/60 border-slate-700/40 text-slate-300 hover:text-white",
        iconBgActive: "bg-indigo-500 text-white shadow-md shadow-indigo-500/40",
        iconBgInactive: "bg-indigo-500/15 text-indigo-400 border border-indigo-500/30"
      },
      themeLight: {
        activeBg: "bg-indigo-100/90 border-indigo-400/90 shadow-sm text-slate-950 font-black",
        inactiveBg: "bg-white/50 hover:bg-indigo-50/80 border-slate-200/60 text-slate-800 hover:text-slate-950",
        iconBgActive: "bg-indigo-500 text-white shadow-md shadow-indigo-500/30",
        iconBgInactive: "bg-indigo-100/80 text-indigo-900 border border-indigo-300/80"
      }
    },
  ];

  const currentActiveTabObj = tabs.find(t => t.id === activeTab) || tabs[0];
  const ActiveIcon = currentActiveTabObj.icon;
  const activeDotStyles = getDotStyles(currentActiveTabObj.accentColor || "amber", isDarkMode);

  // Pointer Event Dragging Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    // Only ignore button clicks when the panel is expanded (so action buttons inside header work)
    if (isExpanded && (e.target as HTMLElement).closest("button")) {
      return;
    }

    setIsDragging(true);
    hasDraggedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    initialPosRef.current = { ...position };

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      hasDraggedRef.current = true;
    }

    const newX = Math.max(10, Math.min(window.innerWidth - 70, initialPosRef.current.x + dx));
    const newY = Math.max(10, Math.min(window.innerHeight - 70, initialPosRef.current.y + dy));

    setPosition({ x: newX, y: newY });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (err) {
        // ignore
      }
    }
  };

  // When user taps any tab, select it (and keep expanded if pinned)
  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    if (!isPinned) {
      setIsExpanded(false);
    }
  };

  return (
    <nav aria-label="المؤشر العام وقائمة الخانات" className="select-none">
      <div
        className={`fixed z-[999] touch-none ${
          isDragging ? "transition-none" : "transition-all duration-150 ease-out"
        }`}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          cursor: isDragging ? "grabbing" : "grab"
        }}
      >
        {/* ========================================================================= */}
        {/* MODE A: FLOATING DOT BUTTON (TRANSPARENT & LIQUID SMOOTH)                 */}
        {/* ========================================================================= */}
        {!isExpanded && (
          <button
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={() => {
              if (!hasDraggedRef.current) {
                setIsExpanded(true);
              }
            }}
            aria-label={`توسيع لوحة الخانات: ${currentActiveTabObj.label}`}
            aria-expanded={false}
            className={`group relative flex items-center justify-center p-3 sm:p-3.5 rounded-3xl border backdrop-blur-2xl transition-transform duration-150 transform active:scale-95 hover:scale-105 cursor-pointer select-none ${activeDotStyles.container}`}
            title={`الخانة المفتوحة: ${currentActiveTabObj.label} | انقر للتوسيع | اسحب للتحريك`}
          >
            {/* Subtle Aura Glow Matching Tab Color */}
            <span className={`absolute -inset-1 rounded-3xl bg-gradient-to-r ${activeDotStyles.aura} animate-pulse pointer-events-none opacity-80 blur-sm`} />

            {/* Active Icon & Short Label */}
            <div className="relative z-10 flex items-center justify-center gap-2">
              <div className={`p-2 rounded-2xl border transition-transform duration-150 group-hover:rotate-12 ${activeDotStyles.icon}`}>
                <ActiveIcon className="h-6 w-6" aria-hidden="true" />
              </div>
              
              <div className="hidden md:flex flex-col text-right leading-none pr-1">
                <span className={`text-[11px] font-black ${activeDotStyles.text}`}>
                  {currentActiveTabObj.shortLabel}
                </span>
                <span className={`text-[8px] font-bold font-mono mt-0.5 ${activeDotStyles.subText}`}>
                  فتح الخانات ⚡
                </span>
              </div>
            </div>


            {/* Tooltip on Hover */}
            <div className={`absolute right-full mr-3 px-3.5 py-2 rounded-2xl border shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 flex items-center gap-2.5 backdrop-blur-2xl ${
              isDarkMode ? "bg-slate-900/90 text-white border-slate-700/80 shadow-black/80" : "bg-white/95 text-slate-900 border-slate-200 shadow-slate-900/20 font-bold"
            }`}>
              <LayoutGrid className={`h-4 w-4 ${activeDotStyles.tooltipIcon}`} aria-hidden="true" />
              <div className="flex flex-col text-right">
                <span className="text-xs font-black">{currentActiveTabObj.label}</span>
                <span className={`text-[9px] font-mono ${activeDotStyles.tooltipText}`}>انقر لفتح لوحة الخانات ✋</span>
              </div>
            </div>
          </button>
        )}

        {/* ========================================================================= */}
        {/* MODE B: EXPANDED PANEL (ULTRA TRANSPARENT, ICON-ONLY TOGGLES, NO EXTRA LABELS) */}
        {/* ========================================================================= */}
        {isExpanded && (
          <div
            aria-label="لوحة الخانات الموسعة"
            className={`backdrop-blur-3xl border rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex flex-col justify-between gap-2.5 transition-all duration-150 ease-out overflow-hidden ${
            isShortcutsMode
              ? "w-[72px] sm:w-[80px] p-2" 
              : "w-[280px] sm:w-[320px] p-3 sm:p-4"
          } ${
            isDarkMode 
              ? "bg-slate-950/90 border-slate-700/60 text-white shadow-black/80" 
              : "bg-white/95 border-amber-200/90 text-slate-900 shadow-amber-900/15"
          }`}>
            
            {/* Header Toolbar: Clean Drag Handle + Clean Icon-Only Toggle + Minimize Button */}
            <div 
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`flex items-center justify-between pb-2 border-b select-none cursor-grab active:cursor-grabbing w-full overflow-hidden ${
                isDarkMode ? "border-slate-800/60" : "border-amber-200/50"
              }`}
              title="انقر واسحب اللوحة لتحريكها بحرية"
            >
              {/* Drag Handle & Title */}
              <div className="flex items-center gap-1.5 min-w-0">
                <div className={`p-1 rounded-lg border flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0 ${
                  isDarkMode ? "bg-amber-500/20 border-amber-400/30 text-amber-300" : "bg-amber-100/70 border-amber-300 text-amber-900"
                }`}>
                  <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                
                {!isShortcutsMode && (
                  <div className="flex flex-col text-right truncate">
                    <h2 className={`text-xs sm:text-sm font-black font-arabic-title truncate ${isDarkMode ? "text-white" : "text-slate-950"}`}>
                      خانات التنقل
                    </h2>
                  </div>
                )}
              </div>

              {/* Header Action Buttons: Detail Toggle + Minimize Button */}
              <div className="flex items-center gap-1 shrink-0">
                {/* 1. Shortcuts Mode / Details Toggle Icon Button */}
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsShortcutsMode(!isShortcutsMode);
                  }}
                  aria-label={isShortcutsMode ? "عرض الأسماء والتفاصيل" : "إخفاء الأسماء وإظهار الأيقونات فقط"}
                  className={`p-1.5 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-center shadow-xs active:scale-95 ${
                    isShortcutsMode
                      ? "bg-amber-500 text-slate-950 font-black border-amber-400 shadow-amber-500/20"
                      : isDarkMode
                        ? "bg-slate-900/60 border-slate-700/60 hover:border-amber-400 text-amber-300 hover:bg-slate-800/80"
                        : "bg-white/70 border-amber-300/80 hover:border-amber-500 text-amber-950 hover:bg-amber-50/90"
                  }`}
                  title={isShortcutsMode ? "عرض الأسماء والتفاصيل 📜" : "إخفاء الأسماء (أيقونات فقط) ⚡"}
                >
                  {isShortcutsMode ? (
                    <AlignRight className="h-3.5 w-3.5 text-slate-950" aria-hidden="true" />
                  ) : (
                    <Command className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {/* 2. Pin / Keep Expanded Button */}
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPinned(!isPinned);
                  }}
                  aria-label={isPinned ? "اللوحة مثبتة ومفتوحة دائماً" : "تثبيت اللوحة مفتوحة دائماً"}
                  className={`p-1.5 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-center shadow-xs active:scale-95 ${
                    isPinned
                      ? "bg-amber-500 text-slate-950 font-black border-amber-400 shadow-amber-500/20"
                      : isDarkMode
                        ? "bg-slate-900/60 border-slate-700/60 hover:border-amber-400 text-slate-400 hover:text-amber-300 hover:bg-slate-800/80"
                        : "bg-white/70 border-slate-200 hover:border-amber-500 text-slate-600 hover:text-amber-950 hover:bg-amber-50/90"
                  }`}
                  title={isPinned ? "اللوحة مثبتة ومفتوحة دائماً 📌 (انقر لإلغاء التثبيت)" : "انقر لتثبيت اللوحة مفتوحة دائماً 📌"}
                >
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {/* 3. Reset Position Button */}
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof window !== "undefined") {
                      setPosition({ x: Math.max(16, window.innerWidth - 340), y: 120 });
                    }
                  }}
                  aria-label="إعادة ضبط موضع القائمة للأعلى"
                  className={`p-1.5 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-center shadow-xs active:scale-95 ${
                    isDarkMode
                      ? "bg-slate-900/60 border-slate-700/60 hover:border-amber-400 text-slate-400 hover:text-amber-300 hover:bg-slate-800/80"
                      : "bg-white/70 border-slate-200 hover:border-amber-500 text-slate-600 hover:text-amber-950 hover:bg-amber-50/90"
                  }`}
                  title="إعادة موضع القائمة للأعلى 📍"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {/* 4. Minimize Button (Top Right Header Access) */}
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(false);
                  }}
                  aria-label="تصغير القائمة إلى زر عائم"
                  className={`p-1.5 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-center shadow-xs active:scale-95 ${
                    isDarkMode
                      ? "bg-slate-900/60 border-slate-700/60 hover:border-amber-400 text-amber-400 hover:bg-slate-800/80"
                      : "bg-amber-50/90 border-amber-300 hover:border-amber-500 text-amber-900 hover:bg-amber-100"
                  }`}
                  title="تصغير القائمة إلى زر عائم ↙️"
                >
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* TAB LIST (SHORTCUTS MODE vs FULL TEXT MODE) */}
            <div className={`flex flex-col gap-1 overflow-y-auto overflow-x-hidden max-h-[78vh] sm:max-h-[calc(100vh-140px)] ${
              isShortcutsMode ? "items-center px-0 w-full gap-1" : "pr-1 pl-0.5 w-full gap-1.5"
            }`}>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                const badge = getBadgeCount(tab.id);

                // --- SHORTCUTS MODE (ICONS ONLY) ---
                if (isShortcutsMode) {
                  return (
                    <div key={`floating_panel_short_${tab.id}`} className="relative group w-full flex justify-center">
                      <button
                        onClick={() => handleTabClick(tab.id)}
                        aria-label={tab.label}
                        aria-current={isActive ? "page" : undefined}
                        className={`p-2.5 rounded-2xl flex items-center justify-center transition-all duration-150 relative cursor-pointer active:scale-95 shadow-xs border ${
                          isActive
                            ? isDarkMode ? tab.themeDark.activeBg : tab.themeLight.activeBg
                            : isDarkMode ? tab.themeDark.inactiveBg : tab.themeLight.inactiveBg
                        }`}
                        title={`${tab.label} (${tab.sub})`}
                      >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      </button>

                      {/* Tooltip on Hover for Shortcuts */}
                      <div className={`absolute right-full mr-2 px-2.5 py-1 rounded-xl text-[10px] font-bold shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 border backdrop-blur-md ${
                        isDarkMode ? "bg-slate-900 text-white border-slate-700" : "bg-white text-slate-900 border-slate-200"
                      }`}>
                        {tab.label}
                      </div>
                    </div>
                  );
                }

                // --- FULL TEXT MODE ---
                return (
                  <button
                    key={`floating_panel_full_${tab.id}`}
                    onClick={() => handleTabClick(tab.id)}
                    aria-label={tab.label}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center justify-between p-2 rounded-2xl transition-all duration-150 text-right cursor-pointer active:scale-[0.98] border shadow-xs ${
                      isActive
                        ? isDarkMode ? tab.themeDark.activeBg : tab.themeLight.activeBg
                        : isDarkMode ? tab.themeDark.inactiveBg : tab.themeLight.inactiveBg
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2 rounded-xl transition-all shadow-xs shrink-0 ${
                        isActive
                          ? isDarkMode ? tab.themeDark.iconBgActive : tab.themeLight.iconBgActive
                          : isDarkMode ? tab.themeDark.iconBgInactive : tab.themeLight.iconBgInactive
                      }`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      
                      <div className="flex flex-col truncate">
                        <span className="text-xs font-black truncate">{tab.label}</span>
                        <span className="text-[10px] opacity-75 truncate">{tab.sub}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Footer Control: Minimize Button */}
            <div className={`pt-2 border-t flex flex-col gap-1.5 text-[10px] font-bold ${
              isDarkMode ? "border-slate-800/60 text-slate-400" : "border-amber-200/50 text-slate-600"
            }`}>
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded(false);
                }}
                aria-label="تصغير القائمة إلى زر عائم"
                className={`w-full py-1.5 px-2 rounded-xl transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer font-black border shadow-xs active:scale-95 ${
                  isDarkMode
                    ? "bg-slate-900/60 hover:bg-slate-800/80 text-amber-300 border-slate-700/60 hover:border-amber-400"
                    : "bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300 hover:border-amber-500"
                }`}
                title="تصغير اللوحة إلى زر عائم"
              >
                <Minimize2 className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                {!isShortcutsMode && <span>تصغير اللوحة</span>}
              </button>
            </div>

          </div>
        )}

      </div>
    </nav>
  );
});
