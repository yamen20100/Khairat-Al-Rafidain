import React from "react";
import { User } from "firebase/auth";
import { 
  CheckCircle, 
  RefreshCw, 
  TrendingUp, 
  Eye, 
  LayoutGrid,
  Bird, 
  Egg, 
  Wheat, 
  FileSpreadsheet,
  Settings,
  Monitor,
  Download,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Sparkles,
  ShieldCheck,
  ChevronLeft,
  Calendar,
  Bot,
  Sliders,
  Smartphone,
  DoorOpen,
  Bell,
  Lock
} from "lucide-react";
import { useUIStore } from "../store/useUIStore";
import { fetchNetworkDateString } from "../lib/db";
import { AudioQuickControlModal } from "./AudioQuickControlModal";
import { GoogleAuthQuickDrawer, GoogleGIcon } from "./GoogleAuthQuickDrawer";
import { AppLogo } from "./AppLogo";
import { BrightnessQuickControlModal } from "./BrightnessQuickControlModal";
import { ManagementAppQuickControlModal } from "./ManagementAppQuickControlModal";
import { WorkerPortalsQuickControlModal } from "./WorkerPortalsQuickControlModal";

interface HeaderProps {
  user: User | null;
  needsAuth: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onGoogleSuccess?: (user: User, token: string) => void;
  isLoggingIn: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isSyncing: boolean;
  onSync: () => void;
  sheetUrl: string | null;
  onOpenDesktopDownload?: () => void;
  layoutDensity: "cozy" | "compact";
  onToggleDensity: () => void;
  unreadCounts?: {
    egg: number;
    joint1: number;
    joint2: number;
    feed: number;
    portals: number;
    notifications?: number;
  };
  notificationsCount?: number;
  onPlayTestLoudSound?: () => void;
  currentDate?: string;
  setCurrentDate?: (date: string) => void;
  formatArabicDateDisplay?: (date: string) => string;
  saveActiveDateToDb?: (date: string) => Promise<void>;
  getLocalDateString?: () => string;
  addDaysToLocalDateString?: (date: string, days: number) => string;
  getArabicMonthName?: (monthKey: string) => string;
  currentMonthKey?: string;
  appRole?: string;
  onExitToGateway?: () => void;
}

