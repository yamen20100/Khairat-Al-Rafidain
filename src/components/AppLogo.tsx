import React, { useState } from "react";
import { Egg, ShieldCheck, Flame } from "lucide-react";

interface AppLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  imgClassName?: string;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  size = "md",
  className = "",
  imgClassName = ""
}) => {
  const [hasError, setHasError] = useState(false);

  const sizeDimensions = {
    xs: "w-7 h-7 min-w-[28px] min-h-[28px]",
    sm: "w-9 h-9 min-w-[36px] min-h-[36px]",
    md: "w-10 h-10 min-w-[40px] min-h-[40px]",
    lg: "w-14 h-14 min-w-[56px] min-h-[56px]",
    xl: "w-20 h-20 min-w-[80px] min-h-[80px]"
  };

  const iconSizes = {
    xs: "w-4 h-4",
    sm: "w-5 h-5",
    md: "w-6 h-6",
    lg: "w-8 h-8",
    xl: "w-11 h-11"
  };

  const currentSizeClass = sizeDimensions[size] || sizeDimensions.md;
  const currentIconClass = iconSizes[size] || iconSizes.md;

  if (hasError) {
    return (
      <div
        className={`relative bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-600 rounded-xl p-1.5 shadow-lg border border-amber-300/60 flex items-center justify-center text-slate-950 font-black shrink-0 ${currentSizeClass} ${className}`}
        title="شعار دواجن خيرات الرافدين"
      >
        <div className="relative flex items-center justify-center">
          <Egg className={`${currentIconClass} fill-amber-200 text-slate-950 stroke-[2.2]`} />
          <Flame className="absolute -top-1 -right-1 w-3.5 h-3.5 text-amber-100 animate-pulse fill-amber-100" />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative shrink-0 flex items-center justify-center overflow-hidden rounded-xl ${currentSizeClass} ${className}`}>
      <img
        src="/icon.png"
        alt="شعار دواجن خيرات الرافدين"
        className={`w-full h-full object-cover rounded-xl shadow-inner transition-transform duration-300 hover:scale-105 ${imgClassName}`}
        onError={() => setHasError(true)}
        referrerPolicy="no-referrer"
      />
    </div>
  );
};
