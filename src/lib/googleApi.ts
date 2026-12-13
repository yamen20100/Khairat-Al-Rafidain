import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase";
import { EggSortingData, DailyJointData, FeedInventoryData } from "../types";
import { retryManager } from "../services/RetryManager";

// Google Auth Provider with scopes
const provider = new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/spreadsheets");
provider.addScope("https://www.googleapis.com/auth/drive.file");
provider.setCustomParameters({ prompt: "select_account" });

let isSigningIn = false;
let cachedAccessToken: string | null = typeof window !== "undefined" ? localStorage.getItem("kf_google_access_token") : null;

// Initialize real Firebase Google Auth state listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  // Check redirect result first (if returning from Google redirect)
  getRedirectResult(auth)
    .then((redirectResult) => {
      if (redirectResult) {
        const credential = GoogleAuthProvider.credentialFromResult(redirectResult);
        if (credential?.accessToken) {
          cachedAccessToken = credential.accessToken;
          try {
            localStorage.setItem("kf_google_access_token", cachedAccessToken);
          } catch (e) {}
          if (onAuthSuccess) onAuthSuccess(redirectResult.user, cachedAccessToken);
        }
      }
    })
    .catch((err) => {
      console.warn("Redirect login check failed:", err);
    });

  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      const activeToken = cachedAccessToken || localStorage.getItem("kf_google_access_token");
      if (activeToken) {
        cachedAccessToken = activeToken;
        if (onAuthSuccess) onAuthSuccess(user, activeToken);
      } else {
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      try {
        localStorage.removeItem("kf_google_access_token");
        localStorage.removeItem("kf_enterprise_user");
      } catch (e) {}
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Sign in with Google Popup
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    provider.setCustomParameters({ prompt: "select_account" });
    
    const result = await signInWithPopup(auth, provider);
    
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("لم يتم استلام رمز الوصول (OAuth Access Token) من غوغل. يرجى التأكد من اختيار الحساب والمنح الصلاحية.");
    }
    cachedAccessToken = credential.accessToken;
    try {
      localStorage.setItem("kf_google_access_token", cachedAccessToken);
    } catch (e) {}

    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/popup-blocked' || error.code === 'auth/cancelled-popup-request') {
      console.warn("Sign in popup was blocked or closed by user/browser.");
    } else {
      console.error("Sign in error:", error);
    }
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Sign in with Google Redirect (Bypasses popup blocker completely)
export const googleSignInWithRedirect = async (): Promise<void> => {
  isSigningIn = true;
  provider.setCustomParameters({ prompt: "select_account" });
  await signInWithRedirect(auth, provider);
};

// Sign out from Google
export const googleSignOut = async () => {
  try {
    await signOut(auth);
  } catch (e) {}
  cachedAccessToken = null;
  try {
    localStorage.removeItem("kf_google_access_token");
    localStorage.removeItem("kf_enterprise_user");
  } catch (e) {}
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setCustomAccessToken = (token: string) => {
  cachedAccessToken = token;
  try {
    localStorage.setItem("kf_google_access_token", token);
  } catch (e) {}
};

// Help helper for standard headers
const getHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});

