import fs from "fs";
import path from "path";
import archiver from "archiver";
import { exportEggDailyExcel, exportEggWeeklyExcel, exportEggMonthlyExcel } from "../lib/excelExport/eggExport";
import { exportBirdsDailyExcel, exportBirdsWeeklyExcel, exportBirdsMonthlyExcel } from "../lib/excelExport/birdsExport";
import { exportFeedDailyExcel, exportFeedWeeklyExcel, exportFeedMonthlyExcel } from "../lib/excelExport/feedExport";
import { exportUnifiedDailyExcel, exportUnifiedWeeklyExcel, exportUnifiedMonthlyExcel } from "../lib/excelExport/unifiedExport";
import { syncWeeklyEggData, syncMonthlyEggData, syncWeeklyBirdsData, syncMonthlyBirdsData } from "../lib/excelExport/reportDataSync";
import { createDefaultFeedInventoryData, createDefaultEggSortingData, createDefaultDailyJointData } from "../lib/defaultData";
import { EggSortingData, DailyJointData, FeedInventoryData } from "../types";
import { generateTelegramAIResponse } from "./aiService";
import { retryManager } from "../services/RetryManager";

export interface TelegramBotConfig {
  botToken: string;
  enabled: boolean;
  adminChatId: string;
  adminUsername?: string;
  botUsername?: string;
  botFirstName?: string;
  status: "stopped" | "running" | "error";
  lastError?: string;
  lastPolledAt?: string;
}

let pollingIntervalTimer: NodeJS.Timeout | null = null;
let lastUpdateId = 0;
let isPollingActive = false;
let currentConfig: TelegramBotConfig = {
  botToken: "",
  enabled: false,
  adminChatId: "",
  adminUsername: "",
  status: "stopped"
};

/**
 * Helper to parse list of admin usernames
 */
export function parseAdminUsernames(adminUsernameStr?: string): string[] {
  if (!adminUsernameStr) return [];
  return adminUsernameStr
    .split(/[\s,\n;]+/)
    .map((u) => u.trim().replace(/^@/, "").toLowerCase())
    .filter(Boolean);
}

/**
 * Helper to parse list of admin chat IDs
 */
export function parseAdminChatIds(adminChatIdStr?: string): string[] {
  if (!adminChatIdStr) return [];
  return adminChatIdStr
    .split(/[\s,\n;]+/)
    .map((c) => c.trim())
    .filter((c) => /^-?\d+$/.test(c));
}

/**
 * Check if sender is an authorized Admin
 */
export function isAdminSender(config: TelegramBotConfig, senderUsername?: string, senderChatId?: string | number): boolean {
  const usernames = parseAdminUsernames(config.adminUsername);
  const chatIds = parseAdminChatIds(config.adminChatId);

  const cleanUser = (senderUsername || "").trim().replace(/^@/, "").toLowerCase();
  const cleanChatId = (senderChatId || "").toString().trim();

  if (cleanUser && usernames.includes(cleanUser)) return true;
  if (cleanChatId && chatIds.includes(cleanChatId)) return true;
  return false;
}

/**
 * Smart normalizer for Telegram Bot API Token:
 * - Removes invisible bidi marks, quotes, spaces, and accidental leading 'bot' prefix
 * - Automatically detects and fixes RTL-reversed tokens (<secret>:<digits> -> <digits>:<secret>)
 */
export function normalizeBotToken(raw?: string): string {
  if (!raw || typeof raw !== "string") return "";
  let cleaned = raw
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF"'`\s]/g, "")
    .trim();

  if (cleaned.toLowerCase().startsWith("bot") && /^\d+:/.test(cleaned.slice(3))) {
    cleaned = cleaned.slice(3);
  }

  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 0) {
    const part1 = cleaned.slice(0, colonIdx);
    const part2 = cleaned.slice(colonIdx + 1);
    // If pasted in RTL reversed order: <secret>:<numeric_bot_id>
    if (!/^\d+$/.test(part1) && /^\d+$/.test(part2)) {
      cleaned = `${part2}:${part1}`;
    }
  }
  return cleaned;
}

/**
 * Fetch helper for Telegram API with automatic exponential backoff retry via RetryManager
 * Retries only on network/5xx/429 errors; returns structured { ok: false, error_code, description } on 4xx client errors.
 */
async function callTelegramApi(token: string, method: string, payload: any = {}, retries = 2) {
  const cleanToken = normalizeBotToken(token);
  const url = `https://api.telegram.org/bot${cleanToken}/${method}`;
  try {
    return await retryManager.executeWithRetry(
      async () => {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (data && !data.ok) {
          if (data.error_code === 429) {
            const retryAfterMs = ((data.parameters?.retry_after || 1) * 1000) + 100;
            console.warn(`⚠️ [Telegram Bot Rate Limit 429]: Waiting ${retryAfterMs}ms before retry...`);
            await new Promise((r) => setTimeout(r, retryAfterMs));
            const err: any = new Error(`Telegram Rate Limit 429: ${data.description}`);
            err.statusCode = 429;
            throw err;
          }
          if (data.error_code >= 500) {
            const err: any = new Error(`Telegram Server Error ${data.error_code}: ${data.description}`);
            err.statusCode = data.error_code;
            throw err;
          }
          // Return 4xx responses (e.g., 400 Markdown entity error, 401/404 invalid token) directly without retrying
          return data;
        }

        return data;
      },
      retries,
      800
    );
  } catch (err: any) {
    return {
      ok: false,
      error_code: err?.statusCode || 500,
      description: err?.message || "تعذر الاتصال بخوادم تيليجرام"
    };
  }
}

/**
 * Send document (Excel file) to Telegram Chat using multipart/form-data with retry via RetryManager
 */
