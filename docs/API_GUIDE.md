# 📡 مرجع نقاط النهاية والتكامل البرمجي (API & Integration Guide)
## نظام إدارة ومزامنة دواجن خيرات الرافدين (Production Edition v1.0.0)

يعمل الخادم المدمج (`server.ts`) على المنفذ `3000` ويوفر واجهات برمجية محلية محمية لإدارة قاعدة البيانات، المصادقة، النسخ الاحتياطي، التحليلات الذكية، وبوت تيليجرام.

---

## 1. نقاط فحص الصحة والتشخيص (Health & Diagnostics)

### أ. الفحص السريع للصحة (`GET /api/health`)
- **الاستخدام:** التحقق السريع من عمل الخادم وجاهزية استقبال الطلبات.
- **الاستجابة:**
```json
{
  "status": "ok",
  "timestamp": "2026-11-07T16:00:00.000Z"
}
```

### ب. التشخيص الشامل للنظام (`GET /api/diagnostics`)
- **الاستخدام:** فحص حالة محرك `better-sqlite3`، وضع `WAL`، عدد الجداول (`15`)، إصدار المخطط (`Schema v6`)، ومجلدات `خيرات_الرافدين`.

### ج. فحص سلامة قاعدة البيانات (`GET /api/db/integrity-check`)
- **الاستخدام:** تنفيذ `PRAGMA integrity_check` و`PRAGMA foreign_key_check` للتحقق من خلو الجداول من أي تلف أو تعارض مرجعي.

---

## 2. المصادقة وإدارة الجلسات (Authentication APIs)

### تسجيل الدخول الموحد (`POST /api/auth/login`)
- **المدخلات (`Body`):**
```json
{
  "email": "admin@khairat.iq",
  "password": "2026"
}
```
- **الاستجابة:**
```json
{
  "success": true,
  "sessionToken": "...",
  "role": "manager",
  "email": "admin@khairat.iq",
  "user": {
    "role": "manager",
    "email": "admin@khairat.iq",
    "name": "مدير النظام العام"
  },
  "expiresIn": 86400000
}
```

---

## 3. عمليات قاعدة البيانات والقفل التفاؤلي (Database & Concurrency APIs)

| المسار | الطريقة | الوصف |
|---|---|---|
| `/api/db/get/:key` | `GET` | جلب سجل أو إعداد من قاعدة البيانات مع رقم الإصدار الحالي (`version`) |
| `/api/db/save` | `POST` | حفظ أو تحديث سجل مع فحص القفل التفاؤلي (`expectedVersion`) وإرجاع `409 Conflict` عند التضارب |
| `/api/db/delete/:key` | `DELETE` | حذف سجل محدد من قاعدة البيانات |
| `/api/db/backup` | `POST` | إنشاء نسخة احتياطية ذرية فورية بعد تفريغ `WAL` (يتطلب `x-admin-secret`) |
| `/api/db/restore` | `POST` | استعادة قاعدة البيانات من نسخة احتياطية مع لقطة أمان مسبقة (يتطلب `x-admin-secret`) |
| `/api/audit-logs` | `GET / POST` | استعراض أو تسجيل أحداث سجل التدقيق الأمني (`audit_logs`) |

---

## 4. مركز ملفات خيرات الرافدين وتصدير التقارير (Master Folder & Exports)

| المسار | الطريقة | الوصف |
|---|---|---|
| `/api/khairat/files` | `GET` | عرض قائمة كافة الملفات المحفوظة في المجلدات الأربعة داخل `خيرات_الرافدين/` |
| `/api/reports/save-export` | `POST` | حفظ ملف تقرير Excel مصدر (`.xlsx`) مباشرة في مجلد `التقارير_المصدرة` |
| `/api/upload-media` | `POST` | التحقق من البصمة الثنائية (`Magic Bytes`) للصورة وحفظها في `الصور_والتوثيقات` |
| `/api/khairat/download-zip` | `GET` | تحميل أرشيف `.zip` كامل لكافة محتويات مجلد `خيرات_الرافدين` (يتطلب صلاحية المدير) |

---

## 5. التحليلات الذكية والإنذارات وبوت تيليجرام (AI, SOS & Telegram APIs)

| المسار | الطريقة | الوصف |
|---|---|---|
| `/api/ai/predictive-analytics` | `POST` | تحليل كفاءة التحويل العلفي (`FCR`) وتوقعات الإنتاج والإنذارات المبكرة |
| `/api/ai/smart-search` | `POST` | البحث الذكي باللغة العربية الطبيعية في سجلات المزرعة |
| `/api/ai/generate-executive-report` | `POST` | توليد ملخص تنفيذي يومي أو أسبوعي للإدارة |
| `/api/notifications` | `GET / POST` | جلب أو إضافة إشعارات النظام والتنبيهات الميدانية |
| `/api/sos/status` & `/api/sos/trigger` | `GET / POST` | إدارة حالة نداء الطوارئ الحيوي في القاعات |
| `/api/telegram/config` & `/api/telegram/test` | `GET / POST` | إعداد واختبار بوت تيليجرام للتقارير الفورية |

---

## 6. جسر تطبيق سطح المكتب (Electron IPC Bridge)

عند تشغيل التطبيق داخل بيئة سطح المكتب لنظام Windows (`electron/preload.cjs`)، تتوفر الواجهة الآمنة `window.electron`:
- `getNetworkInfo()` / `getLocalIp()`: الكشف المباشر عن عنوان IP الفعلي لبطاقة Wi-Fi / Ethernet.
- `selectBackupDirectory(options)`: فتح نافذة اختيار مجلد أو ملف النسخة الاحتياطية في Windows Explorer.
- `openDataFolder()` / `openMediaFolder()`: فتح مجلدات البيانات والصور مباشرة على سطح المكتب.
- `backupLocalData(destDir)` / `restoreLocalData(srcDir)`: تنفيذ النسخ الاحتياطي والاستعادة عبر جسر سطح المكتب.
