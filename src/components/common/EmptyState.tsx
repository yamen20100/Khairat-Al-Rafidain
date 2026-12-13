import React from "react";
import { FolderOpen, RotateCcw, Plus, Search, Info } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: React.ComponentType<{ className?: string }>;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  helperTip?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon: Icon = FolderOpen,
  primaryAction,
  secondaryAction,
  helperTip,
  className = "",
}) => {
  return (
    <div className={`bg-slate-900/60 border border-slate-800 rounded-3xl p-8 md:p-12 text-center max-w-xl mx-auto my-4 space-y-4 shadow-sm ${className}`}>
      <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-4 rounded-2xl w-16 h-16 flex items-center justify-center mx-auto shadow-inner">
        <Icon className="h-8 w-8" />
      </div>

      <div className="space-y-1">
        <h3 className="text-base md:text-lg font-bold text-slate-100">{title}</h3>
        <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">{description}</p>
      </div>

      {helperTip && (
        <div className="bg-slate-800/80 border border-slate-700/60 px-3.5 py-2 rounded-xl text-[11px] text-amber-300/90 flex items-center justify-center gap-2 max-w-sm mx-auto">
          <Info className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{helperTip}</span>
        </div>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {primaryAction && (() => {
            const PrimaryIcon = primaryAction.icon;
            return (
              <button
                onClick={primaryAction.onClick}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
              >
                {PrimaryIcon && <PrimaryIcon className="h-4 w-4" />}
                <span>{primaryAction.label}</span>
              </button>
            );
          })()}

          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95"
            >
              <span>{secondaryAction.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