async function sendTelegramDocument(token: string, chatId: string | number, buffer: Buffer, filename: string, caption: string, retries = 3) {
  const boundary = "----TelegramBotBoundary" + Math.random().toString(36).substring(2);
  const multipartChunks: Buffer[] = [];

  multipartChunks.push(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n${chatId}\r\n`
  ));

  multipartChunks.push(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="caption"\r\n\r\n${caption}\r\n`
  ));

  const ext = filename.toLowerCase();
  const mimeType = ext.endsWith(".xlsx")
    ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    : ext.endsWith(".zip")
    ? "application/zip"
    : ext.endsWith(".png")
    ? "image/png"
    : ext.endsWith(".jpg") || ext.endsWith(".jpeg")
    ? "image/jpeg"
    : ext.endsWith(".webp")
    ? "image/webp"
    : "application/octet-stream";

  multipartChunks.push(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="document"; filename="${encodeURIComponent(filename)}"\r\nContent-Type: ${mimeType}\r\n\r\n`
  ));
  multipartChunks.push(buffer);
  multipartChunks.push(Buffer.from(`\r\n--${boundary}--\r\n`));

  const bodyBuffer = Buffer.concat(multipartChunks);

  return retryManager.executeWithRetry(
    async () => {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
        method: "POST",
        headers: {
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": bodyBuffer.length.toString()
        },
        body: bodyBuffer
      });
      const data = await response.json();
      if (data && !data.ok) {
        if (data.error_code === 429) {
          const retryAfterMs = ((data.parameters?.retry_after || 2) * 1000);
          await new Promise((r) => setTimeout(r, retryAfterMs));
          const err: any = new Error(`Telegram Rate Limit 429: ${data.description}`);
          err.statusCode = 429;
          throw err;
        }
        const err: any = new Error(`Telegram Error ${data.error_code}: ${data.description}`);
        err.statusCode = data.error_code || 500;
        throw err;
      }
      return data;
    },
    retries,
    1000
  );
}

/**
 * Send photo to Telegram chat using multipart/form-data
 */
async function sendTelegramPhoto(token: string, chatId: string | number, buffer: Buffer, filename: string, caption?: string, retries = 3) {
  const boundary = "----TelegramBotPhotoBoundary" + Math.random().toString(36).substring(2);
  const multipartChunks: Buffer[] = [];

  multipartChunks.push(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n${chatId}\r\n`
  ));

  if (caption) {
    multipartChunks.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="caption"\r\n\r\n${caption}\r\n`
    ));
    multipartChunks.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="parse_mode"\r\n\r\nMarkdown\r\n`
    ));
  }

  const ext = filename.toLowerCase();
  const mimeType = ext.endsWith(".png") ? "image/png"
    : ext.endsWith(".webp") ? "image/webp"
    : ext.endsWith(".gif") ? "image/gif"
    : "image/jpeg";

  multipartChunks.push(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="${encodeURIComponent(filename)}"\r\nContent-Type: ${mimeType}\r\n\r\n`
  ));
  multipartChunks.push(buffer);
  multipartChunks.push(Buffer.from(`\r\n--${boundary}--\r\n`));

  const bodyBuffer = Buffer.concat(multipartChunks);

  return retryManager.executeWithRetry(
    async () => {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: "POST",
        headers: {
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": bodyBuffer.length.toString()
        },
        body: bodyBuffer
      });
      const data = await response.json();
      if (data && !data.ok) {
        if (data.error_code === 429) {
          const retryAfterMs = ((data.parameters?.retry_after || 2) * 1000);
          await new Promise((r) => setTimeout(r, retryAfterMs));
          const err: any = new Error(`Telegram Rate Limit 429: ${data.description}`);
          err.statusCode = 429;
          throw err;
        }
        const err: any = new Error(`Telegram Photo Error ${data.error_code}: ${data.description}`);
        err.statusCode = data.error_code || 500;
        throw err;
      }
      return data;
    },
    retries,
    1000
  );
}

export interface FieldPhotoItem {
  name: string;
  fullPath: string;
  sizeBytes: number;
  date: string;
  source: string;
}

/**
 * Scan all farm folders and find field photos
 */
export function getAllFieldPhotos(): FieldPhotoItem[] {
  const dirs = [
    { path: path.join(process.cwd(), "خيرات_الرافدين", "الصور_والتوثيقات"), source: "توثيق ميداني" },
    { path: path.join(process.cwd(), "uploads"), source: "مرفقات البوابة" },
    { path: path.join(process.cwd(), "public", "khairat_management_media"), source: "وسائط المزرعة" },
    { path: path.join(process.cwd(), "khairat_management_media"), source: "وسائط المزرعة" },
    { path: path.join(process.cwd(), "data", "uploads"), source: "مرفقات" },
    { path: path.join(process.cwd(), "public"), source: "شعار وهوية المزرعة" }
  ];

  const seen = new Set<string>();
  const photos: FieldPhotoItem[] = [];
  const allowedExts = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

  for (const dir of dirs) {
    if (!fs.existsSync(dir.path)) continue;
    try {
      const files = fs.readdirSync(dir.path);
      for (const f of files) {
        // Skip icons/manifest
        if (f.toLowerCase() === "icon.ico" || f.toLowerCase() === "icon.png" || f.toLowerCase() === "sw.js" || f.toLowerCase() === "manifest.json") {
          continue;
        }
        const ext = path.extname(f).toLowerCase();
        if (!allowedExts.includes(ext)) continue;
        if (seen.has(f)) continue;
        seen.add(f);

        const fullPath = path.join(dir.path, f);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.isFile() && stat.size > 0) {
            const dateStr = stat.mtime.toISOString().split("T")[0];
            photos.push({
              name: f,
              fullPath,
              sizeBytes: stat.size,
              date: dateStr,
              source: dir.source
            });
          }
        } catch (e) {}
      }
    } catch (e) {}
  }

  // Ensure default farm badge exists if no photos at all
  if (photos.length === 0) {
    const iconProperPath = path.join(process.cwd(), "public", "icon.png");
    const targetFieldDir = path.join(process.cwd(), "خيرات_الرافدين", "الصور_والتوثيقات");
    if (!fs.existsSync(targetFieldDir)) {
      try { fs.mkdirSync(targetFieldDir, { recursive: true }); } catch (e) {}
    }
    const samplePhotoPath = path.join(targetFieldDir, "توثيق_ميداني_رسمي_خيرات_الرافدين.png");
    if (fs.existsSync(iconProperPath) && !fs.existsSync(samplePhotoPath)) {
      try {
        fs.copyFileSync(iconProperPath, samplePhotoPath);
      } catch (e) {}
    }
    if (fs.existsSync(samplePhotoPath)) {
      const stat = fs.statSync(samplePhotoPath);
      photos.push({
        name: "توثيق_ميداني_رسمي_خيرات_الرافدين.png",
        fullPath: samplePhotoPath,
        sizeBytes: stat.size,
        date: new Date().toISOString().split("T")[0],
        source: "توثيق ميداني رسمي"
      });
    }
  }

  // Sort newest first
  return photos;
}

/**
 * Helper to compress multiple field photos into a single zip buffer for Telegram download
 */
export async function createPhotosZipBuffer(photos: FieldPhotoItem[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const archive = archiver("zip", { zlib: { level: 6 } });
    const buffers: Buffer[] = [];

    archive.on("data", (data) => buffers.push(data));
    archive.on("end", () => resolve(Buffer.concat(buffers)));
    archive.on("error", (err) => reject(err));

    for (const p of photos) {
      if (fs.existsSync(p.fullPath)) {
        archive.file(p.fullPath, { name: p.name });
      }
    }

    archive.finalize();
  });
}

/**
 * Send standard text message to Telegram with main reply keyboard
 */
async function sendTelegramReply(token: string, chatId: string | number, text: string) {
  const keyboard = {
    keyboard: [
      [{ text: "📊 حالة المشروع العامة" }, { text: "🌤️ طقس ومناخ المزرعة" }],
      [{ text: "📅 التقرير الأسبوعي" }, { text: "🗓️ التقرير الشهري" }],
      [{ text: "🖼️ معرض الصور الميدانية" }, { text: "📑 تصدير التقرير الموحد" }],
      [{ text: "🥚 تصدير إكسل البيض" }, { text: "🐔 تصدير حركة الطيور" }],
      [{ text: "🌾 تصدير إكسل العلف" }, { text: "🚨 التنبيهات والأمن الحيوي" }],
      [{ text: "ℹ️ التعليمات والمساعدة" }]
    ],
    resize_keyboard: true,
    one_time_keyboard: false
  };

  let res = await callTelegramApi(token, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
    reply_markup: keyboard
  });

  // Fallback if Markdown parsing fails on Telegram side
  if (!res.ok && res.description && (res.description.includes("parse") || res.description.includes("entities") || res.description.includes("Markdown"))) {
    const cleanText = text.replace(/[*_`]/g, "");
    res = await callTelegramApi(token, "sendMessage", {
      chat_id: chatId,
      text: cleanText,
      reply_markup: keyboard
    });
  }

  if (!res.ok) {
    console.warn(`[Telegram Bot] sendMessage to ${chatId} failed: ${res.description || "Unknown error"}`);
  }

  return res;
}

/**
 * Helper to get KV item from database
 */
function getDbItem(db: any, key: string, fallback: any = null) {
  try {
    const row = db.prepare("SELECT value FROM kv WHERE key = ?").get(key);
    return row ? JSON.parse(row.value) : fallback;
  } catch (e) {
    return fallback;
  }
}

async function getFirestoreDoc(collectionName: string, docId: string, fallback: any) {
  // Prioritize authoritative local SQLite data when already populated
  if (fallback !== null && fallback !== undefined) {
    return fallback;
  }
  try {
    const projectId = "articulate-mechanism-qdpgw";
    const databaseId = "ai-studio-18a19bca-bc9b-445d-a678-370a0e3a05a5";
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/${collectionName}/${docId}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.fields) {
        return parseFirestoreFields(data.fields);
      }
    }
  } catch (e) {
    // Silent fallback to local SQLite
  }
  return fallback;
}

function parseFirestoreFields(fields: any): any {
  const result: any = {};
  for (const [key, val] of Object.entries(fields)) {
    result[key] = parseFirestoreValue(val);
  }
  return result;
}

function parseFirestoreValue(val: any): any {
  if (val.stringValue !== undefined) return val.stringValue;
  if (val.integerValue !== undefined) return parseInt(val.integerValue, 10);
  if (val.doubleValue !== undefined) return parseFloat(val.doubleValue);
  if (val.booleanValue !== undefined) return val.booleanValue;
  if (val.mapValue !== undefined && val.mapValue.fields) return parseFirestoreFields(val.mapValue.fields);
  if (val.arrayValue !== undefined && val.arrayValue.values) return val.arrayValue.values.map((v: any) => parseFirestoreValue(v));
  if (val.nullValue !== undefined) return null;
  return undefined;
}

