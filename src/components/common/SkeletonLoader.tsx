import React from "react";

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = "h-4 w-full bg-slate-700/50 rounded-lg animate-pulse" }) => {
  return <div className={`animate-pulse rounded-lg bg-slate-700/40 ${className}`} aria-hidden="true" />;
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4 animate-pulse shadow-sm">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-1/3 bg-slate-800" />
        <Skeleton className="h-8 w-8 rounded-xl bg-slate-800" />
      </div>
      <div className="space-y-2 pt-2">
        <Skeleton className="h-4 w-full bg-slate-800/80" />
        <Skeleton className="h-4 w-4/5 bg-slate-800/60" />
      </div>
      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
        <Skeleton className="h-3 w-1/4 bg-slate-800/80" />
        <Skeleton className="h-6 w-20 rounded-lg bg-slate-800" />
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3 animate-pulse">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <Skeleton className="h-4 w-1/4 bg-slate-800" />
        <Skeleton className="h-4 w-1/6 bg-slate-800" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between py-2 border-b border-slate-800/40">
            <Skeleton className="h-3.5 w-1/5 bg-slate-800/70" />
            <Skeleton className="h-3.5 w-1/6 bg-slate-800/50" />
            <Skeleton className="h-3.5 w-1/6 bg-slate-800/50" />
            <Skeleton className="h-3.5 w-1/8 bg-slate-800/70" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const StatsSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-2.5 animate-pulse">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-1/2 bg-slate-800" />
            <Skeleton className="h-6 w-6 rounded-lg bg-slate-800" />
          </div>
          <Skeleton className="h-6 w-3/4 bg-slate-800" />
          <Skeleton className="h-2.5 w-1/3 bg-slate-800/60" />
        </div>
      ))}
    </div>
  );
};

export default Skeleton;
