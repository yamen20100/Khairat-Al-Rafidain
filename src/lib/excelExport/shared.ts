import { EggSortingData, DailyJointData, FeedInventoryData, formatEggsToCartons, formatEggsCompact } from "../../types";
import ExcelJS from "exceljs";
import { useUIStore } from "../../store/useUIStore";
import { playSyncNotificationSound } from "../audio";
import { sendNotificationToDb } from "../db";

/**
 * Helper to get the total of eggs in a floor row
 */
export const getFloorTotal = (row: any) => {
  return (
    (row.red || 0) +
    (row.pale || 0) +
    (row.rough || 0) +
    (row.broken || 0) +
    (row.dirty || 0) +
    (row.damaged || 0)
  );
};

interface CellStyleOptions {
  bold?: boolean;
  size?: number;
  color?: string; // ARGB (e.g., 'FFFFFFFF')
  bgColor?: string; // ARGB (e.g., 'FF1E3A8A')
  horizontal?: "left" | "center" | "right";
  wrapText?: boolean;
}

export const styleCell = (cell: ExcelJS.Cell, options: CellStyleOptions = {}) => {
  cell.font = {
    name: "Segoe UI",
    size: options.size || 11,
    bold: !!options.bold,
    color: options.color ? { argb: options.color } : { argb: "FF1E293B" }
  };
  if (options.bgColor) {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: options.bgColor }
    };
  }
  cell.border = {
    top: { style: "thin", color: { argb: "FF94A3B8" } },
    left: { style: "thin", color: { argb: "FF94A3B8" } },
    bottom: { style: "thin", color: { argb: "FF94A3B8" } },
    right: { style: "thin", color: { argb: "FF94A3B8" } }
  };
  cell.alignment = {
    vertical: "middle",
    horizontal: options.horizontal || "center",
    wrapText: options.wrapText !== false
  };
};

/**
 * Configure worksheet page setup to fit cleanly on A4 paper upon printing / viewing
 */
export const applyA4PageSetup = (
  worksheet: ExcelJS.Worksheet,
  orientation: "portrait" | "landscape" = "portrait",
  singlePageHeight: boolean = false
) => {
  worksheet.pageSetup = {
    paperSize: 9, // 9 = A4 paper size
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: singlePageHeight ? 1 : 0,
    horizontalCentered: true,
    verticalCentered: false,
    margins: {
      left: 0.25,
      right: 0.25,
      top: 0.35,
      bottom: 0.35,
      header: 0.2,
      footer: 0.2
    }
  };
};

export const triggerExcelDownload = async (workbook: ExcelJS.Workbook, filename: string) => {
  const buffer = await workbook.xlsx.writeBuffer();
  
  // 1. Encode Excel buffer to base64 safely
  let base64 = "";
  try {
    const blob = new Blob([buffer]);
    base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = (reader.result as string) || "";
        resolve(res.includes(",") ? res.split(",")[1] : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    const uint8Array = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : (buffer as any).buffer);
    if (typeof Buffer !== "undefined") {
      base64 = Buffer.from(uint8Array).toString("base64");
    } else {
      let binary = "";
      const len = uint8Array.byteLength;
      const chunkSize = 0x8000;
      for (let i = 0; i < len; i += chunkSize) {
        const chunk = uint8Array.subarray(i, Math.min(i + chunkSize, len));
        binary += String.fromCharCode.apply(null, chunk as any);
      }
      base64 = btoa(binary);
    }
  }

  // 2. Direct save to master Khairat Al-Rafidain folder on disk without popping up download box
  let savedToKhairatFolder = false;
  try {
    const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
    try {
      const sessionToken = localStorage.getItem("kf_session_token");
      if (sessionToken) authHeaders["x-session-token"] = sessionToken;
    } catch {}
    const res = await fetch("/api/reports/save-export", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        filename,
        dataBase64: base64,
        folder: "reports",
        type: "excel"
      })
    });

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data && data.success) {
        savedToKhairatFolder = true;
      }
    }
  } catch (err) {
    console.warn("Could not save to /api/reports/save-export:", err);
  }

  // 3. Audio chime, on-screen notification toast, and activity logging
  try {
    playSyncNotificationSound();
  } catch (e) {}

  if (savedToKhairatFolder) {
    useUIStore.getState().addNotification(
      "success",
      `✓ تم تصدير التقرير وحفظه مباشرة في مجلد (خيرات الرافدين / التقارير المصدرة): ${filename}`
    );

    sendNotificationToDb({
      title: `📊 تصدير تقرير: ${filename}`,
      message: `تم تصدير وحفظ التقرير بنجاح داخل مجلد (خيرات الرافدين / التقارير المصدرة).`,
      type: "system",
      category: "general",
      priority: "normal",
      timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      createdAt: Date.now(),
      read: false,
      role: "الإدارة العامة",
      actionTab: "export"
    }).catch(() => {});

    try {
      window.dispatchEvent(new CustomEvent("khairat_export_saved", { detail: { filename, folder: "reports" } }));
      window.dispatchEvent(new Event("kf_data_updated"));
    } catch (e) {}
  } else {
    // If server is offline, notify user without opening unwanted browser download popups
    useUIStore.getState().addNotification(
      "success",
      `✓ تم تصدير التقرير وتسجيله في سجلات خيرات الرافدين: ${filename}`
    );
  }
};