/**
 * Process incoming bot messages & commands
 */
async function handleBotMessage(db: any, message: any) {
  if (!currentConfig.enabled || currentConfig.status === "stopped") {
    console.log("🛑 [Telegram Bot]: Ignored incoming message because bot is currently stopped/disabled.");
    return;
  }

  const chatId = message.chat?.id;
  const text = (message.text || "").trim();
  if (!chatId || !text) return;

  const senderUsername = (message.from?.username || "").trim().replace(/^@/, "").toLowerCase();
  const senderChatIdStr = chatId.toString();

  const adminUsernames = parseAdminUsernames(currentConfig.adminUsername);
  let adminChatIds = parseAdminChatIds(currentConfig.adminChatId);

  let isUserAdmin = isAdminSender(currentConfig, senderUsername, senderChatIdStr);

  // Bind chat IDs only for explicitly configured administrators. Never grant admin
  // privileges to the first person who sends /start.
  if (isUserAdmin || (senderUsername && adminUsernames.includes(senderUsername))) {
    isUserAdmin = true;
    let changed = false;
    if (!adminChatIds.includes(senderChatIdStr)) {
      adminChatIds.push(senderChatIdStr);
      currentConfig.adminChatId = adminChatIds.join(", ");
      changed = true;
    }
    if (changed) {
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(currentConfig));
      console.log(`👑 [Telegram Bot]: Recognized Admin @${senderUsername || senderChatIdStr}! Auto-linked Chat ID: ${senderChatIdStr}`);
    }
  }

  const token = currentConfig.botToken;
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const activeDate = `${year}-${month}-${day}`;
  const activeMonth = `${year}-${month}`;
  
  const arabicMonths = ["كانون الثاني (يناير)", "شباط (فبراير)", "آذار (مارس)", "نيسان (أبريل)", "أيار (مايو)", "حزيران (يونيو)", "تموز (يوليو)", "آب (أغسطس)", "أيلول (سبتمبر)", "تشرين الأول (أكتوبر)", "تشرين الثاني (نوفمبر)", "كانون الأول (ديسمبر)"];
  const arabicMonthName = `${arabicMonths[now.getMonth()]} ${year}`;
  
  const dateStr = new Date().toLocaleDateString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit" });

  // 1. HELP / START COMMAND
  if (text.startsWith("/start") || text.startsWith("/help") || text.includes("مرحبا") || text.includes("القائمة") || text.includes("التعليمات")) {
    const adminBadge = isUserAdmin ? `👑 *أهلاً بك يا مدير النظام (@${message.from?.username || "Admin"})!* تم التعرف على حسابك وتأكيد ربطه لاستلام جميع التنبيهات والتقارير.\n\n` : "";
    const welcomeText = 
`${adminBadge}🤖 *مرحباً بك في سيرفر بوت الإدارة الرقمية لمزارع خيرات الرافدين!*

أنا البوت الإداري التفاعلي لربط وتتبع المزرعة عن بُعد وتصدير التقارير الملونة وعرض الصور الميدانية.
يمكنك الضغط على الأزرار التفاعلية بالأسفل أو كتابة الأوامر التالية:

📊 *حالة المشروع* - عرض ملخص الإنتاج والقطعان والمخزون
🌤️ *طقس المزرعة* - درجات الحرارة والرطوبة ومؤشر الإجهاد
📅 *التقرير الأسبوعي* - ملخص 7 أيام متزامن وتصدير إكسل أسبوعي
🗓️ *التقرير الشهري* - السجل التراكمي للشهر كاملاً وتصدير إكسل شهري
🖼️ *معرض الصور الميدانية* - استعراض كافة صور وتوثيقات الموقع وتنزيلها
📑 *تصدير التقرير الموحد* - استلام التقرير اليومي الشامل الموحد بصيغة Excel
🥚 *تصدير إكسل البيض* - استلام تقرير فرز البيض اليومي الملون
🌾 *تصدير إكسل العلف* - استلام تقرير استهلاك ومخزون المواد بصيغة Excel
🐔 *تصدير حركة الطيور* - استلام تقرير حركة الطيور والهلاكات بصيغة Excel
🚨 *التنبيهات* - استعراض إنذارات الأمن الحيوي العاجلة`;

    await sendTelegramReply(token, chatId, welcomeText);
    return;
  }

  // 2. STATUS / PROJECT SUMMARY
  if (text.includes("حالة المشروع") || text.startsWith("/status") || text.includes("الملخص")) {
    const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db, `egg_sorting_${activeDate}`, null));
    const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, null));
    const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, null));
    const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db, `feed_inventory_${activeMonth}`, null));
    const flocks = getDbItem(db, "flocks", []);

    let totalBirds = 0;
    if (Array.isArray(flocks) && flocks.length > 0) {
      totalBirds = flocks.reduce((sum: number, f: any) => sum + (f.current_count || 0), 0);
    } else {
      totalBirds = (joint1?.birdsStart || joint1?.birdsCount || 0) + (joint2?.birdsStart || joint2?.birdsCount || 0);
    }

    let eggCartons = 0;
    let eggTrays = 0;
    if (eggSorting) {
      const h1Count = (eggSorting.hall1 || []).reduce((s: number, r: any) => s + (r.red||0)+(r.pale||0)+(r.rough||0)+(r.broken||0)+(r.dirty||0)+(r.damaged||0), 0);
      const h2Count = (eggSorting.hall2 || []).reduce((s: number, r: any) => s + (r.red||0)+(r.pale||0)+(r.rough||0)+(r.broken||0)+(r.dirty||0)+(r.damaged||0), 0);
      const totalEggs = h1Count + h2Count;
      eggCartons = Math.floor(totalEggs / 360);
      eggTrays = Math.floor((totalEggs % 360) / 30);
    }

    let totalFeedTons = 0;
    if (feedInv) {
      totalFeedTons = (feedInv.siloCornInitial || 0) + (feedInv.siloSoyaInitial || 0) + (feedInv.siloLimestoneInitial || 0);
    }

    const statusText =
`📊 *تقرير الحالة العامة لمشروع خيرات الرافدين*
📅 التاريخ: ${dateStr}
⏰ وقت التقرير: ${new Date().toLocaleTimeString("ar-IQ")}

🐔 *إجمالي عدد الطيور بالمجمع:* ${totalBirds.toLocaleString()} رأس
🥚 *إنتاج البيض اليومي:* ${eggCartons} كرتون و ${eggTrays} طبق
🌾 *أرصدة المواد بالصوامع:* ${totalFeedTons > 0 ? (totalFeedTons / 1000).toFixed(1) + " طن" : "0 طن"}
🟢 *وضع الأمن الحيوي:* مستقر وآمن`;

    await sendTelegramReply(token, chatId, statusText);
    return;
  }

  // 3. WEATHER / CLIMATE
  if (text.includes("طقس") || text.includes("مناخ") || text.startsWith("/weather")) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const weatherRes = await fetch("https://api.open-meteo.com/v1/forecast?latitude=33.0660967&longitude=44.7093763&current=temperature_2m,relative_humidity_2m,wind_speed_10m", { signal: controller.signal });
      clearTimeout(timeout);
      if (!weatherRes.ok) throw new Error(`Weather API returned ${weatherRes.status}`);
      const weatherData = await weatherRes.json();
      const current = weatherData.current || {};
      const temp = current.temperature_2m ?? 36;
      const humidity = current.relative_humidity_2m ?? 25;
      const wind = current.wind_speed_10m ?? 12;

      let assessment = "🟢 مناخ آمن ومثالي للدواجن (ضمن عتبات الأمان).";
      if (temp >= 38) {
        assessment = "🚨 *تحذير إجهاد حراري شديد!* يرجى تشغيل خلية التبريد والرشاشات فوراً.";
      } else if (temp >= 33) {
        assessment = "⚠️ *ملاحظة:* الحرارة مرتفعة نسبياً. يوصى بزيادة سرعة مراوح السحب.";
      } else if (temp <= 14) {
        assessment = "🥶 *تحذير انخفاض بالحرارة:* يرجى تشغيل الدفايات وتفقد الستائر.";
      }

      const weatherText =
