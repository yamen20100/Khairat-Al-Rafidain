import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  Share2,
  RefreshCw,
  Wifi,
  Globe,
  X,
  Edit2,
  Laptop
} from "lucide-react";
import { useUIStore } from "../store/useUIStore";
import { getActiveLocalIp, saveActiveLocalIp, detectAndSyncLocalIp, NetworkInterfaceDetail } from "../lib/networkUtils";

interface ManagementAppQuickControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  theme?: {
    bannerBorderDark?: string;
    bannerBorderLight?: string;
  };
}

export const ManagementAppQuickControlModal: React.FC<ManagementAppQuickControlModalProps> = ({
  isOpen,
  onClose,
  triggerRef,
  theme
}) => {
  const { isDarkMode, addNotification } = useUIStore();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [activeIp, setActiveIp] = useState<string>(() => getActiveLocalIp());
  const [editingIp, setEditingIp] = useState<boolean>(false);
  const [manualIpInput, setManualIpInput] = useState<string>(activeIp);
  const [copied, setCopied] = useState<boolean>(false);
  const [loadingNetwork, setLoadingNetwork] = useState<boolean>(false);
  const [detectedIPs, setDetectedIPs] = useState<string[]>([]);
  const [interfaceDetails, setInterfaceDetails] = useState<NetworkInterfaceDetail[]>([]);
  const [linkMode, setLinkMode] = useState<"local" | "cloud">("local");

  // Fetch network IP info from Express server / WebRTC / Electron bridge
  const fetchNetworkInfo = async () => {
    try {
      setLoadingNetwork(true);
      const data = await detectAndSyncLocalIp();
      if (data && data.primaryIP) {
        setActiveIp(data.primaryIP);
        setManualIpInput(data.primaryIP);
        setDetectedIPs(data.localIPs || [data.primaryIP]);
        setInterfaceDetails(data.interfaceDetails || []);
      }
    } catch (err) {
      console.warn("Failed to fetch network info:", err);
    } finally {
      setLoadingNetwork(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchNetworkInfo();
    }
  }, [isOpen]);

  // Listen for IP updates globally
  useEffect(() => {
    const handleIpUpdate = (e: any) => {
      if (e.detail) {
        setActiveIp(e.detail);
        setManualIpInput(e.detail);
      }
    };
    window.addEventListener("kf_ip_updated", handleIpUpdate);
    return () => window.removeEventListener("kf_ip_updated", handleIpUpdate);
  }, []);
  const calcPos = useCallback(() => {
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const popupWidth = Math.min(330, screenWidth - 24);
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
      width: 330,
      arrowLeft: 165,
      maxHeight: 520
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

  // Construct final URL
  const origin = typeof window !== "undefined" ? (window.location.origin || "") : "";
  const hostname = typeof window !== "undefined" ? (window.location.hostname || "") : "";
  const isFileProtocol = typeof window !== "undefined" && (window.location.protocol === "file:" || origin.startsWith("file:"));
  const isCloudHost = !isFileProtocol && origin && !hostname.includes("localhost") && !hostname.includes("127.0.0.1") && hostname !== "0.0.0.0";

  const port = (!isFileProtocol && typeof window !== "undefined" && window.location.port && window.location.port !== "0") ? window.location.port : "3000";

  const finalAppUrl = linkMode === "cloud" && isCloudHost
    ? `${origin}/?target=manager&qr=1`
    : `http://${activeIp}:${port}/?target=manager&qr=1`;

  // Save manual IP
  const handleSaveIp = (ipToSave: string) => {
    const clean = ipToSave.trim();
    if (!clean) return;
    setActiveIp(clean);
    setManualIpInput(clean);
    saveActiveLocalIp(clean);
    setEditingIp(false);
    addNotification("success", `تم تحديث عنوان IP اللابتوب إلى ${clean}`);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(finalAppUrl);
    setCopied(true);
    addNotification("success", "تم نسخ رابط تطبيق الإدارة إلى الحافظة!");
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`رابط تطبيق إدارة مزرعة خيرات الرافدين 🐓:\n${finalAppUrl}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  if (!isOpen) return null;

  const borderClassDark = theme?.bannerBorderDark || "border-emerald-500/40";
  const borderClassLight = theme?.bannerBorderLight || "border-emerald-300";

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
              : `bg-white/75 text-slate-900 ${borderClassLight} shadow-emerald-500/10`
          }`}
          role="dialog"
          aria-label="رمز QR ووصلة تطبيق الإدارة"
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
          <div className="p-4 space-y-3.5 overflow-y-auto">
            {/* Cloud vs Local Link Mode Switcher (if in cloud) */}
            {isCloudHost && (
              <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
                <button
                  onClick={() => setLinkMode("local")}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    linkMode === "local"
                      ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span>شبكة الواي فاي المحلية</span>
                </button>
                <button
                  onClick={() => setLinkMode("cloud")}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    linkMode === "cloud"
                      ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>رابط أونلاين سحابي</span>
                </button>
              </div>
            )}

            {/* QR CODE DISPLAY BOX */}
            <div className="flex flex-col items-center justify-center p-3.5 bg-white rounded-2xl border-2 border-emerald-500/30 shadow-inner group transition-all duration-300 hover:border-emerald-500">
              <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center">
                <QRCodeSVG
                  value={finalAppUrl}
                  size={140}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <div className="mt-2.5 text-center">
                <span className="text-[11px] font-black text-slate-800 dir-ltr font-mono block">
                  {finalAppUrl}
                </span>
                <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                  وجّه كاميرا الهاتف نحو الرمز لفتح شاشة تسجيل الدخول الموحدة المحمية 📷
                </span>
              </div>
            </div>

            {/* IP Control Section */}
            <div className={`p-3 rounded-xl border space-y-2 ${
              isDarkMode ? "bg-slate-900/80 border-slate-800" : "bg-slate-50 border-slate-200"
            }`}>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                  <Laptop className="w-3.5 h-3.5 text-emerald-500" />
                  <span>عنوان IP اللابتوب الحالي:</span>
                </div>

                <button
                  onClick={() => setEditingIp(!editingIp)}
                  className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>{editingIp ? "إلغاء التعديل" : "تعديل الـ IP"}</span>
                </button>
              </div>

              {editingIp ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={manualIpInput}
                    onChange={(e) => setManualIpInput(e.target.value)}
                    placeholder="مثال: 192.168.1.50"
                    className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 text-center"
                  />
                  <button
                    onClick={() => handleSaveIp(manualIpInput)}
                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer shadow-sm"
                  >
                    حفظ
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-white dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-xs">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 dir-ltr">{activeIp}</span>
                  <span className="text-[10px] text-slate-400 font-sans">المنفذ: {port}</span>
                </div>
              )}

              {/* Detected IPs Quick Pickers */}
              {detectedIPs.length > 0 && (
                <div className="pt-1.5 space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold block text-right">عنوانين الشبكة المكتشفة بالسيرفر:</span>
                  <div className="flex flex-wrap gap-1">
                    {detectedIPs.map((ip, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSaveIp(ip)}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                          activeIp === ip
                            ? "bg-emerald-500 text-slate-950 font-bold border-emerald-400"
                            : "bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {ip}
                      </button>
                    ))}
                    <button
                      onClick={fetchNetworkInfo}
                      disabled={loadingNetwork}
                      className="text-[10px] p-1 text-slate-400 hover:text-emerald-500 cursor-pointer"
                      title="تحديث عناوين الشبكة"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingNetwork ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={handleCopyLink}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                  copied
                    ? "bg-emerald-500 text-slate-950 border-emerald-400 font-black"
                    : isDarkMode
                    ? "bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "تم النسخ!" : "نسخ الرابط 📋"}</span>
              </button>

              <button
                onClick={handleShareWhatsApp}
                className="py-2 px-3 rounded-xl border border-emerald-500/40 text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>إرسال واتساب 💬</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};
