import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  QrCode,
  Copy,
  Check,
  ExternalLink,
  Share2,
  RefreshCw,
  X,
  Edit2,
  Egg,
  Feather,
  Wheat,
  DoorOpen,
  Wifi,
  Radio,
  Cable
} from "lucide-react";
import { useUIStore } from "../store/useUIStore";
import { getActiveLocalIp, saveActiveLocalIp, detectAndSyncLocalIp, isValidLocalIp, NetworkInterfaceDetail } from "../lib/networkUtils";

interface WorkerPortalsQuickControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  theme?: {
    bannerBorderDark?: string;
    bannerBorderLight?: string;
  };
}

export type PortalTab = "egg" | "joint1" | "joint2" | "feed";

export const WorkerPortalsQuickControlModal: React.FC<WorkerPortalsQuickControlModalProps> = ({
  isOpen,
  onClose,
  triggerRef,
  theme
}) => {
  const { isDarkMode, addNotification } = useUIStore();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>("egg");
  const [activeIp, setActiveIp] = useState<string>(() => getActiveLocalIp());
  const [editingIp, setEditingIp] = useState<boolean>(false);
  const [manualIpInput, setManualIpInput] = useState<string>(activeIp);
  const [copied, setCopied] = useState<boolean>(false);
  const [detectedIPs, setDetectedIPs] = useState<string[]>([]);
  const [interfaceDetails, setInterfaceDetails] = useState<NetworkInterfaceDetail[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [linkMode, setLinkMode] = useState<"local" | "cloud">("local");

  const scanNetwork = useCallback(async () => {
    setIsScanning(true);
    try {
      const netData = await detectAndSyncLocalIp();
      if (netData) {
        setDetectedIPs(netData.localIPs || []);
        setInterfaceDetails(netData.interfaceDetails || []);
        const currentStored = getActiveLocalIp();
        setActiveIp(currentStored);
        setManualIpInput(currentStored);
      }
    } catch (e) {
      console.warn("Scan network error in modal:", e);
    } finally {
      setIsScanning(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      scanNetwork();
    }
  }, [isOpen, scanNetwork]);

  useEffect(() => {
    const handleIpUpdate = () => {
      const current = getActiveLocalIp();
      setActiveIp(current);
      setManualIpInput(current);
    };
    window.addEventListener("storage", handleIpUpdate);
    window.addEventListener("kf_ip_updated", handleIpUpdate as EventListener);
    return () => {
      window.removeEventListener("storage", handleIpUpdate);
      window.removeEventListener("kf_ip_updated", handleIpUpdate as EventListener);
    };
  }, []);

  const calcPos = useCallback(() => {
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const popupWidth = Math.min(370, screenWidth - 24);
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
        maxHeight: Math.max(220, availableHeight)
      };
    }
    return {
      top: 80,
      left: 16,
      width: 360,
      arrowLeft: 180,
      maxHeight: 560
    };
  }, [triggerRef]);

  const [pos, setPos] = useState(calcPos);

  // Position calculation synchronous before paint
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

  // Click outside & Escape key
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

  // Determine portal role string and info for active tab
  const portalInfoMap: Record<PortalTab, { role: string; label: string; subLabel: string; icon: any; color: string; bg: string }> = {
    egg: {
      role: "egg_worker",
      label: "فرز وتعبئة البيض",
      subLabel: "بوابة قسم فرز وتصنيف البيض اليومي",
      icon: Egg,
      color: "text-amber-600 dark:text-amber-400",
      bg: isDarkMode ? "bg-amber-500/10 border-amber-500/30" : "bg-amber-50/90 border-amber-300 shadow-sm"
    },
    joint1: {
      role: "poultry_worker",
      label: "حركة القاعة 1",
      subLabel: "بوابة متابعة الدواجن والبيئة - القاعة الأولى",
      icon: Feather,
      color: "text-sky-600 dark:text-sky-400",
      bg: isDarkMode ? "bg-sky-500/10 border-sky-500/30" : "bg-sky-50/90 border-sky-300 shadow-sm"
    },
    joint2: {
      role: "poultry_worker",
      label: "حركة القاعة 2",
      subLabel: "بوابة متابعة الدواجن والبيئة - القاعة الثانية",
      icon: Feather,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: isDarkMode ? "bg-indigo-500/10 border-indigo-500/30" : "bg-indigo-50/90 border-indigo-300 shadow-sm"
    },
    feed: {
      role: "feed_worker",
      label: "معمل الأعلاف",
      subLabel: "بوابة سجل إنتاج ومخازن الأعلاف",
      icon: Wheat,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: isDarkMode ? "bg-emerald-500/10 border-emerald-500/30" : "bg-emerald-50/90 border-emerald-300 shadow-sm"
    }
  };

  const currentPortal = portalInfoMap[activeTab];

  // Construct URL
  const origin = typeof window !== "undefined" ? (window.location.origin || "") : "";
  const hostname = typeof window !== "undefined" ? (window.location.hostname || "") : "";
  const isFileProtocol = typeof window !== "undefined" && (window.location.protocol === "file:" || origin.startsWith("file:"));
  const isCloudHost = !isFileProtocol && origin && !hostname.includes("localhost") && !hostname.includes("127.0.0.1") && hostname !== "0.0.0.0";
  const port = (!isFileProtocol && typeof window !== "undefined" && window.location.port && window.location.port !== "0") ? window.location.port : "3000";

  let finalPortalUrl = "";
  const hallParam = activeTab === "joint1" ? "&hall=1" : activeTab === "joint2" ? "&hall=2" : "";
  if (linkMode === "cloud" && isCloudHost) {
    finalPortalUrl = `${origin}/?target=${currentPortal.role}&role=${currentPortal.role}${hallParam}&qr=1`;
  } else {
    finalPortalUrl = `http://${activeIp}:${port}/?target=${currentPortal.role}&role=${currentPortal.role}${hallParam}&qr=1`;
  }

  // Save manual IP
  const handleSaveIp = (ipToSave: string) => {
    const clean = ipToSave.trim();
    if (!clean) return;
    setActiveIp(clean);
    setManualIpInput(clean);
    saveActiveLocalIp(clean);
    setEditingIp(false);
    addNotification("success", `تم تحديث عنوان IP الشبكة إلى ${clean}`);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(finalPortalUrl);
    setCopied(true);
    addNotification("success", `تم نسخ رابط (${currentPortal.label}) إلى الحافظة!`);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`رابط ${currentPortal.label} - مزرعة خيرات الرافدين 🐓:\n${finalPortalUrl}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  if (!isOpen) return null;

  const borderClassDark = theme?.bannerBorderDark || "border-amber-500/40";
  const borderClassLight = theme?.bannerBorderLight || "border-amber-300";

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
          aria-label="بوابات العمال ورموز QR"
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

          {/* Drawer Body Scroll Area */}
          <div className="p-3 overflow-y-auto space-y-2.5 custom-scrollbar text-xs">

            {/* Portal Horizontal Selector Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800">
              {(Object.keys(portalInfoMap) as PortalTab[]).map((tabKey) => {
                const info = portalInfoMap[tabKey];
                const TabIcon = info.icon;
                const isSelected = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    onClick={() => setActiveTab(tabKey)}
                    className={`py-1.5 px-1 rounded-lg transition-all duration-200 flex flex-col items-center gap-0.5 cursor-pointer text-center ${
                      isSelected
                        ? isDarkMode
                          ? "bg-amber-500 text-slate-950 font-black shadow-md"
                          : "bg-amber-500 text-white font-black shadow-md"
                        : isDarkMode
                        ? "text-slate-400 hover:text-white hover:bg-slate-800/50 font-medium"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 font-medium"
                    }`}
                  >
                    <TabIcon className={`w-3.5 h-3.5 ${isSelected ? "" : info.color}`} />
                    <span className="text-[10px] leading-tight truncate w-full">{info.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Portal QR Code Card */}
            <div className={`p-3 rounded-xl border flex flex-col items-center text-center space-y-2 ${currentPortal.bg}`}>
              
              <div className="flex items-center justify-between w-full">
                <span className={`text-[11px] font-black ${currentPortal.color} flex items-center gap-1`}>
                  {currentPortal.label}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30 flex items-center gap-1">
                  <span>دخول محمي بكلمة سر 🔒</span>
                </span>
              </div>

              {/* QR Code Container */}
              <div className="p-2.5 bg-white rounded-xl shadow-md border border-slate-200 flex items-center justify-center">
                <QRCodeSVG
                  value={finalPortalUrl}
                  size={128}
                  level="H"
                  includeMargin={false}
                />
              </div>

              <p className="text-[10px] text-slate-700 dark:text-slate-300 font-semibold leading-tight max-w-[240px]">
                {currentPortal.subLabel}
              </p>

              {/* URL Display & Actions */}
              <div className="w-full space-y-1.5 pt-1">
                <div className={`p-1.5 rounded-lg border flex items-center justify-between gap-1 text-[10px] dir-ltr ${
                  isDarkMode ? "bg-slate-900 border-slate-800 text-amber-300" : "bg-white border-slate-200 text-amber-800"
                }`}>
                  <span className="truncate font-mono select-all flex-1 text-left px-1">
                    {finalPortalUrl}
                  </span>
                  <button
                    onClick={handleCopyLink}
                    className="p-1 rounded bg-amber-500 text-slate-950 hover:bg-amber-400 transition-all cursor-pointer font-bold shrink-0 flex items-center gap-1 text-[9px]"
                    title="نسخ الرابط"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? "تم!" : "نسخ"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <a
                    href={finalPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95 text-center"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>فتح البوابة</span>
                  </a>

                  <button
                    onClick={handleShareWhatsApp}
                    className="py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95 cursor-pointer text-center"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>واتساب 💬</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Network / IP Configuration Quick Switch */}
            <div className={`p-2.5 rounded-xl border text-[10px] space-y-2 ${
              isDarkMode ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-300 shadow-xs"
            }`}>
              <div className="flex items-center justify-between font-bold">
                <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-black">
                  <Wifi className="w-3.5 h-3.5 text-amber-500" />
                  شبكة اللابتوب الحالية (IP):
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => scanNetwork()}
                    disabled={isScanning}
                    className="text-sky-500 hover:text-sky-400 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    title="إعادة فحص بطاقات الشبكة"
                  >
                    <RefreshCw className={`w-3 h-3 ${isScanning ? "animate-spin" : ""}`} />
                    <span>{isScanning ? "جار الفحص..." : "فحص"}</span>
                  </button>

                  {editingIp ? (
                    <button
                      onClick={() => handleSaveIp(manualIpInput)}
                      className="text-emerald-500 hover:underline font-extrabold cursor-pointer"
                    >
                      حفظ ✓
                    </button>
                  ) : (
                    <button
                      onClick={() => setEditingIp(true)}
                      className="text-amber-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      يدوي
                    </button>
                  )}
                </div>
              </div>

              {editingIp ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={manualIpInput}
                    onChange={(e) => setManualIpInput(e.target.value)}
                    placeholder="مثال: 192.168.1.100"
                    className="w-full px-2 py-1 rounded bg-slate-800 border border-amber-500/50 text-white font-mono dir-ltr text-[11px]"
                  />
                  <button
                    onClick={() => handleSaveIp(manualIpInput)}
                    className="px-2.5 py-1 bg-amber-500 text-slate-950 font-black rounded cursor-pointer shrink-0"
                  >
                    حفظ
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/30 rounded-lg px-2 py-1">
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 font-bold">العنوان المعتمد:</span>
                    <span className="font-mono font-black text-amber-600 dark:text-amber-400 dir-ltr text-[11px]">
                      {activeIp}:{port}
                    </span>
                  </div>

                  {/* Detected Interfaces Badges */}
                  {interfaceDetails.length > 0 ? (
                    <div className="flex flex-col gap-1 max-h-[90px] overflow-y-auto custom-scrollbar">
                      {interfaceDetails.map((iface) => {
                        const isCurrent = iface.address === activeIp;
                        return (
                          <button
                            key={`${iface.name}-${iface.address}`}
                            onClick={() => handleSaveIp(iface.address)}
                            className={`px-2 py-1 rounded-lg border text-[10px] flex items-center justify-between transition-all cursor-pointer ${
                              isCurrent
                                ? "bg-amber-500 text-slate-950 font-black border-amber-500 shadow-xs"
                                : isDarkMode
                                ? "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700"
                                : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate max-w-[170px] text-right font-medium">
                              {iface.isWifi ? (
                                <Radio className="w-3 h-3 text-sky-400 shrink-0" />
                              ) : (
                                <Cable className="w-3 h-3 text-emerald-400 shrink-0" />
                              )}
                              <span className="truncate">{iface.name}</span>
                              {iface.isRecommended && (
                                <span className={`text-[8px] px-1 py-0.2 rounded font-black ${
                                  isCurrent ? "bg-slate-950 text-amber-400" : "bg-amber-500/20 text-amber-500"
                                }`}>
                                  موصى به
                                </span>
                              )}
                            </span>
                            <span className="font-mono font-bold dir-ltr shrink-0 text-[10px]">
                              {iface.address}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : detectedIPs.length > 1 ? (
                    <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar">
                      {detectedIPs.map((ip) => (
                        <button
                          key={ip}
                          onClick={() => handleSaveIp(ip)}
                          className={`px-2 py-0.5 rounded font-mono text-[9px] transition-all cursor-pointer ${
                            ip === activeIp
                              ? "bg-amber-500 text-slate-950 font-bold"
                              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                          }`}
                        >
                          {ip}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>

          </div>

        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};