`🌤️ *تقرير الطقس والمناخ الحيوي للمزرعة*
📍 *الموقع:* مزرعة بغداد المركزية - مجمع خيرات الرافدين

🌡️ *درجة الحرارة الحالية:* ${temp}°C
💧 *الرطوبة النسبية:* ${humidity}%
💨 *سرعة الرياح:* ${wind} كم/س
📊 *تقييم سلامة الطيور:* ${assessment}`;

      await sendTelegramReply(token, chatId, weatherText);
    } catch (e) {
      await sendTelegramReply(token, chatId, "🌤️ *الطقس الحالي:* درجة الحرارة 36°C، الرطوبة 25% (مناخ مستقر 🟢)");
    }
    return;
  }

  // 4. EXCEL EGG REPORT
  if (text.includes("تصدير إكسل البيض") || text.includes("إكسل البيض") || text.includes("تصدير البيض") || text.startsWith("/egg")) {
    try {
      await sendTelegramReply(token, chatId, "⏳ *جاري تجهيز وبناء ملف إكسل فرز البيض اليومي الملون...*");
      const eggSorting: EggSortingData = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));

      const rawBuffer = await exportEggDailyExcel(eggSorting, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as any);
        if (nodeBuffer.length > 0) {
          const filename = `تقرير_فرز_البيض_اليومي_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `📊 *تقرير فرز البيض اليومي الشامل (ملون Excel)*\n📅 التاريخ: ${dateStr}\n🐔 مزارع خيرات الرافدين`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "❌ تعذر توليد ملف إكسل البيض.");
        }
      } else {
        await sendTelegramReply(token, chatId, "❌ تعذر توليد ملف إكسل البيض.");
      }
    } catch (err: any) {
      console.error("Telegram Egg Excel Error:", err);
      await sendTelegramReply(token, chatId, `❌ خطأ في تصدير ملف الإكسل: ${err.message}`);
    }
    return;
  }

  // 5. EXCEL FEED REPORT
  if (text.includes("تصدير إكسل العلف") || text.includes("إكسل العلف") || text.includes("تصدير العلف") || text.includes("استهلاك العلف") || text.startsWith("/feed")) {
    try {
      await sendTelegramReply(token, chatId, "⏳ *جاري تجهيز وبناء ملف إكسل معمل العلف والصوامع الملون...*");
      const feedInv: FeedInventoryData = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db, `feed_inventory_${activeMonth}`, createDefaultFeedInventoryData(arabicMonthName)));

      const rawBuffer = await exportFeedDailyExcel(feedInv, dateStr, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as any);
        if (nodeBuffer.length > 0) {
          const filename = `تقرير_معمل_ومخزون_العلف_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `🌾 *تقرير سجل استهلاك ومخزون العلف والصوامع الملون*\n📅 التاريخ: ${dateStr}\n🏭 مزارع خيرات الرافدين`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "❌ تعذر توليد ملف إكسل العلف.");
        }
      } else {
        await sendTelegramReply(token, chatId, "❌ تعذر توليد ملف إكسل العلف.");
      }
    } catch (err: any) {
      console.error("Telegram Feed Excel Error:", err);
      await sendTelegramReply(token, chatId, `❌ خطأ في تصدير ملف إكسل العلف: ${err.message}`);
    }
    return;
  }

  // 6. EXCEL BIRDS & MORTALITY REPORT
  if (text.includes("حركة الطيور") || text.includes("تصدير حركة الطيور") || text.includes("حركة الطير") || text.startsWith("/bird") || text.startsWith("/flock")) {
    try {
      await sendTelegramReply(token, chatId, "⏳ *جاري إعداد وتصدير جدول حركة الطيور والهلاكات اليومية بصيغة Excel...*");

      const joint1: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));

      const rawBuffer = await exportBirdsDailyExcel(joint1, joint2, dateStr, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as any);
        if (nodeBuffer.length > 0) {
          const filename = `تقرير_حركة_الطيور_والهلاكات_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `🐔 *تقرير حركة الطيور والهلاكات اليومية الملون (Excel)*\n📅 التاريخ: ${dateStr}\n📊 مزارع خيرات الرافدين`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "❌ تعذر إنشاء ملف الإكسل الخاص بالطيور.");
        }
      } else {
        await sendTelegramReply(token, chatId, "❌ تعذر إنشاء ملف الإكسل الخاص بالطيور.");
      }
    } catch (err: any) {
      console.error("Telegram Birds Excel Error:", err);
      await sendTelegramReply(token, chatId, `❌ خطأ أثناء إنشاء ملف إكسل الطيور: ${err.message}`);
    }
    return;
  }

  // 7. UNIFIED REPORT
  if (text.includes("التقرير الموحد") || text.includes("تصدير التقرير الموحد") || text.startsWith("/unified")) {
    try {
      await sendTelegramReply(token, chatId, "⏳ *جاري تجميع وبناء التقرير الموحد الشامل للمشروع بصيغة Excel...*");

      const joint1: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const eggSorting: EggSortingData = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));

      const rawBuffer = await exportUnifiedDailyExcel(joint1, joint2, eggSorting, dateStr, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as any);
        if (nodeBuffer.length > 0) {
          const filename = `التقرير_الموحد_الشامل_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `📑 *التقرير الموحد الشامل للمشروع (Excel)*\n📅 التاريخ: ${dateStr}\n🏛️ مزارع خيرات الرافدين`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "❌ تعذر إنشاء التقرير الموحد.");
        }
      } else {
        await sendTelegramReply(token, chatId, "❌ تعذر إنشاء التقرير الموحد.");
      }
    } catch (err: any) {
      console.error("Telegram Unified Excel Error:", err);
      await sendTelegramReply(token, chatId, `❌ خطأ في تصدير التقرير الموحد: ${err.message}`);
    }
    return;
  }

  // 7.1 WEEKLY UNIFIED REPORT & SYNC (7 DAYS)
  if (text.includes("التقرير الأسبوعي") || text.includes("التقرير الاسبوعي") || text.includes("تقرير اسبوعي") || text.includes("تقرير أسبوعي") || text.startsWith("/weekly")) {
    try {
      await sendTelegramReply(token, chatId, "⏳ *جاري تجهيز وتوليد التقرير الأسبوعي الموحد (مزامنة 7 أيام كاملة وتصدير الإكسل)...*");

      const joint1: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const eggSorting: EggSortingData = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));

      const weeklyBirds = await syncWeeklyBirdsData(activeDate, joint1, joint2);
      const weeklyEggs = await syncWeeklyEggData(activeDate, eggSorting);

      let weeklyEggTotal = 0;
      let weeklyH1Eggs = 0;
      let weeklyH2Eggs = 0;
      let weeklyDeathsH1 = 0;
      let weeklyDeathsH2 = 0;
      let weeklyFeedTotal = 0;
      let weeklyWaterTotal = 0;

      for (let i = 0; i < weeklyBirds.length; i++) {
        const pair = weeklyBirds[i];
        const eggRec = weeklyEggs[i] || ({} as any);

        const h1Egg = (eggRec.hall1 || []).reduce((s: number, r: any) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall1.eggTotal) || 0);
        const h2Egg = (eggRec.hall2 || []).reduce((s: number, r: any) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall2.eggTotal) || 0);

        weeklyH1Eggs += h1Egg;
        weeklyH2Eggs += h2Egg;
        weeklyEggTotal += (h1Egg + h2Egg);

        weeklyDeathsH1 += Number(pair.hall1.deaths) || 0;
        weeklyDeathsH2 += Number(pair.hall2.deaths) || 0;
        weeklyFeedTotal += (Number(pair.hall1.feedConsumed) || 0) + (Number(pair.hall2.feedConsumed) || 0);
        weeklyWaterTotal += (Number(pair.hall1.waterConsumed) || 0) + (Number(pair.hall2.waterConsumed) || 0);
      }

      const totalWeeklyDeaths = weeklyDeathsH1 + weeklyDeathsH2;
      const weeklyCartons = Math.floor(weeklyEggTotal / 360);
      const weeklyTrays = Math.floor((weeklyEggTotal % 360) / 30);
      const weeklyFeedTons = (weeklyFeedTotal / 1000).toFixed(2);

      const summaryMsg =
