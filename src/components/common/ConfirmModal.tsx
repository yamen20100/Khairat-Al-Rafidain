import React, { useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X, Check, Trash2 } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "تأكيد الإجراء",
  cancelLabel = "إلغاء",
  isDestructive = true,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  if (!isOpen) return null;

  const modal = (
    <div className="fixed inset-0 z-[10000] isolate bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title" className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl relative text-right">
        <button
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="إغلاق النافذة"
          className="absolute top-4 left-4 p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl border ${isDestructive ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-amber-500/10 text-amber-400 border-amber-500/20"}`}>
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h3 id="confirm-modal-title" className="text-base font-bold text-slate-100">{title}</h3>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            disabled={isSubmitting}
            onClick={async () => {
              setIsSubmitting(true);
              try {
                await onConfirm();
                onClose();
              } finally {
                setIsSubmitting(false);
              }
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-md cursor-pointer flex items-center gap-1.5 active:scale-95 disabled:opacity-60 disabled:cursor-wait ${
              isDestructive ? "bg-rose-600 hover:bg-rose-500" : "bg-amber-500 hover:bg-amber-400 text-slate-950"
            }`}
          >
            {isDestructive ? <Trash2 className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
            <span>{isSubmitting ? "جارٍ التنفيذ..." : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modal, document.body) : null;
};

export default ConfirmModal;