// 1. Create a Google Spreadsheet with required sheets
export const createPoultrySpreadsheet = async (
  token: string,
  title: string
): Promise<{ spreadsheetId: string; sheets: { title: string; sheetId: number }[] }> => {
  if (!token || token === "local_bypass_token" || token.startsWith("local_")) {
    throw new Error("EXPIRED_OR_INVALID_GOOGLE_TOKEN: يرجى تسجيل الدخول المباشر بحساب Google حقيقي (وربط الحساب) لتوليد الجداول التفاعلية على Google Sheets، أو يمكنك استخدام خيار التحميل المباشر لملف Excel الملون على جهازك.");
  }

  return retryManager.executeWithRetry(async () => {
    const response = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
      method: "POST",
      headers: getHeaders(token),
      body: JSON.stringify({
        properties: {
          title: title,
        },
        sheets: [
          { properties: { title: "خلاصة الإحصائيات والتحليل", index: 0 } },
          { properties: { title: "فرز وتصنيف البيض", index: 1 } },
          { properties: { title: "التقرير اليومي المشترك", index: 2 } },
          { properties: { title: "سجل إنتاج ومخزون الأعلاف", index: 3 } },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      if (response.status === 401 || errorText.includes("UNAUTHENTICATED") || errorText.includes("invalid authentication credentials") || errorText.includes("Invalid Credentials")) {
        const err: any = new Error("EXPIRED_OR_INVALID_GOOGLE_TOKEN: انتهت صلاحية جلسة دخول غوغل (OAuth Access Token). يرجى الضغط على 'تسجيل الدخول وربط الحساب عبر Google' بالأعلى لتجديد الرمز، أو تحميل ملف Excel الملون مباشرة على جهازك.");
        err.statusCode = 401;
        throw err;
      }
      let parsedMsg = "فشل إنشاء ملف Google Sheets الجديد";
      try {
        const errObj = JSON.parse(errorText);
        parsedMsg = errObj.error?.message || parsedMsg;
      } catch (e) {}
      const err: any = new Error(parsedMsg);
      err.statusCode = response.status;
      throw err;
    }

    const data = await response.json();
    const sheets = data.sheets.map((s: any) => ({
      title: s.properties.title,
      sheetId: s.properties.sheetId,
    }));

    return {
      spreadsheetId: data.spreadsheetId,
      sheets,
    };
  }, 3, 1000);
};

// 2. Format sheets right-to-left and basic widths
export const formatSheetsRTLAndGrid = async (
  token: string,
  spreadsheetId: string,
  sheets: { title: string; sheetId: number }[]
) => {
  const requests = sheets.flatMap((sheet) => {
    const isFeedLog = sheet.title.includes("الأعلاف");
    const isSummary = sheet.title.includes("خلاصة");

    return [
      // 1. Set Right To Left
      {
        updateSheetProperties: {
          properties: {
            sheetId: sheet.sheetId,
            rightToLeft: true,
            gridProperties: {
              showGridLines: true,
            },
          },
          fields: "rightToLeft,gridProperties.showGridLines",
        },
      },
      // 2. Adjust column sizes
      {
        updateDimensionProperties: {
          range: {
            sheetId: sheet.sheetId,
            dimension: "COLUMNS",
            startIndex: 0,
            endIndex: isFeedLog ? 15 : (isSummary ? 8 : 10),
          },
          properties: {
            pixelSize: isFeedLog ? 95 : 120,
          },
          fields: "pixelSize",
        },
      },
    ];
  });

  return retryManager.executeWithRetry(async () => {
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: "POST",
      headers: getHeaders(token),
      body: JSON.stringify({ requests }),
    });

    if (!response.ok) {
      console.error("Failed to apply formatting", await response.text());
      const err: any = new Error(`Format sheets batchUpdate error ${response.status}`);
      err.statusCode = response.status;
      throw err;
    }
  }, 3, 1000).catch((e) => {
    console.warn("formatSheetsRTLAndGrid retry limit reached:", e);
  });
};