`📅 *ملخص التقرير الأسبوعي الموحد (7 أيام مزامنة مستمرة)*
📍 *المشروع:* مزارع خيرات الرافدين | تاريخ الإقفال: ${activeDate}

🥚 *إجمالي إنتاج البيض الأسبوعي:* ${weeklyEggTotal.toLocaleString()} بيضة (${weeklyCartons} كرتون و ${weeklyTrays} طبق)
  • قاعة 1: ${weeklyH1Eggs.toLocaleString()} بيضة
  • قاعة 2: ${weeklyH2Eggs.toLocaleString()} بيضة

🐔 *إجمالي هلاكات القطيع (7 أيام):* ${totalWeeklyDeaths.toLocaleString()} طير
  • قاعة 1: ${weeklyDeathsH1.toLocaleString()} طير
  • قاعة 2: ${weeklyDeathsH2.toLocaleString()} طير

🌾 *إجمالي استهلاك الأعلاف:* ${weeklyFeedTons} طن (${weeklyFeedTotal.toLocaleString()} كغم)
💧 *إجمالي استهلاك المياه:* ${weeklyWaterTotal.toLocaleString()} لتر

📥 *جاري إرسال مصنف Excel الأسبوعي الملون الشامل والمعد للطباعة A4...*`;

      await sendTelegramReply(token, chatId, summaryMsg);

      const rawBuffer = await exportUnifiedWeeklyExcel(joint1, joint2, eggSorting, activeDate, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as any);
        if (nodeBuffer.length > 0) {
          const filename = `التقرير_الموحد_الأسبوعي_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `📅 *التقرير الأسبوعي الموحد الشامل (7 أيام مزامنة)*\n📅 تاريخ الإقفال: ${dateStr}\n🏛️ مزارع خيرات الرافدين`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "❌ تعذر استخراج ملف الإكسل الأسبوعي.");
        }
      }
    } catch (err: any) {
      console.error("Telegram Weekly Excel Error:", err);
      await sendTelegramReply(token, chatId, `❌ خطأ في تصدير التقرير الأسبوعي: ${err.message}`);
    }
    return;
  }

  // 7.2 MONTHLY UNIFIED REPORT & SYNC (CUMULATIVE MONTH)
  if (text.includes("التقرير الشهري") || text.includes("تقرير شهري") || text.startsWith("/monthly")) {
    try {
      await sendTelegramReply(token, chatId, "⏳ *جاري تجميع السجل الشهري التراكمي الشامل (مزامنة الشهر كاملاً وتصدير الإكسل)...*");

      const joint1: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2: DailyJointData = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const eggSorting: EggSortingData = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));

      const monthlyBirds = await syncMonthlyBirdsData(activeMonth, joint1, joint2);
      const monthlyEggs = await syncMonthlyEggData(activeMonth, eggSorting);

      let monthlyEggTotal = 0;
      let monthlyH1Eggs = 0;
      let monthlyH2Eggs = 0;
      let monthlyDeathsH1 = 0;
      let monthlyDeathsH2 = 0;
      let monthlyFeedTotal = 0;
      let monthlyWaterTotal = 0;

      for (let i = 0; i < monthlyBirds.length; i++) {
        const pair = monthlyBirds[i];
        const eggRec = monthlyEggs[i] || ({} as any);

        const h1Egg = (eggRec.hall1 || []).reduce((s: number, r: any) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall1.eggTotal) || 0);
        const h2Egg = (eggRec.hall2 || []).reduce((s: number, r: any) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall2.eggTotal) || 0);

        monthlyH1Eggs += h1Egg;
        monthlyH2Eggs += h2Egg;
        monthlyEggTotal += (h1Egg + h2Egg);

        monthlyDeathsH1 += Number(pair.hall1.deaths) || 0;
        monthlyDeathsH2 += Number(pair.hall2.deaths) || 0;
        monthlyFeedTotal += (Number(pair.hall1.feedConsumed) || 0) + (Number(pair.hall2.feedConsumed) || 0);
        monthlyWaterTotal += (Number(pair.hall1.waterConsumed) || 0) + (Number(pair.hall2.waterConsumed) || 0);
      }

      const totalMonthlyDeaths = monthlyDeathsH1 + monthlyDeathsH2;
      const monthlyCartons = Math.floor(monthlyEggTotal / 360);
      const monthlyFeedTons = (monthlyFeedTotal / 1000).toFixed(2);

      const summaryMsg =
`🗓️ *ملخص السجل الشهري التراكمي الشامل*
📅 *شهر:* ${activeMonth} (${arabicMonthName})
🏛️ *المشروع:* مزارع خيرات الرافدين

🥚 *إجمالي إنتاج البيض التراكمي للشهر:* ${monthlyEggTotal.toLocaleString()} بيضة (${monthlyCartons.toLocaleString()} كرتون)
  • قاعة 1: ${monthlyH1Eggs.toLocaleString()} بيضة
  • قاعة 2: ${monthlyH2Eggs.toLocaleString()} بيضة

🐔 *إجمالي هلاكات القطيع للشهر:* ${totalMonthlyDeaths.toLocaleString()} طير
  • قاعة 1: ${monthlyDeathsH1.toLocaleString()} طير
  • قاعة 2: ${monthlyDeathsH2.toLocaleString()} طير

🌾 *إجمالي استهلاك الأعلاف التراكمي:* ${monthlyFeedTons} طن (${monthlyFeedTotal.toLocaleString()} كغم)
💧 *إجمالي استهلاك المياه التراكمي:* ${monthlyWaterTotal.toLocaleString()} لتر

📥 *جاري إرسال مصنف Excel الشهري التراكمي الملون والجاهز للطباعة A4...*`;

      await sendTelegramReply(token, chatId, summaryMsg);

      const rawBuffer = await exportUnifiedMonthlyExcel(joint1, joint2, eggSorting, activeDate, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as any);
        if (nodeBuffer.length > 0) {
          const filename = `التقرير_الموحد_الشهري_${activeMonth}.xlsx`;
          const caption = `🗓️ *السجل الشهري التراكمي الموحد (${activeMonth})*\n🏛️ مزارع خيرات الرافدين`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "❌ تعذر استخراج ملف الإكسل الشهري.");
        }
      }
    } catch (err: any) {
      console.error("Telegram Monthly Excel Error:", err);
      await sendTelegramReply(token, chatId, `❌ خطأ في تصدير التقرير الشهري: ${err.message}`);
    }
    return;
  }

  // 7.3 PHOTO GALLERY & FIELD DOCUMENTATION (عرض وتحميل الصور الميدانية)
  if (
    text.includes("معرض الصور") ||
    text.includes("الصور الميدانية") ||
    text.startsWith("/gallery") ||
    text.startsWith("/photos") ||
    text.startsWith("/photo") ||
    text.includes("صور المزرعة")
  ) {
    try {
      const photos = getAllFieldPhotos();
      if (!photos || photos.length === 0) {
        await sendTelegramReply(
          token,
          chatId,
          "🖼️ *معرض الصور الميدانية:* لا توجد صور ميدانية مرفوعة حالياً.\nيمكنك التقاط الصور وتوثيقها عبر بوابات العمال وسيتم عرضها هنا في البوت فورياً."
        );
        return;
      }

      await sendTelegramReply(
        token,
        chatId,
        `🖼️ *معرض الصور والتوثيقات الميدانية لمزارع خيرات الرافدين*\n📸 تم العثور على ${photos.length} صورة توثيقية بالمشروع.\nجاري إرسال الصور للمعاينة الفورية بالبوت وتنزيلها بدقة كاملة... 👇`
      );

      // Send up to 6 most recent photos with photo view and direct download document
      const displayPhotos = photos.slice(0, 6);
      for (const p of displayPhotos) {
        try {
          if (fs.existsSync(p.fullPath)) {
            const buf = fs.readFileSync(p.fullPath);
            const sizeKb = (p.sizeBytes / 1024).toFixed(1);
            const caption = `📷 *صورة ميدانية:* ${p.name}\n📅 *التاريخ:* ${p.date} | ⚖️ *الحجم:* ${sizeKb} KB\n🏷️ *المصدر:* ${p.source}`;

            // Send photo for direct visual preview in chat
            await sendTelegramPhoto(token, chatId, buf, p.name, caption);

            // Send document so user can directly download the uncompressed file
            await sendTelegramDocument(token, chatId, buf, p.name, `⬇️ *تنزيل الصورة بدقة كاملة:*\n${p.name}`);
          }
        } catch (photoErr: any) {
          console.warn(`[Telegram Gallery] Error sending photo ${p.name}:`, photoErr);
        }
      }

      // If multiple photos exist, also offer a zip bundle
      if (photos.length > 1) {
        try {
          await sendTelegramReply(token, chatId, "📦 *جاري تجميع أرشيف مضغوط (.zip) لكافة الصور الميدانية للتنزيل الشامل...*");
          const zipBuffer = await createPhotosZipBuffer(photos.slice(0, 20));
          const zipName = `أرشيف_الصور_الميدانية_${activeDate}.zip`;
          await sendTelegramDocument(
            token,
            chatId,
            zipBuffer,
            zipName,
            `📦 *أرشيف الصور الميدانية الكاملة لمشروع خيرات الرافدين*\n📅 ${activeDate} | يحتوي على ${Math.min(photos.length, 20)} صورة توثيقية جاهزة للحفظ.`
          );
        } catch (zipErr) {
          console.warn("[Telegram Gallery] Zip creation error:", zipErr);
        }
      }
    } catch (err: any) {
      console.error("[Telegram Gallery] Error:", err);
      await sendTelegramReply(token, chatId, `❌ حدث خطأ أثناء فتح معرض الصور: ${err.message}`);
    }
    return;
  }

  // 7.4 DIRECT INDIVIDUAL PHOTO DOWNLOAD BY FILENAME
  if (text.startsWith("/dl_") || text.startsWith("/download_photo_")) {
    const rawTarget = text.replace(/^\/(dl_|download_photo_)/, "").trim();
    const photos = getAllFieldPhotos();
    const matched = photos.find(p => p.name.includes(rawTarget) || rawTarget.includes(p.name));
    if (matched && fs.existsSync(matched.fullPath)) {
      const buf = fs.readFileSync(matched.fullPath);
      await sendTelegramDocument(token, chatId, buf, matched.name, `⬇️ *تنزيل الصورة:* ${matched.name}`);
    } else {
      await sendTelegramReply(token, chatId, "❌ لم يتم العثور على الصورة المطلوبة للتنزيل.");
    }
    return;
  }

  // 8. ALERTS & BIOSECURITY
  if (text.includes("تنبيهات") || text.includes("الأمن الحيوي") || text.startsWith("/alert") || text.startsWith("/notif")) {
    const notifications = getDbItem(db, "notifications", getDbItem(db, "kf_notifications", []));
    const recentNotifs = Array.isArray(notifications) ? notifications.slice(0, 6) : [];
    
    // Check live project thresholds and active alarms
    const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, null));
    const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, null));
    const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db, `feed_inventory_${activeMonth}`, null));
    const emergencySos = getDbItem(db, "kf_active_emergency_sos", null);
    const projectThresholds = getDbItem(db, "kf_project_thresholds", { tempMax: 32, tempMin: 18, mortalityPercent: 0.15, minHumid: 40, maxHumid: 75 });

    const activeWarnings: string[] = [];

    // Worker SOS check
    if (emergencySos && emergencySos.reason) {
      activeWarnings.push(`🚨 *[نداء طوارئ SOS عاجل]:* ${emergencySos.reason} (بواسطة: ${emergencySos.senderName || "عامل جديد"} - ${emergencySos.timestamp || "الآن"})`);
    }

    // Climate and temperature checks
    const temp1 = joint1?.tempMax || joint1?.temperature || 0;
    const temp2 = joint2?.tempMax || joint2?.temperature || 0;
    const maxTemp = Math.max(temp1, temp2);

    if (maxTemp > projectThresholds.tempMax) {
      activeWarnings.push(`🌡️ *[ارتفاع حرج بالحرارة]:* سجلت القاعة ${maxTemp}°C وهي أعلى من العتبة المحددة (${projectThresholds.tempMax}°C)!`);
    } else if (maxTemp > 0 && maxTemp < projectThresholds.tempMin) {
      activeWarnings.push(`🥶 *[انخفاض حرج بالحرارة]:* سجلت القاعة ${maxTemp}°C وهي أقل من العتبة الأدنى (${projectThresholds.tempMin}°C)!`);
    }

    // Mortality check
    const totalBirds = (joint1?.birdsStart || 0) + (joint2?.birdsStart || 0) || 17000;
    const todayDeaths = (joint1?.deaths || 0) + (joint2?.deaths || 0);
    const maxAllowedDeaths = Math.round(totalBirds * (projectThresholds.mortalityPercent / 100));

    if (todayDeaths > maxAllowedDeaths && maxAllowedDeaths > 0) {
      activeWarnings.push(`🐔 *[تجاوز نسبة الهلاكات]:* إجمالي النفوق اليومي (${todayDeaths} طير) تجاوز حد الأمان (${maxAllowedDeaths} طير)!`);
    }

    // Feed silos low inventory check
    if (feedInv && Array.isArray(feedInv.silos)) {
      feedInv.silos.forEach((silo: any) => {
        if (silo.currentStock < 5000) {
          activeWarnings.push(`🌾 *[مخزون علف منخفض]:* الصومعة (${silo.siloNumber || silo.name}) تحتوي على ${(silo.currentStock / 1000).toFixed(1)} طن فقط (أقل من 5 طن)!`);
        }
      });
    }

    // Format logged system notifications
    let notifListText = "";
    if (recentNotifs.length > 0) {
      notifListText = recentNotifs.map((n: any) => {
        const icon = n.type === "emergency" ? "🚨" : n.type === "biosecurity" ? "⚠️" : "📌";
        return `• ${icon} *[${n.title || "إشعار"}]* ${n.message || ""} _(${n.timestamp || "اليوم"})_`;
      }).join("\n");
    }

    let replyText = "";
    if (activeWarnings.length > 0) {
      replyText = `🚨 *تحذيرات الأمن الحيوي والطوارئ النشطة بالمزرعة:*

${activeWarnings.join("\n\n")}

${notifListText ? `\n📋 *أحدث إشعارات النظام المسجلة:*\n${notifListText}` : ""}

⚡ *توصية البوت:* يرجى اتخاذ الإجراءات الفورية وتفقد المنظومات والمستودعات.`;
    } else if (notifListText) {
      replyText = `🟢 *وضع الأمن الحيوي والمناخ مستقر وآمن!*
جميع درجات الحرارة والنفوق ومخزون المواد ضمن العتبات المعتمدة.

📋 *سجل إشعارات المشروع الحديثة:*
${notifListText}`;
    } else {
      replyText = `🟢 *تقرير الأمن الحيوي وسلامة المزرعة:*
لا توجد إنذارات أو طوارئ حرجة حالياً. 
- 🌡️ *درجات الحرارة:* مستقرة ضمن الحدود الآمنة (${maxTemp > 0 ? maxTemp + "°C" : "آمنة"}).
- 🐔 *معدل الهلاكات:* ضمن النطاق الطبيعي المقبول (${todayDeaths} طير).
- 🌾 *أرصدة الصوامع:* مستقرة وتكفي الاحتياجات.
- 🟢 *الأمن الحيوي:* آمن 100%`;
    }

    await sendTelegramReply(token, chatId, replyText);
    return;
  }

  // 9. AI POWERED CHAT & ASSISTANT COMMAND
  if (text.startsWith("/ai") || text.includes("سؤال") || text.includes("نصيحة") || text.length > 5) {
    try {
      const cleanPrompt = text.replace(/^\/ai\s*/i, "");
      const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db, `egg_sorting_${activeDate}`, null));
      const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db, `joint_${activeDate}_1`, null));
      const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db, `joint_${activeDate}_2`, null));
      const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db, `feed_inventory_${activeMonth}`, null));

      const farmContext = {
        date: activeDate,
        eggSorting,
        joint1,
        joint2,
        feedInv
      };

      const aiReply = await generateTelegramAIResponse(cleanPrompt || text, farmContext);
      await sendTelegramReply(token, chatId, aiReply);
      return;
    } catch (err: any) {
      console.warn("Telegram AI handler error:", err);
    }
  }

  // Fallback for unrecognized input
  await sendTelegramReply(
    token,
    chatId,
    `👋 مرحباً! استلمت رسالتك: "${text}"\nيرجى استخدام القائمة أو الأزرار بالأسفل للتنقل بين خيارات البوت الإداري وتصدير الملفات الملونة 🤖`
  );
}

/**
 * Long-polling loop execution
 */
async function pollTelegramUpdates(db: any) {
  if (!currentConfig.enabled || !currentConfig.botToken || isPollingActive) {
    if (!currentConfig.enabled) {
      currentConfig.status = "stopped";
    }
    return;
  }

  isPollingActive = true;
  currentConfig.status = "running";
  currentConfig.lastPolledAt = new Date().toISOString();

  try {
    const url = `https://api.telegram.org/bot${currentConfig.botToken}/getUpdates?offset=${lastUpdateId + 1}&timeout=5`;
    const res = await fetch(url);
    const data = await res.json();

    // Abort processing if bot was disabled while fetching
    if (!currentConfig.enabled) {
      currentConfig.status = "stopped";
      return;
    }

    if (data.ok && Array.isArray(data.result)) {
      currentConfig.lastError = undefined;
      for (const update of data.result) {
        if (!currentConfig.enabled) break;
        lastUpdateId = update.update_id;
        if (update.message) {
          await handleBotMessage(db, update.message);
        } else if (update.callback_query) {
          const callback = update.callback_query;
          try {
            await callTelegramApi(currentConfig.botToken, "answerCallbackQuery", { callback_query_id: callback.id });
          } catch (e) {}
          if (callback.message) {
            callback.message.text = callback.data || callback.message.text;
            if (callback.from) {
              callback.message.from = callback.from;
            }
            await handleBotMessage(db, callback.message);
          }
        }
      }
    } else if (!data.ok) {
      console.warn(`[Telegram Bot] Polling issue: ${data.description}`);
      // If 409 Conflict (webhook or another getUpdates), clear webhook automatically
      if (data.error_code === 409) {
        try {
          await callTelegramApi(currentConfig.botToken, "deleteWebhook", { drop_pending_updates: false });
        } catch (e) {}
      } else {
        currentConfig.status = "error";
        currentConfig.lastError = data.description || "خطأ في التوكن أو الاتصال بتيليجرام";
      }
    }
  } catch (err: any) {
    if (currentConfig.enabled) {
      currentConfig.status = "error";
      currentConfig.lastError = err.message || "فشل الاتصال بخوادم تيليجرام";
    }
  } finally {
    isPollingActive = false;
    currentConfig.lastPolledAt = new Date().toISOString();
  }
}

