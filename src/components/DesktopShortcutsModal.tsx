import React from "react";
import { Keyboard, X, Sparkles, Command, Check, Monitor } from "lucide-react";

interface DesktopShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DesktopShortcutsModal: React.FC<DesktopShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: "Ctrl + S", action: "حفظ ومزامنة فورية للبيانات المكتبيّة", icon: "💾" },
    { key: "Ctrl + P", action: "طباعة وتصوير التقرير الحالي", icon: "🖨️" },
    { key: "F11", action: "التشغيل في وضع ملء الشاشة (Fullscreen Desktop)", icon: "🖥️" },
    { key: "Ctrl + 1..7", action: "التنقل السريع بين أقسام النظام المكتبي", icon: "🔄" },
    { key: "Ctrl + Shift + B", action: "تصدير نسخة احتياطية فورية على القرص المحلي", icon: "📦" },
    { key: "Esc", action: "إغلاق النوافذ المنبثقة الحالية", icon: "❌" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in dir-rtl">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden text-slate-100 flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 p-5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 rounded-2xl border border-indigo-500/30 text-indigo-400">
              <Keyboard className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">اختصارات لوحة المفاتيح المكتبيّة</h3>
              <p className="text-xs text-indigo-200/80 font-medium">
                تطوير السرعة والإنتاجية بنظام خيرات الرافدين
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Shortcuts List */}
        <div className="p-5 space-y-3">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 bg-slate-950/70 rounded-2xl border border-slate-800/80 hover:border-indigo-500/40 transition-all"
            >
              <div className="flex items-center gap-2.5 text-xs font-bold text-slate-200">
                <span className="text-base">{s.icon}</span>
                <span>{s.action}</span>
              </div>
              <kbd className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-lg text-amber-300 font-mono text-xs font-extrabold shadow-inner">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="bg-slate-950 p-4 border-t border-slate-800 shrink-0 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Monitor className="h-3.5 w-3.5 text-emerald-400" />
            <span>جاهز للعمل المكتبي السريع</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-colors cursor-pointer"
          >
            فهمت ذلك
          </button>
        </div>

      </div>
    </div>
  );
};

export default DesktopShortcutsModal;