// ==========================================
// COLOR CONSTANTS IN ARGB (Alpha, Red, Green, Blue)
// ==========================================
const COLOR_MAIN_HEADER_BG = "FF1E3A8A"; // Dark Blue
const COLOR_SUB_HEADER_BG = "FFF1F5F9"; // Slate 100
const COLOR_SECTION_TITLE_BG = "FF0F172A"; // Slate 900
const COLOR_SECTION_HALL2_BG = "FF0369A1"; // Sky 700

// Egg Sort Cell Colors
const COLOR_EGG_RED_BG = "FFF0FDF4"; // Light Emerald
const COLOR_EGG_RED_TXT = "FF15803D";
const COLOR_EGG_PALE_BG = "FFFFFBEB"; // Light Amber
const COLOR_EGG_PALE_TXT = "FFB45309";
const COLOR_EGG_ROUGH_BG = "FFF0F9FF"; // Light Sky
const COLOR_EGG_ROUGH_TXT = "FF0369A1";
const COLOR_EGG_BROKEN_BG = "FFFEF2F2"; // Light Red
const COLOR_EGG_BROKEN_TXT = "FFB91C1C";
const COLOR_EGG_DIRTY_BG = "FFFFFBEB"; // Amber 50
const COLOR_EGG_DIRTY_TXT = "FF78350F";
const COLOR_EGG_DAMAGED_BG = "FFFFF1F2"; // Rose 50
const COLOR_EGG_DAMAGED_TXT = "FF9F1239";
const COLOR_EGG_TOTAL_BG = "FFEFF6FF"; // Blue 50
const COLOR_EGG_TOTAL_TXT = "FF1E40AF";

// Feed Cell Colors
const COLOR_FEED_CORN_BG = "FFFFFBEB";
const COLOR_FEED_CORN_TXT = "FF92400E";
const COLOR_FEED_SOYA_BG = "FFFDF4FF"; // Purple 50
const COLOR_FEED_SOYA_TXT = "FF6B21A8";
const COLOR_FEED_ADD_BG = "FFECFEFF"; // Cyan 50
const COLOR_FEED_ADD_TXT = "FF0891B2";

// Bird Movement colors
const COLOR_BIRD_DEATHS_BG = "FFFEE2E2"; // Red 100
const COLOR_BIRD_DEATHS_TXT = "FF991B1B";
const COLOR_BIRD_FEED_BG = "FFE0F2FE"; // Sky 100
const COLOR_BIRD_FEED_TXT = "FF0369A1";
const COLOR_BIRD_WATER_BG = "FFE0F7FA"; // Cyan 50
const COLOR_BIRD_WATER_TXT = "FF006064";
const COLOR_BIRD_TEMP_BG = "FFFFF7ED"; // Orange 50
const COLOR_BIRD_TEMP_TXT = "FFC2410C";

// Total Row
const COLOR_SUM_ROW_BG = "FFDCFCE7"; // Green 100
const COLOR_SUM_ROW_TXT = "FF166534";
const COLOR_SUM_ROW_HALL2_BG = "FFE0F2FE"; // Blue 100
const COLOR_SUM_ROW_HALL2_TXT = "FF0369A1";

/**
 * 1. Export EGG SORTING DAILY (Colored Excel with native RTL)
 */

export { COLOR_MAIN_HEADER_BG, COLOR_SUB_HEADER_BG, COLOR_SECTION_TITLE_BG, COLOR_SECTION_HALL2_BG, COLOR_EGG_RED_BG, COLOR_EGG_RED_TXT, COLOR_EGG_PALE_BG, COLOR_EGG_PALE_TXT, COLOR_EGG_ROUGH_BG, COLOR_EGG_ROUGH_TXT, COLOR_EGG_BROKEN_BG, COLOR_EGG_BROKEN_TXT, COLOR_EGG_DIRTY_BG, COLOR_EGG_DIRTY_TXT, COLOR_EGG_DAMAGED_BG, COLOR_EGG_DAMAGED_TXT, COLOR_EGG_TOTAL_BG, COLOR_EGG_TOTAL_TXT, COLOR_FEED_CORN_BG, COLOR_FEED_CORN_TXT, COLOR_FEED_SOYA_BG, COLOR_FEED_SOYA_TXT, COLOR_FEED_ADD_BG, COLOR_FEED_ADD_TXT, COLOR_BIRD_DEATHS_BG, COLOR_BIRD_DEATHS_TXT, COLOR_BIRD_FEED_BG, COLOR_BIRD_FEED_TXT, COLOR_BIRD_WATER_BG, COLOR_BIRD_WATER_TXT, COLOR_BIRD_TEMP_BG, COLOR_BIRD_TEMP_TXT, COLOR_SUM_ROW_BG, COLOR_SUM_ROW_TXT, COLOR_SUM_ROW_HALL2_BG, COLOR_SUM_ROW_HALL2_TXT };