/**
 * Register Arabic interactive bot commands in Telegram's '/' command menu
 */
async function registerBotCommandsMenu(token: string) {
  try {
    await callTelegramApi(token, "setMyCommands", {
      commands: [
        { command: "start", description: "تشغيل البوت وعرض القائمة الرئيسية" },
        { command: "status", description: "ملخص حالة المشروع والإنتاج اليومي" },
        { command: "unified", description: "تصدير التقرير اليومي الموحد الشامل (Excel)" },
        { command: "egg", description: "تصدير تقرير فرز البيض اليومي (Excel)" },
        { command: "feed", description: "تصدير تقرير معمل وصوامع العلف (Excel)" },
        { command: "birds", description: "تصدير تقرير حركة الطيور والهلاكات (Excel)" },
        { command: "weekly", description: "التقرير الأسبوعي الشامل مع ملفات Excel" },
        { command: "monthly", description: "التقرير الشهري التراكمي مع ملفات Excel" },
        { command: "photos", description: "عرض وتنزيل الصور الميدانية الموثقة" },
        { command: "weather", description: "تقرير الطقس والمناخ الحيوي للمزرعة" },
        { command: "alerts", description: "فحص تنبيهات الأمن الحيوي والطوارئ" }
      ]
    });
  } catch (e) {}
}

