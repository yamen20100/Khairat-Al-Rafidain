import React from "react";

interface CustomTitlebarProps {
  onOpenDesktopDownload?: () => void;
  onOpenShortcuts?: () => void;
  setActiveTab?: (tab: string) => void;
  onQuickSave?: () => void;
}

export const CustomTitlebar: React.FC<CustomTitlebarProps> = () => {
  return null;
};