export const Header: React.FC<HeaderProps> = React.memo(({
  user,
  needsAuth,
  onLogin,
  onLogout,
  onGoogleSuccess,
  isLoggingIn,
  activeTab,
  setActiveTab,
  isSyncing,
  onSync,
  sheetUrl,
  onOpenDesktopDownload,
  layoutDensity,
  onToggleDensity,
  unreadCounts,
  onPlayTestLoudSound,
  currentDate,
  setCurrentDate,
  formatArabicDateDisplay,
  saveActiveDateToDb,
  getLocalDateString,
  addDaysToLocalDateString,
  getArabicMonthName,
  currentMonthKey,
  appRole,
  notificationsCount,
  onExitToGateway,
}) => {
  const { isDarkMode, toggleDarkMode, addNotification, syncAudioEnabled } = useUIStore();
  const [isRefreshingDate, setIsRefreshingDate] = React.useState(false);
  const [isAudioModalOpen, setIsAudioModalOpen] = React.useState(false);
  const [isGoogleDrawerOpen, setIsGoogleDrawerOpen] = React.useState(false);
  const [isBrightnessModalOpen, setIsBrightnessModalOpen] = React.useState(false);
  const [isMgmtAppModalOpen, setIsMgmtAppModalOpen] = React.useState(false);
  const [isWorkerPortalsModalOpen, setIsWorkerPortalsModalOpen] = React.useState(false);
  const soundBtnRef = React.useRef<HTMLButtonElement>(null);
  const googleBtnRef = React.useRef<HTMLButtonElement>(null);
  const brightnessBtnRef = React.useRef<HTMLButtonElement>(null);
  const mgmtAppBtnRef = React.useRef<HTMLButtonElement>(null);
  const workerPortalsBtnRef = React.useRef<HTMLButtonElement>(null);
  
  // Smart Auto-Hiding Header on Scroll (crisp, fast, ultra-responsive)
  const [isVisible, setIsVisible] = React.useState(true);
  const lastScrollY = React.useRef(0);

  React.useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY || document.documentElement.scrollTop;
          
          // Always show when near top of page (first 50px)
          if (currentScrollY <= 50) {
            setIsVisible(true);
          } else {
            const diff = currentScrollY - lastScrollY.current;
            // Scrolling down -> hide header quickly
            if (diff > 5) {
              setIsVisible(false);
            } 
            // Scrolling up even slightly -> reveal header instantly
            else if (diff < -3) {
              setIsVisible(true);
            }
          }
          lastScrollY.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const getBadgeCount = (tabId: string): number => {
    if (!unreadCounts) return 0;
    if (tabId === "egg") return unreadCounts.egg || 0;
    if (tabId === "joint") return (unreadCounts.joint1 || 0) + (unreadCounts.joint2 || 0);
    if (tabId === "feed") return unreadCounts.feed || 0;
    if (tabId === "worker_portals") return unreadCounts.portals || 0;
    return 0;
  };

  // Dynamic Theme Palette matching each main navigation tab (الخانات الرئيسية)
  const tabThemes: Record<string, {
    headerBorderBottomDark: string;
    headerBorderBottomLight: string;
    bannerGradientDark: string;
    bannerGradientLight: string;
    bannerBorderDark: string;
    bannerBorderLight: string;
    glowColorDark: string;
    glowColorLight: string;
    badgeGradientDark: string;
    badgeBorderDark: string;
    titleGradientDark: string;
    titleGradientLight: string;
    subtitleColorDark: string;
    subtitleColorLight: string;
    toggleBtnBorderDark: string;
    toggleBtnTextDark: string;
    toggleLightBg: string;
    toggleLightBorder: string;
    toggleLightText: string;
    iconBgLight: string;
    iconBgDark: string;
    googleBtnBgDark: string;
    googleBtnBgLight: string;
    googleBtnBorderDark: string;
    googleBtnBorderLight: string;
    googleBtnTextDark: string;
    googleBtnTextLight: string;
    soundBtnBgDark: string;
    soundBtnBgLight: string;
    soundBtnBorderDark: string;
    soundBtnBorderLight: string;
    soundBtnTextDark: string;
    soundBtnTextLight: string;
  }> = {
    dashboard: {
      headerBorderBottomDark: "border-amber-500/30",
      headerBorderBottomLight: "border-amber-300/70",
      bannerGradientDark: "from-amber-950/50 via-slate-900/60 to-amber-950/50",
      bannerGradientLight: "from-amber-100/90 via-amber-50/90 to-orange-100/80",
      bannerBorderDark: "border-amber-500/30",
      bannerBorderLight: "border-amber-300/80 shadow-amber-900/10",
      glowColorDark: "bg-amber-500/15",
      glowColorLight: "bg-amber-400/25",
      badgeGradientDark: "from-amber-400 via-amber-500 to-orange-600",
      badgeBorderDark: "border-amber-300/60",
      titleGradientDark: "from-amber-100 via-amber-200 to-yellow-100",
      titleGradientLight: "from-amber-950 via-amber-900 to-orange-950",
      subtitleColorDark: "text-amber-300/90",
      subtitleColorLight: "text-amber-900 font-black",
      toggleBtnBorderDark: "border-amber-500/30 hover:border-amber-400/60",
      toggleBtnTextDark: "text-amber-300",
      toggleLightBg: "bg-amber-500/15 hover:bg-amber-500/25",
      toggleLightBorder: "border-amber-400/50",
      toggleLightText: "text-amber-100",
      iconBgLight: "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-amber-400/50",
      iconBgDark: "bg-amber-950/50 text-amber-300 border border-amber-500/30",
      googleBtnBgDark: "bg-amber-950/50 hover:bg-amber-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-amber-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-amber-500/30 hover:border-amber-400/60",
      googleBtnBorderLight: "border-amber-300 hover:border-amber-400",
      googleBtnTextDark: "text-amber-300",
      googleBtnTextLight: "text-amber-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-amber-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-amber-500/30 hover:border-amber-400/60",
      soundBtnBorderLight: "border-amber-300 hover:border-amber-400",
      soundBtnTextDark: "text-amber-300",
      soundBtnTextLight: "text-amber-950 font-black",
    },
    notifications: {
      headerBorderBottomDark: "border-amber-500/30",
      headerBorderBottomLight: "border-amber-300/70",
      bannerGradientDark: "from-amber-950/50 via-slate-900/60 to-orange-950/50",
      bannerGradientLight: "from-amber-100/90 via-amber-50/90 to-orange-100/80",
      bannerBorderDark: "border-amber-500/30",
      bannerBorderLight: "border-amber-300/80 shadow-amber-900/10",
      glowColorDark: "bg-amber-500/15",
      glowColorLight: "bg-amber-400/25",
      badgeGradientDark: "from-amber-400 via-amber-500 to-orange-600",
      badgeBorderDark: "border-amber-300/60",
      titleGradientDark: "from-amber-100 via-amber-200 to-yellow-100",
      titleGradientLight: "from-amber-950 via-amber-900 to-orange-950",
      subtitleColorDark: "text-amber-300/90",
      subtitleColorLight: "text-amber-900 font-black",
      toggleBtnBorderDark: "border-amber-500/30 hover:border-amber-400/60",
      toggleBtnTextDark: "text-amber-300",
      toggleLightBg: "bg-amber-500/15 hover:bg-amber-500/25",
      toggleLightBorder: "border-amber-400/50",
      toggleLightText: "text-amber-100",
      iconBgLight: "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-amber-400/50",
      iconBgDark: "bg-amber-950/50 text-amber-300 border border-amber-500/30",
      googleBtnBgDark: "bg-amber-950/50 hover:bg-amber-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-amber-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-amber-500/30 hover:border-amber-400/60",
      googleBtnBorderLight: "border-amber-300 hover:border-amber-400",
      googleBtnTextDark: "text-amber-300",
      googleBtnTextLight: "text-amber-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-amber-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-amber-500/30 hover:border-amber-400/60",
      soundBtnBorderLight: "border-amber-300 hover:border-amber-400",
      soundBtnTextDark: "text-amber-300",
      soundBtnTextLight: "text-amber-950 font-black",
    },
    biosecurity_alarms: {
      headerBorderBottomDark: "border-rose-500/30",
      headerBorderBottomLight: "border-rose-300/70",
      bannerGradientDark: "from-rose-950/50 via-slate-900/60 to-rose-950/50",
      bannerGradientLight: "from-rose-100/90 via-rose-50/90 to-red-100/80",
      bannerBorderDark: "border-rose-500/30",
      bannerBorderLight: "border-rose-300/80 shadow-rose-900/10",
      glowColorDark: "bg-rose-500/15",
      glowColorLight: "bg-rose-400/25",
      badgeGradientDark: "from-rose-400 via-rose-500 to-red-600",
      badgeBorderDark: "border-rose-300/60",
      titleGradientDark: "from-rose-100 via-rose-200 to-amber-100",
      titleGradientLight: "from-rose-950 via-rose-900 to-red-950",
      subtitleColorDark: "text-rose-300/90",
      subtitleColorLight: "text-rose-900 font-black",
      toggleBtnBorderDark: "border-rose-500/30 hover:border-rose-400/60",
      toggleBtnTextDark: "text-rose-300",
      toggleLightBg: "bg-rose-500/15 hover:bg-rose-500/25",
      toggleLightBorder: "border-rose-400/50",
      toggleLightText: "text-rose-100",
      iconBgLight: "bg-gradient-to-br from-rose-400 to-red-500 text-slate-950 shadow-rose-400/50",
      iconBgDark: "bg-rose-950/50 text-rose-300 border border-rose-500/30",
      googleBtnBgDark: "bg-rose-950/50 hover:bg-rose-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-rose-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-rose-500/30 hover:border-rose-400/60",
      googleBtnBorderLight: "border-rose-300 hover:border-rose-400",
      googleBtnTextDark: "text-rose-300",
      googleBtnTextLight: "text-rose-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-rose-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-rose-500/30 hover:border-rose-400/60",
      soundBtnBorderLight: "border-rose-300 hover:border-rose-400",
      soundBtnTextDark: "text-rose-300",
      soundBtnTextLight: "text-rose-950 font-black",
    },
    gallery: {
      headerBorderBottomDark: "border-purple-500/30",
      headerBorderBottomLight: "border-purple-300/70",
      bannerGradientDark: "from-purple-950/50 via-slate-900/60 to-purple-950/50",
      bannerGradientLight: "from-purple-100/90 via-purple-50/90 to-fuchsia-100/80",
      bannerBorderDark: "border-purple-500/30",
      bannerBorderLight: "border-purple-300/80 shadow-purple-900/10",
      glowColorDark: "bg-purple-500/15",
      glowColorLight: "bg-purple-400/25",
      badgeGradientDark: "from-purple-400 via-purple-500 to-pink-600",
      badgeBorderDark: "border-purple-300/60",
      titleGradientDark: "from-purple-100 via-purple-200 to-pink-100",
      titleGradientLight: "from-purple-950 via-purple-900 to-fuchsia-950",
      subtitleColorDark: "text-purple-300/90",
      subtitleColorLight: "text-purple-900 font-black",
      toggleBtnBorderDark: "border-purple-500/30 hover:border-purple-400/60",
      toggleBtnTextDark: "text-purple-300",
      toggleLightBg: "bg-purple-500/15 hover:bg-purple-500/25",
      toggleLightBorder: "border-purple-400/50",
      toggleLightText: "text-purple-100",
      iconBgLight: "bg-gradient-to-br from-purple-400 to-pink-500 text-slate-950 shadow-purple-400/50",
      iconBgDark: "bg-purple-950/50 text-purple-300 border border-purple-500/30",
      googleBtnBgDark: "bg-purple-950/50 hover:bg-purple-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-purple-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-purple-500/30 hover:border-purple-400/60",
      googleBtnBorderLight: "border-purple-300 hover:border-purple-400",
      googleBtnTextDark: "text-purple-300",
      googleBtnTextLight: "text-purple-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-purple-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-purple-500/30 hover:border-purple-400/60",
      soundBtnBorderLight: "border-purple-300 hover:border-purple-400",
      soundBtnTextDark: "text-purple-300",
      soundBtnTextLight: "text-purple-950 font-black",
    },
    worker_portals: {
      headerBorderBottomDark: "border-cyan-500/30",
      headerBorderBottomLight: "border-cyan-300/70",
      bannerGradientDark: "from-cyan-950/50 via-slate-900/60 to-cyan-950/50",
      bannerGradientLight: "from-cyan-100/90 via-cyan-50/90 to-teal-100/80",
      bannerBorderDark: "border-cyan-500/30",
      bannerBorderLight: "border-cyan-300/80 shadow-cyan-900/10",
      glowColorDark: "bg-cyan-500/15",
      glowColorLight: "bg-cyan-400/25",
      badgeGradientDark: "from-cyan-400 via-cyan-500 to-blue-600",
      badgeBorderDark: "border-cyan-300/60",
      titleGradientDark: "from-cyan-100 via-cyan-200 to-teal-100",
      titleGradientLight: "from-cyan-950 via-cyan-900 to-teal-950",
      subtitleColorDark: "text-cyan-300/90",
      subtitleColorLight: "text-cyan-900 font-black",
      toggleBtnBorderDark: "border-cyan-500/30 hover:border-cyan-400/60",
      toggleBtnTextDark: "text-cyan-300",
      toggleLightBg: "bg-cyan-500/15 hover:bg-cyan-500/25",
      toggleLightBorder: "border-cyan-400/50",
      toggleLightText: "text-cyan-100",
      iconBgLight: "bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 shadow-cyan-400/50",
      iconBgDark: "bg-cyan-950/50 text-cyan-300 border border-cyan-500/30",
      googleBtnBgDark: "bg-cyan-950/50 hover:bg-cyan-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-cyan-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-cyan-500/30 hover:border-cyan-400/60",
      googleBtnBorderLight: "border-cyan-300 hover:border-cyan-400",
      googleBtnTextDark: "text-cyan-300",
      googleBtnTextLight: "text-cyan-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-cyan-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-cyan-500/30 hover:border-cyan-400/60",
      soundBtnBorderLight: "border-cyan-300 hover:border-cyan-400",
      soundBtnTextDark: "text-cyan-300",
      soundBtnTextLight: "text-cyan-950 font-black",
    },
    egg: {
      headerBorderBottomDark: "border-emerald-500/30",
      headerBorderBottomLight: "border-emerald-300/70",
      bannerGradientDark: "from-emerald-950/50 via-slate-900/60 to-emerald-950/50",
      bannerGradientLight: "from-emerald-100/90 via-emerald-50/90 to-teal-100/80",
      bannerBorderDark: "border-emerald-500/30",
      bannerBorderLight: "border-emerald-300/80 shadow-emerald-900/10",
      glowColorDark: "bg-emerald-500/15",
      glowColorLight: "bg-emerald-400/25",
      badgeGradientDark: "from-emerald-400 via-emerald-500 to-teal-600",
      badgeBorderDark: "border-emerald-300/60",
      titleGradientDark: "from-emerald-100 via-emerald-200 to-lime-100",
      titleGradientLight: "from-emerald-950 via-emerald-900 to-teal-950",
      subtitleColorDark: "text-emerald-300/90",
      subtitleColorLight: "text-emerald-900 font-black",
      toggleBtnBorderDark: "border-emerald-500/30 hover:border-emerald-400/60",
      toggleBtnTextDark: "text-emerald-300",
      toggleLightBg: "bg-emerald-500/15 hover:bg-emerald-500/25",
      toggleLightBorder: "border-emerald-400/50",
      toggleLightText: "text-emerald-100",
      iconBgLight: "bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-emerald-400/50",
      iconBgDark: "bg-emerald-950/50 text-emerald-300 border border-emerald-500/30",
      googleBtnBgDark: "bg-emerald-950/50 hover:bg-emerald-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-emerald-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-emerald-500/30 hover:border-emerald-400/60",
      googleBtnBorderLight: "border-emerald-300 hover:border-emerald-400",
      googleBtnTextDark: "text-emerald-300",
      googleBtnTextLight: "text-emerald-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-emerald-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-emerald-500/30 hover:border-emerald-400/60",
      soundBtnBorderLight: "border-emerald-300 hover:border-emerald-400",
      soundBtnTextDark: "text-emerald-300",
      soundBtnTextLight: "text-emerald-950 font-black",
    },
    joint: {
      headerBorderBottomDark: "border-blue-500/30",
      headerBorderBottomLight: "border-blue-300/70",
      bannerGradientDark: "from-blue-950/50 via-slate-900/60 to-blue-950/50",
      bannerGradientLight: "from-blue-100/90 via-blue-50/90 to-indigo-100/80",
      bannerBorderDark: "border-blue-500/30",
      bannerBorderLight: "border-blue-300/80 shadow-blue-900/10",
      glowColorDark: "bg-blue-500/15",
      glowColorLight: "bg-blue-400/25",
      badgeGradientDark: "from-blue-400 via-blue-500 to-indigo-600",
      badgeBorderDark: "border-blue-300/60",
      titleGradientDark: "from-blue-100 via-blue-200 to-cyan-100",
      titleGradientLight: "from-blue-950 via-blue-900 to-indigo-950",
      subtitleColorDark: "text-blue-300/90",
      subtitleColorLight: "text-blue-900 font-black",
      toggleBtnBorderDark: "border-blue-500/30 hover:border-blue-400/60",
      toggleBtnTextDark: "text-blue-300",
      toggleLightBg: "bg-blue-500/15 hover:bg-blue-500/25",
      toggleLightBorder: "border-blue-400/50",
      toggleLightText: "text-blue-100",
      iconBgLight: "bg-gradient-to-br from-blue-400 to-indigo-500 text-slate-950 shadow-blue-400/50",
      iconBgDark: "bg-blue-950/50 text-blue-300 border border-blue-500/30",
      googleBtnBgDark: "bg-blue-950/50 hover:bg-blue-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-blue-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-blue-500/30 hover:border-blue-400/60",
      googleBtnBorderLight: "border-blue-300 hover:border-blue-400",
      googleBtnTextDark: "text-blue-300",
      googleBtnTextLight: "text-blue-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-blue-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-blue-500/30 hover:border-blue-400/60",
      soundBtnBorderLight: "border-blue-300 hover:border-blue-400",
      soundBtnTextDark: "text-blue-300",
      soundBtnTextLight: "text-blue-950 font-black",
    },
    feed: {
      headerBorderBottomDark: "border-yellow-500/30",
      headerBorderBottomLight: "border-yellow-300/70",
      bannerGradientDark: "from-yellow-950/50 via-slate-900/60 to-yellow-950/50",
      bannerGradientLight: "from-yellow-100/90 via-yellow-50/90 to-amber-100/80",
      bannerBorderDark: "border-yellow-500/30",
      bannerBorderLight: "border-yellow-300/80 shadow-yellow-900/10",
      glowColorDark: "bg-yellow-500/15",
      glowColorLight: "bg-yellow-400/25",
      badgeGradientDark: "from-yellow-400 via-yellow-500 to-amber-600",
      badgeBorderDark: "border-yellow-300/60",
      titleGradientDark: "from-yellow-100 via-yellow-200 to-amber-100",
      titleGradientLight: "from-yellow-950 via-amber-900 to-yellow-950",
      subtitleColorDark: "text-yellow-300/90",
      subtitleColorLight: "text-amber-900 font-black",
      toggleBtnBorderDark: "border-yellow-500/30 hover:border-yellow-400/60",
      toggleBtnTextDark: "text-yellow-300",
      toggleLightBg: "bg-yellow-500/15 hover:bg-yellow-500/25",
      toggleLightBorder: "border-yellow-400/50",
      toggleLightText: "text-yellow-100",
      iconBgLight: "bg-gradient-to-br from-yellow-400 to-amber-500 text-slate-950 shadow-yellow-400/50",
      iconBgDark: "bg-yellow-950/50 text-yellow-300 border border-yellow-500/30",
      googleBtnBgDark: "bg-yellow-950/50 hover:bg-yellow-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-yellow-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-yellow-500/30 hover:border-yellow-400/60",
      googleBtnBorderLight: "border-yellow-300 hover:border-yellow-400",
      googleBtnTextDark: "text-yellow-300",
      googleBtnTextLight: "text-amber-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-yellow-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-yellow-500/30 hover:border-yellow-400/60",
      soundBtnBorderLight: "border-yellow-300 hover:border-yellow-400",
      soundBtnTextDark: "text-yellow-300",
      soundBtnTextLight: "text-amber-950 font-black",
    },
    reports_export: {
      headerBorderBottomDark: "border-lime-500/30",
      headerBorderBottomLight: "border-lime-300/70",
      bannerGradientDark: "from-lime-950/50 via-slate-900/60 to-lime-950/50",
      bannerGradientLight: "from-lime-100/90 via-lime-50/90 to-emerald-100/80",
      bannerBorderDark: "border-lime-500/30",
      bannerBorderLight: "border-lime-300/80 shadow-lime-900/10",
      glowColorDark: "bg-lime-500/15",
      glowColorLight: "bg-lime-400/25",
      badgeGradientDark: "from-lime-400 via-lime-500 to-emerald-600",
      badgeBorderDark: "border-lime-300/60",
      titleGradientDark: "from-lime-100 via-lime-200 to-yellow-100",
      titleGradientLight: "from-lime-950 via-emerald-900 to-lime-950",
      subtitleColorDark: "text-lime-300/90",
      subtitleColorLight: "text-lime-900 font-black",
      toggleBtnBorderDark: "border-lime-500/30 hover:border-lime-400/60",
      toggleBtnTextDark: "text-lime-300",
      toggleLightBg: "bg-lime-500/15 hover:bg-lime-500/25",
      toggleLightBorder: "border-lime-400/50",
      toggleLightText: "text-lime-100",
      iconBgLight: "bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950 shadow-lime-400/50",
      iconBgDark: "bg-lime-950/50 text-lime-300 border border-lime-500/30",
      googleBtnBgDark: "bg-lime-950/50 hover:bg-lime-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-lime-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-lime-500/30 hover:border-lime-400/60",
      googleBtnBorderLight: "border-lime-300 hover:border-lime-400",
      googleBtnTextDark: "text-lime-300",
      googleBtnTextLight: "text-lime-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-lime-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-lime-500/30 hover:border-lime-400/60",
      soundBtnBorderLight: "border-lime-300 hover:border-lime-400",
      soundBtnTextDark: "text-lime-300",
      soundBtnTextLight: "text-lime-950 font-black",
    },
    settings: {
      headerBorderBottomDark: "border-indigo-500/30",
      headerBorderBottomLight: "border-indigo-300/70",
      bannerGradientDark: "from-indigo-950/50 via-slate-900/60 to-slate-950/50",
      bannerGradientLight: "from-indigo-100/90 via-indigo-50/90 to-purple-100/80",
      bannerBorderDark: "border-indigo-500/30",
      bannerBorderLight: "border-indigo-300/80 shadow-indigo-900/10",
      glowColorDark: "bg-indigo-500/15",
      glowColorLight: "bg-indigo-400/25",
      badgeGradientDark: "from-indigo-400 via-indigo-500 to-purple-600",
      badgeBorderDark: "border-indigo-300/60",
      titleGradientDark: "from-indigo-100 via-indigo-200 to-slate-200",
      titleGradientLight: "from-indigo-950 via-indigo-900 to-purple-950",
      subtitleColorDark: "text-indigo-300/90",
      subtitleColorLight: "text-indigo-900 font-black",
      toggleBtnBorderDark: "border-indigo-500/30 hover:border-indigo-400/60",
      toggleBtnTextDark: "text-indigo-300",
      toggleLightBg: "bg-indigo-500/15 hover:bg-indigo-500/25",
      toggleLightBorder: "border-indigo-400/50",
      toggleLightText: "text-indigo-100",
      iconBgLight: "bg-gradient-to-br from-indigo-400 to-purple-500 text-slate-950 shadow-indigo-400/50",
      iconBgDark: "bg-indigo-950/50 text-indigo-300 border border-indigo-500/30",
      googleBtnBgDark: "bg-indigo-950/50 hover:bg-indigo-900/60 backdrop-blur-md",
      googleBtnBgLight: "bg-white hover:bg-indigo-100/60 backdrop-blur-md shadow-xs",
      googleBtnBorderDark: "border-indigo-500/30 hover:border-indigo-400/60",
      googleBtnBorderLight: "border-indigo-300 hover:border-indigo-400",
      googleBtnTextDark: "text-indigo-300",
      googleBtnTextLight: "text-indigo-950 font-black",
      soundBtnBgDark: "bg-slate-900/50 hover:bg-slate-800/60 backdrop-blur-md",
      soundBtnBgLight: "bg-white hover:bg-indigo-100/60 backdrop-blur-md shadow-xs",
      soundBtnBorderDark: "border-indigo-500/30 hover:border-indigo-400/60",
      soundBtnBorderLight: "border-indigo-300 hover:border-indigo-400",
      soundBtnTextDark: "text-indigo-300",
      soundBtnTextLight: "text-indigo-950 font-black",
    },
  };

  const theme = tabThemes[activeTab] || tabThemes.dashboard;

  return (
    <header
      role="banner"
      aria-label="رأس الصفحة والإعدادات السريعة"
      className={`sticky top-0 z-50 backdrop-blur-2xl backdrop-saturate-150 shadow-2xl border-b transition-all duration-200 ease-in-out transform ${
      isVisible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"
    } ${
      isDarkMode
        ? `bg-slate-950/80 text-white ${theme.headerBorderBottomDark}`
        : `bg-white/95 text-slate-900 ${theme.headerBorderBottomLight} shadow-slate-200/50`
    }`}>
      <div className="max-w-[1850px] mx-auto px-2 sm:px-4 lg:px-6 py-1 space-y-1">
        
        {/* Top Section: Main Title Banner + Header Action Controls */}
        <div className={`flex flex-col lg:flex-row items-center justify-between gap-2 py-1.5 px-3 rounded-xl border shadow-md backdrop-blur-md relative overflow-hidden transition-all duration-500 ${
          isDarkMode
            ? `bg-gradient-to-r ${theme.bannerGradientDark} ${theme.bannerBorderDark}`
            : `bg-gradient-to-r ${theme.bannerGradientLight} ${theme.bannerBorderLight} shadow-sm`
        }`}>
          
          {/* Dynamic background glow matching tab color */}
          <div className={`absolute -top-12 -right-12 w-48 h-48 ${isDarkMode ? theme.glowColorDark : theme.glowColorLight} rounded-full blur-3xl pointer-events-none transition-all duration-500`}></div>
          <div className={`absolute -bottom-12 -left-12 w-48 h-48 ${isDarkMode ? theme.glowColorDark : theme.glowColorLight} rounded-full blur-3xl pointer-events-none transition-all duration-500`}></div>

          {/* Title Banner Content */}
          <div className="flex items-center gap-2.5 text-right w-full lg:w-auto justify-center lg:justify-start">
            
            {/* Calligraphic Title Text Block */}
            <div className="space-y-0">
              <h1 className={`text-base sm:text-lg md:text-xl font-black font-arabic-title tracking-normal leading-snug bg-clip-text text-transparent transition-all duration-500 ${
                isDarkMode
                  ? `bg-gradient-to-l ${theme.titleGradientDark} drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]`
                  : `bg-gradient-to-l ${theme.titleGradientLight}`
              }`}>
                مـشـروع دواجـن خـيـرات الـرافـديـن
              </h1>
              <p className={`text-[11px] font-bold font-arabic-calligraphy flex items-center gap-1 justify-center lg:justify-start transition-all duration-500 ${
                isDarkMode ? theme.subtitleColorDark : theme.subtitleColorLight
              }`}>
                <span>النظام الإداري الموحد ومزامنة السجلات اليومية 🥚</span>
              </p>
            </div>
          </div>

          {/* Header Action Controls */}
          <div className={`flex flex-wrap items-center justify-center sm:justify-end gap-1.5 w-full lg:w-auto shrink-0 border-t lg:border-t-0 pt-1 lg:pt-0 ${
            isDarkMode ? "border-slate-800/80" : "border-slate-200/80"
          }`}>
            
            {/* Theme Toggle Button */}
            <button
              onClick={toggleDarkMode}
              aria-label={isDarkMode ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الليلي"}
              aria-pressed={isDarkMode}
              className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold text-[11px] transition-all duration-500 shadow-xs active:scale-95 cursor-pointer backdrop-blur-md ${
                isDarkMode 
                  ? `bg-slate-900/90 ${theme.toggleBtnTextDark} ${theme.toggleBtnBorderDark} shadow-black/40`
                  : `bg-amber-500 text-slate-950 border-amber-400 font-black shadow-sm shadow-amber-500/20 hover:bg-amber-400`
              }`}
              title="اضغط للتبديل بين الوضع الفاتح والوضع الليلي المريح للعين"
            >
              <div className={`p-0.5 rounded transition-all duration-500 flex items-center justify-center shadow-xs ${
                isDarkMode ? theme.iconBgDark : theme.iconBgLight
              }`}>
                {isDarkMode ? <Moon className="h-3 w-3 animate-pulse" aria-hidden="true" /> : <Sun className="h-3 w-3 animate-spin-slow" aria-hidden="true" />}
              </div>
              <div className="flex flex-col text-right leading-none">
                <span className="text-[10px] font-black">{isDarkMode ? "الوضع الليلي" : "الوضع الفاتح"}</span>
                <span className={`text-[8px] font-mono mt-0.5 ${isDarkMode ? "text-slate-300" : "text-slate-950 font-black"}`}>
                  {isDarkMode ? "مريح للعين 🌙" : "إضاءة نهارية ☀️"}
                </span>
              </div>
            </button>

            {/* Sound Alert & Quick Control Popover Button */}
            <div className="relative">
              <button
                ref={soundBtnRef}
                onClick={() => {
                  setIsAudioModalOpen(!isAudioModalOpen);
                }}
                aria-label="التحكم السريع في الصوت والتنبيهات"
                aria-expanded={isAudioModalOpen}
                className={`border px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-500 flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                  !syncAudioEnabled
                    ? isDarkMode
                      ? "bg-rose-950/40 text-rose-300 border-rose-500/40 hover:bg-rose-900/50"
                      : "bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100"
                    : isDarkMode
                    ? `${theme.soundBtnBgDark} ${theme.soundBtnTextDark} ${theme.soundBtnBorderDark}`
                    : `${theme.soundBtnBgLight} ${theme.soundBtnTextLight} ${theme.soundBtnBorderLight}`
                }`}
                title={syncAudioEnabled ? "الصوت مفعل - انقر للتحكم أو الكتم" : "الصوت مكتوم - انقر للتشغيل أو ضبط النغمات"}
              >
                {syncAudioEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{syncAudioEnabled ? "الصوت 🔊" : "مكتوم 🔇"}</span>
              </button>

              {/* Audio Controls Popover Drawer Dropdown */}
              <AudioQuickControlModal
                isOpen={isAudioModalOpen}
                onClose={() => setIsAudioModalOpen(false)}
                triggerRef={soundBtnRef}
                theme={theme}
              />
            </div>

            {/* Brightness Quick Control Popover Drawer Button */}
            <div className="relative">
              <button
                ref={brightnessBtnRef}
                onClick={() => setIsBrightnessModalOpen(!isBrightnessModalOpen)}
                aria-label="التحكم في سطوع الشاشة"
                aria-expanded={isBrightnessModalOpen}
                className={`border px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-500 flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-900/90 text-amber-400 border-amber-500/30 hover:border-amber-400"
                    : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                }`}
                title="التحكم بشدة إضاءة وسطوع الشاشة لراحة العين"
              >
                <Sun className="h-3.5 w-3.5 text-amber-500 animate-spin-slow" aria-hidden="true" />
                <span>السطوع ☀️</span>
              </button>

              <BrightnessQuickControlModal
                isOpen={isBrightnessModalOpen}
                onClose={() => setIsBrightnessModalOpen(false)}
                triggerRef={brightnessBtnRef}
                theme={theme}
              />
            </div>


            {/* Management App QR Quick Control Popover Drawer Button */}
            <div className="relative">
              <button
                ref={mgmtAppBtnRef}
                onClick={() => setIsMgmtAppModalOpen(!isMgmtAppModalOpen)}
                aria-label="تطبيق الإدارة للجوال والربط بالـ IP"
                aria-expanded={isMgmtAppModalOpen}
                className={`border px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-500 flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-900/90 text-emerald-400 border-emerald-500/30 hover:border-emerald-400"
                    : "bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100"
                }`}
                title="عرض رمز QR لتطبيق الإدارة ومزامنته مع IP اللابتوب"
              >
                <Smartphone className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>تطبيق الإدارة 📱</span>
              </button>

              <ManagementAppQuickControlModal
                isOpen={isMgmtAppModalOpen}
                onClose={() => setIsMgmtAppModalOpen(false)}
                triggerRef={mgmtAppBtnRef}
                theme={theme}
              />
            </div>

            {/* Worker Portals QR Quick Control Popover Drawer Button */}
            <div className="relative">
              <button
                ref={workerPortalsBtnRef}
                onClick={() => setIsWorkerPortalsModalOpen(!isWorkerPortalsModalOpen)}
                aria-label="بوابات العمال ورموز QR"
                aria-expanded={isWorkerPortalsModalOpen}
                className={`border px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-500 flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-900/90 text-amber-400 border-amber-500/30 hover:border-amber-400"
                    : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                }`}
                title="عرض رموز QR المباشرة لبوابات دخول العمال الميدانيين"
              >
                <DoorOpen className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>بوابات العمال 🚪</span>
              </button>

              <WorkerPortalsQuickControlModal
                isOpen={isWorkerPortalsModalOpen}
                onClose={() => setIsWorkerPortalsModalOpen(false)}
                triggerRef={workerPortalsBtnRef}
                theme={theme}
              />
            </div>

            {/* Sidebar / Tabs Navigation Toggle Button */}
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent("toggle-sidebar-nav"));
              }}
              aria-label="القائمة الجانبية والخانات"
              className={`border px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-500 flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                isDarkMode
                  ? "bg-slate-900/90 text-amber-300 border-amber-500/30 hover:border-amber-400"
                  : "bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100"
              }`}
              title="إظهار وفتح القائمة الجانبية (شريط الخانات)"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>القائمة الجانبية 📑</span>
            </button>

            {/* Lock System / Return to Gateway Button */}
            {onExitToGateway && (
              <button
                onClick={onExitToGateway}
                aria-label="قفل النظام وتسجيل الخروج للرئيسية"
                className={`border px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-500 flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-900/90 text-rose-300 border-rose-500/30 hover:border-rose-400 hover:bg-rose-950/40"
                    : "bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100"
                }`}
                title="قفل النظام والعودة لشاشة تسجيل الدخول الموحدة (حماية النظام)"
              >
                <Lock className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                <span className="hidden sm:inline">قفل النظام 🔒</span>
              </button>
            )}
          </div>
        </div>

        {/* Unified Date & Month Navigator Integrated into Header */}
        {appRole !== "gateway" && currentDate && (
          <nav
            aria-label="التنقل بين التواريخ"
            id="unified-date-navigator"
            className={`rounded-lg py-1 px-2.5 shadow-sm border flex items-center justify-center gap-1.5 transition-all duration-500 ${
            isDarkMode
              ? `bg-gradient-to-r ${theme.bannerGradientDark} ${theme.bannerBorderDark} text-white`
              : `bg-gradient-to-r ${theme.bannerGradientLight} ${theme.bannerBorderLight} text-slate-900 shadow-xs`
          }`}>
            <div className="flex flex-wrap items-center justify-center gap-1 text-[11px] w-full">
              {/* Reset to System Today Button */}
              {setCurrentDate && (
                <button
                  onClick={async () => {
                    try {
                      setIsRefreshingDate(true);
                      const now = await fetchNetworkDateString();
                      setCurrentDate(now);
                      if (saveActiveDateToDb) await saveActiveDateToDb(now).catch(console.error);
                      addNotification("info", `تم مزامنة واستعادة تاريخ اليوم بنجاح: ${now}`);
                    } catch (e) {
                      const fallback = getLocalDateString ? getLocalDateString() : new Date().toISOString().split("T")[0];
                      setCurrentDate(fallback);
                    } finally {
                      setIsRefreshingDate(false);
                    }
                  }}
                  disabled={isRefreshingDate}
                  aria-label="تحديث واستعادة تاريخ اليوم الحالي من النظام"
                  className={`px-2 py-1 bg-gradient-to-r ${theme.badgeGradientDark} hover:brightness-110 active:scale-95 text-slate-950 font-black rounded-md text-[11px] transition-all shadow-xs flex items-center gap-1 cursor-pointer border ${theme.badgeBorderDark} disabled:opacity-60`}
                  title="تحديث واستعادة تاريخ اليوم الفعلي من نظام جهازك أو الإنترنت"
                >
                  <RefreshCw className={`h-3 w-3 ${isRefreshingDate ? "animate-spin" : ""}`} aria-hidden="true" />
                  <span>{isRefreshingDate ? "جاري الجلب..." : "اليوم (تاريخ النظام) 🔄"}</span>
                </button>
              )}

              {/* Previous Day */}
              {addDaysToLocalDateString && setCurrentDate && (
                <button
                  onClick={() => {
                    const nextDate = addDaysToLocalDateString(currentDate, -1);
                    setCurrentDate(nextDate);
                    if (saveActiveDateToDb) saveActiveDateToDb(nextDate).catch(console.error);
                  }}
                  aria-label="الانتقال إلى اليوم السابق"
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all border backdrop-blur-md flex items-center gap-1 cursor-pointer ${
                    isDarkMode
                      ? `bg-slate-950/40 hover:bg-slate-900/60 text-slate-200 hover:text-white ${theme.bannerBorderDark}`
                      : `bg-white/90 hover:bg-white text-slate-800 hover:text-slate-950 ${theme.bannerBorderLight} shadow-xs`
                  }`}
                >
                  <span>← اليوم السابق</span>
                </button>
              )}

              {/* Date Input */}
              {setCurrentDate && (
                <div className="relative">
                  <input
                    type="date"
                    aria-label="تحديد تاريخ التقرير"
                    value={currentDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        const nextDate = e.target.value;
                        setCurrentDate(nextDate);
                        if (saveActiveDateToDb) saveActiveDateToDb(nextDate).catch(console.error);
                      }
                    }}
                    className={`backdrop-blur-md rounded-md px-2 py-0.5 text-[11px] font-bold font-mono outline-none text-center min-w-[115px] cursor-pointer border ${
                      isDarkMode
                        ? `bg-slate-950/40 text-amber-200 ${theme.bannerBorderDark} focus:border-amber-400`
                        : `bg-white text-slate-950 ${theme.bannerBorderLight} focus:border-amber-500 shadow-xs`
                    }`}
                  />
                </div>
              )}

              {/* Next Day */}
              {addDaysToLocalDateString && setCurrentDate && (
                <button
                  onClick={() => {
                    const nextDate = addDaysToLocalDateString(currentDate, 1);
                    setCurrentDate(nextDate);
                    if (saveActiveDateToDb) saveActiveDateToDb(nextDate).catch(console.error);
                  }}
                  aria-label="الانتقال إلى اليوم التالي"
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all border backdrop-blur-md flex items-center gap-1 cursor-pointer ${
                    isDarkMode
                      ? `bg-slate-950/40 hover:bg-slate-900/60 text-slate-200 hover:text-white ${theme.bannerBorderDark}`
                      : `bg-white/90 hover:bg-white text-slate-800 hover:text-slate-950 ${theme.bannerBorderLight} shadow-xs`
                  }`}
                >
                  <span>اليوم التالي →</span>
                </button>
              )}

              {/* Month Selector Indicator */}
              {getArabicMonthName && currentMonthKey && (
                <div className={`flex items-center gap-1 backdrop-blur-md border rounded-md px-2 py-0.5 ${
                  isDarkMode
                    ? `bg-slate-950/40 ${theme.bannerBorderDark}`
                    : `bg-white/90 ${theme.bannerBorderLight} shadow-xs`
                }`}>
                  <span className={`text-[10px] font-bold ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>الشهر:</span>
                  <span className={`text-[11px] font-black font-mono ${isDarkMode ? theme.toggleBtnTextDark : "text-slate-950"}`}>
                    {getArabicMonthName(currentMonthKey)}
                  </span>
                </div>
              )}
            </div>
          </nav>
        )}

      </div>
    </header>
  );
});