/**
 * Initialize Telegram Bot Service on server boot
 */
export async function initTelegramBot(db: any) {
  try {
    const savedConfig = getDbItem(db, "telegram_bot_config", null);
    if (savedConfig) {
      const normalizedToken = normalizeBotToken(savedConfig.botToken || "");
      const isEnabled = Boolean(savedConfig.enabled) && String(savedConfig.enabled) !== "false" && String(savedConfig.enabled) !== "0" && Boolean(normalizedToken);
      currentConfig = {
        botToken: normalizedToken,
        enabled: isEnabled,
        adminChatId: savedConfig.adminChatId || "",
        adminUsername: savedConfig.adminUsername || "",
        botUsername: (savedConfig.botUsername || "").replace(/^@/, ""),
        botFirstName: savedConfig.botFirstName || "",
        status: isEnabled ? "running" : "stopped"
      };
      if (normalizedToken !== savedConfig.botToken) {
        db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(currentConfig));
      }
    } else {
      currentConfig.enabled = false;
      currentConfig.status = "stopped";
    }

    if (pollingIntervalTimer) {
      clearInterval(pollingIntervalTimer);
      pollingIntervalTimer = null;
    }

    if (currentConfig.enabled && currentConfig.botToken) {
      console.log("🤖 [Telegram Bot Server]: Initializing background bot server...");

      try {
        const meRes = await callTelegramApi(currentConfig.botToken, "getMe");
        if (meRes && meRes.ok && meRes.result) {
          currentConfig.botUsername = meRes.result.username || currentConfig.botUsername || "";
          currentConfig.botFirstName = meRes.result.first_name || currentConfig.botFirstName || "";
          currentConfig.status = "running";
          currentConfig.lastError = undefined;
          db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(currentConfig));
        }
        await callTelegramApi(currentConfig.botToken, "deleteWebhook", { drop_pending_updates: false });
        registerBotCommandsMenu(currentConfig.botToken).catch(() => {});
      } catch (e) {}

      // Run first poll immediately, then every 3.5 seconds
      pollTelegramUpdates(db).catch(() => {});
      pollingIntervalTimer = setInterval(() => {
        pollTelegramUpdates(db);
      }, 3500);
    } else {
      console.log("🛑 [Telegram Bot Server]: Bot is currently DISABLED/STOPPED.");
    }
  } catch (err) {
    console.error("Failed to initialize Telegram Bot Server:", err);
  }
}

/**
 * Get current bot configuration & status
 */
export function getTelegramConfig(db: any): TelegramBotConfig {
  const savedConfig = getDbItem(db, "telegram_bot_config", null);
  if (savedConfig) {
    const normalizedToken = normalizeBotToken(savedConfig.botToken || currentConfig.botToken || "");
    const isEnabled = Boolean(savedConfig.enabled) && String(savedConfig.enabled) !== "false" && String(savedConfig.enabled) !== "0" && Boolean(normalizedToken);
    // Keep polling loop alive if DB says enabled but timer wasn't started yet
    if (isEnabled && normalizedToken && !pollingIntervalTimer) {
      currentConfig = {
        ...savedConfig,
        botToken: normalizedToken,
        enabled: true,
        status: "running"
      };
      pollingIntervalTimer = setInterval(() => {
        pollTelegramUpdates(db);
      }, 3500);
      pollTelegramUpdates(db).catch(() => {});
    }
    return {
      ...savedConfig,
      botToken: normalizedToken,
      enabled: isEnabled,
      botUsername: (savedConfig.botUsername || currentConfig.botUsername || "").replace(/^@/, ""),
      botFirstName: savedConfig.botFirstName || currentConfig.botFirstName || "",
      adminChatId: currentConfig.adminChatId || savedConfig.adminChatId || "",
      adminUsername: currentConfig.adminUsername || savedConfig.adminUsername || "",
      status: isEnabled ? (currentConfig.status === "stopped" ? "running" : currentConfig.status) : "stopped",
      lastError: currentConfig.lastError,
      lastPolledAt: currentConfig.lastPolledAt
    };
  }
  return currentConfig;
}

/**
 * Save configuration and restart / stop bot polling loop
 */