// 3. Write data to the spreadsheet
export const populateSpreadsheetData = async (
  token: string,
  spreadsheetId: string,
  sheets: { title: string; sheetId: number }[],
  eggSorting: EggSortingData,
  joint1: DailyJointData,
  joint2: DailyJointData,
  feedInv: FeedInventoryData
) => {
  const dataPayload: any[] = [];

  // --- SHEET 1: خلاصة الإحصائيات والتحليل ---
  const summaryValues: any[][] = [
    ["لوحة التحليل والملخص التنفيذي - دواجن خيرات الرافدين", "", "", "", "", "", ""],
    ["تاريخ التحديث:", eggSorting.date, "", "", "حالة المشروع اليوم:", "نشط ومستقر", ""],
    [],
    ["الخلاصة الإجمالية لليوم", "", "", "", "", "", ""],
    ["المؤشر / البيان", "القاعة 1", "القاعة 2", "المجموع الموحد", "نسبة المشاركة", "الحالة والتقييم", ""],
    [
      "إجمالي الإنتاج الكلي (بيضة)",
      joint1.eggTotal,
      joint2.eggTotal,
      joint1.eggTotal + joint2.eggTotal,
      "100%",
      joint1.eggTotal + joint2.eggTotal > 12000 ? "إنتاجية ممتازة" : "إنتاجية طبيعية",
    ],
    [
      "البيض الأحمر الممتاز",
      joint1.eggRed,
      joint2.eggRed,
      joint1.eggRed + joint2.eggRed,
      `${Math.round(((joint1.eggRed + joint2.eggRed) / (joint1.eggTotal + joint2.eggTotal || 1)) * 100)}%`,
      "الرتبة الأولى",
    ],
    [
      "البيض التالف والكسر",
      joint1.eggBroken + joint1.eggDamaged,
      joint2.eggBroken + joint2.eggDamaged,
      joint1.eggBroken + joint1.eggDamaged + joint2.eggBroken + joint2.eggDamaged,
      `${((joint1.eggBroken + joint1.eggDamaged + joint2.eggBroken + joint2.eggDamaged) / (joint1.eggTotal + joint2.eggTotal || 1) * 100).toFixed(1)}%`,
      joint1.eggBroken + joint1.eggDamaged + joint2.eggBroken + joint2.eggDamaged > 400 ? "مرتفع نسبياً" : "ضمن الحدود المقبولة",
    ],
    [
      "الهلاكات (طائر)",
      joint1.deaths,
      joint2.deaths,
      joint1.deaths + joint2.deaths,
      "-",
      joint1.deaths + joint2.deaths > 30 ? "معدل يستدعي المتابعة" : "معدل طبيعي جداً",
    ],
    [
      "استهلاك العلف الكلي (كجم)",
      joint1.feedConsumed,
      joint2.feedConsumed,
      joint1.feedConsumed + joint2.feedConsumed,
      "-",
      "استهلاك متوازن",
    ],
    [
      "استهلاك المياه الكلي (لتر)",
      joint1.waterConsumed,
      joint2.waterConsumed,
      joint1.waterConsumed + joint2.waterConsumed,
      "-",
      "إمدادات مستقرة",
    ],
    [],
    ["الرصيد المتبقي لصوامع الأعلاف الموحد", "", "", "", "", "", ""],
    ["المادة الخام", "الرصيد الأولي المقدر", "إجمالي المستهلك الفعلي للشهر", "الرصيد المتبقي المتاح", "تنبيه المخزون والنفاد", "", ""],
  ];

  // Calculate feed totals
  const totalCornUsed = feedInv.usages.reduce((sum, u) => sum + u.corn, 0);
  const totalSoyaUsed = feedInv.usages.reduce((sum, u) => sum + u.soya, 0);
  const totalLimestoneUsed = feedInv.usages.reduce((sum, u) => sum + (u.limestone || 0), 0);
  const remCorn = feedInv.siloCornInitial - totalCornUsed;
  const remSoya = feedInv.siloSoyaInitial - totalSoyaUsed;
  const siloLimestoneInitial = feedInv.siloLimestoneInitial !== undefined ? feedInv.siloLimestoneInitial : 15000;
  const remLimestone = siloLimestoneInitial - totalLimestoneUsed;

  summaryValues.push([
    "ذرة صفراء (Corn)",
    feedInv.siloCornInitial,
    totalCornUsed,
    remCorn,
    remCorn < 15000 ? "تحذير: المخزون منخفض!" : "مستقر",
  ]);
  summaryValues.push([
    "كسب صويا (Soya)",
    feedInv.siloSoyaInitial,
    totalSoyaUsed,
    remSoya,
    remSoya < 10000 ? "تحذير: المخزون منخفض!" : "مستقر",
  ]);
  summaryValues.push([
    "كلس (حجر) (Limestone)",
    siloLimestoneInitial,
    totalLimestoneUsed,
    remLimestone,
    remLimestone < 3000 ? "تحذير: المخزون منخفض!" : "مستقر",
  ]);

  dataPayload.push({
    range: "'خلاصة الإحصائيات والتحليل'!A1",
    values: summaryValues,
  });

  // --- SHEET 2: فرز وتصنيف البيض ---
  const eggValues: any[][] = [
    ["سجل فرز وتصنيف البيض اليومي بالتفصيل حسب الطوابق", "", "", "", "", "", "", ""],
    ["التاريخ:", eggSorting.date, "", "", "", "", "", ""],
    [],
    ["🏢 فرز إنتاج القاعة الأولى (Hall 1)", "", "", "", "", "", "", ""],
    ["الطابق", "أحمر", "شاحب", "خشن", "كسر", "متسخ", "تالف", "الكلي"],
  ];

  eggSorting.hall1.forEach((row) => {
    const total = row.red + row.pale + row.rough + row.broken + row.dirty + row.damaged;
    eggValues.push([row.floor, row.red, row.pale, row.rough, row.broken, row.dirty, row.damaged, total]);
  });

  // Egg Hall 1 Sum
  const h1Totals = eggSorting.hall1.reduce(
    (acc, row) => {
      acc.red += row.red;
      acc.pale += row.pale;
      acc.rough += row.rough;
      acc.broken += row.broken;
      acc.dirty += row.dirty;
      acc.damaged += row.damaged;
      return acc;
    },
    { red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 }
  );
  const h1Grand = h1Totals.red + h1Totals.pale + h1Totals.rough + h1Totals.broken + h1Totals.dirty + h1Totals.damaged;
  eggValues.push(["المجموع", h1Totals.red, h1Totals.pale, h1Totals.rough, h1Totals.broken, h1Totals.dirty, h1Totals.damaged, h1Grand]);

  eggValues.push([]);
  eggValues.push(["🏢 فرز إنتاج القاعة الثانية (Hall 2)", "", "", "", "", "", "", ""]);
  eggValues.push(["الطابق", "أحمر", "شاحب", "خشن", "كسر", "متسخ", "تالف", "الكلي"]);

  eggSorting.hall2.forEach((row) => {
    const total = row.red + row.pale + row.rough + row.broken + row.dirty + row.damaged;
    eggValues.push([row.floor, row.red, row.pale, row.rough, row.broken, row.dirty, row.damaged, total]);
  });

  // Egg Hall 2 Sum
  const h2Totals = eggSorting.hall2.reduce(
    (acc, row) => {
      acc.red += row.red;
      acc.pale += row.pale;
      acc.rough += row.rough;
      acc.broken += row.broken;
      acc.dirty += row.dirty;
      acc.damaged += row.damaged;
      return acc;
    },
    { red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 }
  );
  const h2Grand = h2Totals.red + h2Totals.pale + h2Totals.rough + h2Totals.broken + h2Totals.dirty + h2Totals.damaged;
  eggValues.push(["المجموع", h2Totals.red, h2Totals.pale, h2Totals.rough, h2Totals.broken, h2Totals.dirty, h2Totals.damaged, h2Grand]);

  dataPayload.push({
    range: "'فرز وتصنيف البيض'!A1",
    values: eggValues,
  });

  // --- SHEET 3: التقرير اليومي المشترك ---
  const jointValues: any[][] = [
    ["التقرير المشترك لحركة القطيع والمدخلات والإنتاج والظروف البيئية", "", "", "", "", "", ""],
    ["التاريخ:", eggSorting.date, "", "", "", "", ""],
    [],
    ["البيان / المؤشر", "القاعة الأولى (Hall 1)", "القاعة الثانية (Hall 2)", "مجموع المشروع الموحد", "", "", ""],
    ["عمر القطيع بالأيام", joint1.ageDays, joint2.ageDays, "-", "", "", ""],
    ["عمر القطيع بالأسابيع", joint1.ageWeeks, joint2.ageWeeks, "-", "", "", ""],
    ["العدد بداية اليوم (طائر)", joint1.birdsStart, joint2.birdsStart, joint1.birdsStart + joint2.birdsStart, "", "", ""],
    ["الهلاكات والنفوق (طائر)", joint1.deaths, joint2.deaths, joint1.deaths + joint2.deaths, "", "", ""],
    ["العدد نهاية اليوم (طائر)", joint1.birdsEnd, joint2.birdsEnd, joint1.birdsEnd + joint2.birdsEnd, "", "", ""],
    ["نسبة النفوق اليومي (%)", `${((joint1.deaths / (joint1.birdsStart || 1)) * 100).toFixed(2)}%`, `${((joint2.deaths / (joint2.birdsStart || 1)) * 100).toFixed(2)}%`, `${(((joint1.deaths + joint2.deaths) / (joint1.birdsStart + joint2.birdsStart || 1)) * 100).toFixed(2)}%`, "", "", ""],
    ["العلف المستهلك (كجم)", joint1.feedConsumed, joint2.feedConsumed, joint1.feedConsumed + joint2.feedConsumed, "", "", ""],
    ["الماء المستهلك (طن)", joint1.waterConsumed, joint2.waterConsumed, joint1.waterConsumed + joint2.waterConsumed, "", "", ""],
    ["الحرارة العظمى (°م)", joint1.tempMax, joint2.tempMax, "-", "", "", ""],
    ["الحرارة الصغرى (°م)", joint1.tempMin, joint2.tempMin, "-", "", "", ""],
    ["الرطوبة (%)", joint1.humidity, joint2.humidity, "-", "", "", ""],
    ["الإنتاج الإجمالي الكلي (بيضة)", joint1.eggTotal, joint2.eggTotal, joint1.eggTotal + joint2.eggTotal, "", "", ""],
    ["معدل استهلاك العلف لكل بيضة (جرام)", `${Math.round((joint1.feedConsumed * 1000) / (joint1.eggTotal || 1))}`, `${Math.round((joint2.feedConsumed * 1000) / (joint2.eggTotal || 1))}`, `${Math.round(((joint1.feedConsumed + joint2.feedConsumed) * 1000) / (joint1.eggTotal + joint2.eggTotal || 1))}`, "", "", ""],
    ["ملاحظات القاعة الأولى:", joint1.notes || "لا يوجد", "", "", "", "", ""],
    ["ملاحظات القاعة الثانية:", joint2.notes || "لا يوجد", "", "", "", "", ""],
  ];

  dataPayload.push({
    range: "'التقرير اليومي المشترك'!A1",
    values: jointValues,
  });

  // --- SHEET 4: سجل إنتاج ومخزون الأعلاف ---
  const feedValues: any[][] = [
    ["سجل إنتاج ومخزون الأعلاف والمواد الخام لشهر: " + feedInv.monthName, "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["رصيد صومعة الذرة الأولي:", feedInv.siloCornInitial, "كجم", "", "رصيد صومعة كسب الصويا الأولي:", feedInv.siloSoyaInitial, "كجم", "", "رصيد الكلس الأولي المقدر:", siloLimestoneInitial, "كجم", "", "", ""],
    ["متبقي صومعة الذرة المتاح:", remCorn, "كجم", "", "متبقي صومعة كسب الصويا المتاح:", remSoya, "كجم", "", "متبقي الكلس المتاح:", remLimestone, "كجم", "", "", ""],
    [],
    [
      "اليوم",
      "ذرة صفراء",
      "كسب صويا",
      "نخالة",
      "زيت نباتي",
      "بريمكس",
      "كلس (حجر)",
      "بري اكتف",
      "بري كروث",
      "مضاد تسمم",
      "مضاد++",
      "لايسين",
      "سلكاج",
      "MCP",
    ],
  ];

  feedInv.usages.forEach((u) => {
    feedValues.push([
      u.day,
      u.corn,
      u.soya,
      u.bran,
      u.oil,
      u.premix,
      u.limestone,
      u.preActive,
      u.preGrowth,
      u.antiToxin,
      u.antiPlus,
      u.lysine,
      u.selCage,
      u.mcp,
    ]);
  });

  // Sums for columns
  const colTotals = feedInv.usages.reduce(
    (acc, u) => {
      acc.corn += u.corn;
      acc.soya += u.soya;
      acc.bran += u.bran;
      acc.oil += u.oil;
      acc.premix += u.premix;
      acc.limestone += u.limestone;
      acc.preActive += u.preActive;
      acc.preGrowth += u.preGrowth;
      acc.antiToxin += u.antiToxin;
      acc.antiPlus += u.antiPlus;
      acc.lysine += u.lysine;
      acc.selCage += u.selCage;
      acc.mcp += u.mcp;
      return acc;
    },
    {
      corn: 0,
      soya: 0,
      bran: 0,
      oil: 0,
      premix: 0,
      limestone: 0,
      preActive: 0,
      preGrowth: 0,
      antiToxin: 0,
      antiPlus: 0,
      lysine: 0,
      selCage: 0,
      mcp: 0,
    }
  );

  feedValues.push([
    "المجموع",
    colTotals.corn,
    colTotals.soya,
    colTotals.bran,
    colTotals.oil,
    colTotals.premix,
    colTotals.limestone,
    colTotals.preActive,
    colTotals.preGrowth,
    colTotals.antiToxin,
    colTotals.antiPlus,
    colTotals.lysine,
    colTotals.selCage,
    colTotals.mcp,
  ]);

  dataPayload.push({
    range: "'سجل إنتاج ومخزون الأعلاف'!A1",
    values: feedValues,
  });

  // Call the Google Sheets REST API values batch update with retryManager
  return retryManager.executeWithRetry(async () => {
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
      method: "POST",
      headers: getHeaders(token),
      body: JSON.stringify({
        valueInputOption: "USER_ENTERED",
        data: dataPayload,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const err: any = new Error(errorData.error?.message || "فشل مزامنة وتحديث قيم البيانات في Google Sheet");
      err.statusCode = response.status;
      throw err;
    }
  }, 3, 1000);
};

/**
 * Upload a colored Excel file (.xlsx) directly to Google Drive
 */
export const uploadExcelToDrive = async (
  token: string,
  filename: string,
  excelBuffer: ArrayBuffer
): Promise<{ fileId: string; webViewLink: string }> => {
  if (!token || token === "local_bypass_token" || token.startsWith("local_")) {
    throw new Error("EXPIRED_OR_INVALID_GOOGLE_TOKEN: يرجى تسجيل الدخول المباشر بحساب Google حقيقي (وربط الحساب) لرفع الملفات تلقائياً إلى Google Drive، أو يمكنك التحميل المباشر للملف على جهازك.");
  }

  const metadata = {
    name: filename,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };

  const boundary = "314159265358979323846";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadataPart = 
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify(metadata) +
    `\r\n`;

  const headerBlobBinary = new Blob([
    delimiter,
    metadataPart,
    `${delimiter}Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n`
  ]);

  const footerBlob = new Blob([closeDelimiter]);

  const requestBody = new Blob([headerBlobBinary, excelBuffer, footerBlob], {
    type: `multipart/related; boundary=${boundary}`,
  });

  return retryManager.executeWithRetry(async () => {
    const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: requestBody,
    });

    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401 || errorText.includes("UNAUTHENTICATED") || errorText.includes("invalid authentication credentials") || errorText.includes("Invalid Credentials")) {
        const err: any = new Error("EXPIRED_OR_INVALID_GOOGLE_TOKEN: انتهت صلاحية رمز الوصول لـ Google Drive (OAuth Token). يرجى الضغط على 'تسجيل الدخول وربط الحساب عبر Google' بالأعلى لتجديد الرمز، أو تحميل ملف Excel الملون مباشرة على جهازك.");
        err.statusCode = 401;
        throw err;
      }
      const err: any = new Error(`فشل رفع الملف لـ Google Drive: ${errorText}`);
      err.statusCode = response.status;
      throw err;
    }

    const data = await response.json();
    return {
      fileId: data.id,
      webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
    };
  }, 3, 1000);
};