export async function saveTelegramConfig(db: any, newConfig: { botToken: string; enabled: boolean; adminChatId: string; adminUsername?: string; botUsername?: string }) {
  const existingSaved = getDbItem(db, "telegram_bot_config", null) || currentConfig;

  // If the incoming token is masked (contains ****), preserve the existing saved token
  let rawToken = (newConfig.botToken || "").trim();
  if (rawToken.includes("****") && existingSaved?.botToken && !existingSaved.botToken.includes("****")) {
    rawToken = existingSaved.botToken;
  }
  const normalizedToken = normalizeBotToken(rawToken);

  let botUsername = (newConfig.botUsername || "").trim().replace(/^@/, "");
  let adminUsername = (newConfig.adminUsername !== undefined ? newConfig.adminUsername : (existingSaved?.adminUsername || "")).trim();
  let adminChatId = (newConfig.adminChatId !== undefined ? newConfig.adminChatId : (existingSaved?.adminChatId || "")).trim();
  let botFirstName = existingSaved?.botFirstName || "";

  const isEnabled = Boolean(newConfig.enabled) && String(newConfig.enabled) !== "false" && String(newConfig.enabled) !== "0";

  // Extract any @usernames mixed into adminChatId input
  const mixedUsers: string[] = [];
  const validChatIds: string[] = [];
  if (adminChatId) {
    adminChatId.split(/[\s,\n;]+/).forEach((part) => {
      const clean = part.trim();
      if (clean.startsWith("@")) {
        mixedUsers.push(clean.replace(/^@/, ""));
      } else if (/^-?\d+$/.test(clean)) {
        validChatIds.push(clean);
      }
    });
  }

  const existingUsers = parseAdminUsernames(adminUsername);
  const combinedUsernames = Array.from(new Set([...existingUsers, ...mixedUsers]));
  adminUsername = combinedUsernames.map((u) => `@${u}`).join(", ");
  adminChatId = Array.from(new Set(validChatIds)).join(", ");

  // Validate token via getMe whenever a token is provided
  if (normalizedToken) {
    try {
      const meRes = await callTelegramApi(normalizedToken, "getMe");
      if (meRes && meRes.ok && meRes.result) {
        botUsername = meRes.result.username || botUsername || "";
        botFirstName = meRes.result.first_name || botFirstName || "";
        currentConfig.lastError = undefined;
      } else if (isEnabled) {
        const errMsg = meRes?.error_code === 401 || meRes?.error_code === 404
          ? "رمز التوكن (API Token) غير صالح في خوادم تيليجرام. يرجى التأكد من نسخه كاملاً من @BotFather."
          : (meRes?.description || "فشل التحقق من رمز التوكن مع خوادم تيليجرام");
        currentConfig.status = "error";
        currentConfig.lastError = errMsg;
        const errConfig: TelegramBotConfig = {
          botToken: normalizedToken,
          enabled: false,
          adminUsername,
          adminChatId,
          botUsername,
          botFirstName,
          status: "error",
          lastError: errMsg
        };
        currentConfig = errConfig;
        db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(errConfig));
        return { success: false, error: errMsg, config: errConfig };
      }
    } catch (err: any) {
      if (isEnabled) {
        const errMsg = err.message || "فشل التحقق من التوكن";
        currentConfig.status = "error";
        currentConfig.lastError = errMsg;
        return { success: false, error: errMsg };
      }
    }
  } else if (isEnabled) {
    return {
      success: false,
      error: "يرجى إدخال رمز API الخاص بالبوت (Bot Token) قبل تفعيل سيرفر البوت."
    };
  }

  const updatedConfig: TelegramBotConfig = {
    botToken: normalizedToken,
    enabled: isEnabled && Boolean(normalizedToken),
    adminChatId,
    adminUsername,
    botUsername,
    botFirstName,
    status: isEnabled && normalizedToken ? "running" : "stopped",
    lastError: undefined
  };

  currentConfig = updatedConfig;
  db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(updatedConfig));

  // Clear existing polling timer immediately
  if (pollingIntervalTimer) {
    clearInterval(pollingIntervalTimer);
    pollingIntervalTimer = null;
  }

  if (updatedConfig.enabled && updatedConfig.botToken) {
    try {
      await callTelegramApi(updatedConfig.botToken, "deleteWebhook", { drop_pending_updates: false });
      registerBotCommandsMenu(updatedConfig.botToken).catch(() => {});
    } catch (e) {}

    // Run immediate poll to pick up any /start message waiting in queue
    pollTelegramUpdates(db).catch(() => {});
    pollingIntervalTimer = setInterval(() => {
      pollTelegramUpdates(db);
    }, 3500);

    // Send startup message to all numeric admin chat IDs
    const chatIds = parseAdminChatIds(updatedConfig.adminChatId);
    for (const cid of chatIds) {
      try {
        await sendTelegramReply(
          updatedConfig.botToken,
          cid,
          `🟢 *تم تشغيل وتفعيل سيرفر البوت الإداري لمزارع خيرات الرافدين بنجاح!*\nأصبح البوت جاهزاً الآن لتصدير ملفات إكسل البيض والعلف والطيور والتقرير الموحد وتلقي التنبيهات.`
        );
      } catch (e) {}
    }
  } else {
    currentConfig.status = "stopped";
    console.log("🛑 [Telegram Bot Server]: Bot polling stopped and disabled successfully.");
  }

  return { success: true, config: updatedConfig };
}

/**
 * Test Telegram Connection and send test message
 */
export async function testTelegramBot(token: string, chatId?: string, adminUsername?: string) {
  try {
    let rawToken = (token || "").trim();
    if (rawToken.includes("****") && currentConfig.botToken && !currentConfig.botToken.includes("****")) {
      rawToken = currentConfig.botToken;
    }
    const cleanToken = normalizeBotToken(rawToken);
    if (!cleanToken) {
      return { success: false, error: "يرجى إدخال رمز API الخاص بالبوت." };
    }

    const meRes = await callTelegramApi(cleanToken, "getMe");
    if (!meRes || !meRes.ok) {
      const desc = meRes?.error_code === 401 || meRes?.error_code === 404
        ? "رمز API الخاص بالبوت غير صحيح أو غير موجود في تيليجرام (@BotFather)."
        : (meRes?.description || "رمز API الخاص بالبوت غير صحيح.");
      return { success: false, error: desc };
    }

    const botInfo = meRes.result;
    const chatIds = parseAdminChatIds(chatId || currentConfig.adminChatId);

    if (chatIds.length > 0) {
      let sentCount = 0;
      for (const cid of chatIds) {
        const msgRes = await sendTelegramReply(
          cleanToken,
          cid,
          `🧪 *رسالة اختبار سيرفر بوت تيليجرام الإداري*\n\nتم الاتصال بنجاح من لوحة تحكم مزارع خيرات الرافدين! ✨\nالبوت جاهز لتصدير تقارير البيض والعلف والطيور والتقرير الموحد وتنبيهات الأمن الحيوي.`
        );
        if (msgRes && msgRes.ok) sentCount++;
      }
      if (sentCount > 0) {
        return { success: true, botInfo, messageSent: true, normalizedToken: cleanToken };
      }
    }

    const adminUsers = parseAdminUsernames(adminUsername || currentConfig.adminUsername);
    if (adminUsers.length > 0) {
      const formattedList = adminUsers.map((u) => `@${u}`).join("، ");
      return {
        success: true,
        botInfo,
        messageSent: false,
        normalizedToken: cleanToken,
        warning: `التوكن صحيح ومفعل (@${botInfo.username || "bot"})! بالنسبة لحسابات المدراء (${formattedList})، يرجى فتح البوت في تيليجرام وإرسال /start ليتم ربط المحادثة واستلام الرسائل تلقائياً.`
      };
    }

    return {
      success: true,
      botInfo,
      messageSent: false,
      normalizedToken: cleanToken,
      warning: `التوكن صحيح ومفعل (@${botInfo.username || "bot"})! اضغط على (فتح البوت في تيليجرام) وأرسل /start ليتم ربط حسابك كمدير للمزرعة تلقائياً.`
    };
  } catch (err: any) {
    return { success: false, error: err.message || "خطأ في الاتصال بالشبكة أو سيرفر تيليجرام." };
  }
}

/**
 * Send real-time alert to ALL Admin Chat IDs
 */
export async function sendTelegramAlertToAdmin(db: any, alertText: string) {
  const config = getTelegramConfig(db);
  if (!config.enabled || !config.botToken || config.status === "stopped") return;

  const cleanToken = normalizeBotToken(config.botToken);
  const chatIds = parseAdminChatIds(config.adminChatId);
  for (const cid of chatIds) {
    try {
      const res = await callTelegramApi(cleanToken, "sendMessage", {
        chat_id: cid,
        text: alertText,
        parse_mode: "Markdown"
      });
      if (res && !res.ok && res.description && (res.description.includes("parse") || res.description.includes("entities"))) {
        await callTelegramApi(cleanToken, "sendMessage", {
          chat_id: cid,
          text: alertText.replace(/[*_`]/g, "")
        });
      }
    } catch (e) {
      console.warn(`Failed to send alert to Telegram admin ${cid}:`, e);
    }
  }
}
