# 🐔 Khairat Al-Rafidain — Offline-First Poultry & Field Management System

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg) ![Version](https://img.shields.io/badge/Version-1.0.0-blue.svg) ![Architecture](https://img.shields.io/badge/Architecture-Offline--First-orange.svg)

An open-source, production-ready **Offline-First ERP & Field Synchronization System** built with **TypeScript, React, Express, SQLite (WAL Mode), and Electron**. Originally designed for large-scale poultry and egg production operations, its local-first architecture, multi-role LAN mobile portals, and automated Excel reporting engine can be adapted for agricultural and industrial field workflows.

### Core Technical Highlights
- **Offline-First Engine:** High-speed local persistence using `better-sqlite3` in WAL mode with an intelligent background sync queue for optional cloud backup (Firebase / Google Sheets).
- **Zero-Internet Mobile LAN Portals:** Role-isolated worker interfaces accessible via local Wi-Fi and QR codes with optimistic locking to prevent data conflicts.
- **Security & Integrity:** End-to-end payload protection using `AES-256-GCM` encryption, `HMAC-SHA256` signatures, and automated atomic database backups.
- **Automated Test Suite:** Backed by **32 test suites (236 automated tests)** via Vitest ensuring data consistency and schema migrations (`v1`–`v6`).
- **Cross-Platform & Desktop Packaging:** Distributed as both a Node.js web server and a standalone Windows desktop application (Electron Portable & NSIS Installer).

---

# 🐔 نظام إدارة ومزامنة دواجن خيرات الرافدين
### Khairat Al-Rafidain Poultry Management & Field Sync System (Production Edition v1.0.0)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg) ![Version](https://img.shields.io/badge/Version-1.0.0-blue.svg) ![Architecture](https://img.shields.io/badge/Architecture-Offline--First-orange.svg)

نظام إداري متكامل ومصمم خصيصاً لمزارع الدواجن وإنتاج البيض، يعمل وفق معمارية **Offline-First** المعتمدة على قاعدة بيانات محلية فائقة السرعة **SQLite (WAL Mode)**، مع دعم المزامنة السحابية الاختيارية عبر **Firebase** و**Google Sheets**، وبوابات وصول سريعة للعمال عبر شبكة الواي فاي المحلية (**LAN**).

---

## 🌟 أبرز المميزات (Key Features)

- 📶 **معمارية محلية لا تعتمد على الإنترنت (Offline-First):** استمرار العمل وتسجيل فرز البيض والنفوق والأعلاف حتى لو انقطع الإنترنت لأيام، مع طابور مزامنة ذكي يعيد الرفع تلقائياً فور توفر الشبكة.
- 🥚 **تصنيف وفرز البيض الدقيق:** إدخال كميات وأوزان البيض بدقة عبر قاعات وطوابق المزرعة، مع حساب الصناديق والأطباق والكراتين واكتشاف نسب الفاقد والبيض المشعر والتالف.
- 📱 **بوابات وصول مخصصة للأجهزة الذكية (Mobile LAN Portals):** فتح سريع لكل عنبر أو معمل عبر كود الاستجابة السريعة (**QR Code**) أو روابط الشبكة الداخلية للعمال مع عزل كامل لصلاحيات كل دور.
- 📊 **محرك تقارير إكسل رسمي (`.xlsx`):** تصدير سجلات الإنتاج اليومية والشهرية والموحدة إلى ملفات إكسل رسمية منسقة للطباعة (A4 RTL).
- 🚨 **نظام إنذارات بيولوجية وبوت تيليجرام:** إطلاق تنبيهات صوتية وإرسال تقارير فورية عبر Telegram عند تجاوز نسب النفوق أو تذبذب درجات الحرارة.
- 🔒 **حماية مشددة وتشفير قياسي:** تشفير `AES-256-GCM`، تواقيع `HMAC-SHA256`، بوابة دخول موحدة بالبريد وكلمة المرور، وقفل الخمول التلقائي.
- 🖥️ **تطبيق سطح مكتب مخصص لنظام Windows:** يعمل كبرنامج مكتبي متكامل عبر Electron مع أيقونة رسمية وخيارات تثبيت `NSIS` أو تشغيل محمول `Portable EXE`.

---

## 🗂️ هيكل ملفات المشروع المنظم (Project Directory Structure)

```text
/
├── README.md                          # الدليل الرئيسي الشامل للمشروع
├── CHANGELOG.md                       # سجل الإصدارات والتحديثات
├── server.ts                          # الخادم الخلفي الموحد (Express + SQLite WAL + APIs)
├── package.json                       # إعدادات المشروع والحزم وأوامر البناء
├── electron/                          # حاوية تطبيق سطح المكتب لنظام Windows
│   ├── main.cjs                       # عملية التشغيل الرئيسية وإدارة النوافذ والشبكة
│   ├── preload.cjs                    # جسر الاتصال الآمن (IPC Context Bridge)
│   └── security-bridge.cjs            # سياسات الأمان ومكافحة التنقيح
├── src/                               # الكود المصدري للواجهة الأمامية والخدمات
│   ├── App.tsx                        # المكون الجذري وبوابة الدخول وتوجيه الأدوار
│   ├── main.tsx                       # نقطة دخول React مع معالج الأخطاء الشامل
│   ├── types.ts                       # تعريفات الأنواع والواجهات البرمجية
│   ├── components/                    # مكونات الواجهة (لوحة التحكم، النماذج، البوابات، التقارير)
│   ├── store/                         # مخازن إدارة الحالة (Zustand Stores)
│   ├── services/                      # خدمات قاعدة البيانات، التشفير، القفل التفاؤلي، وكشف التلاعب
│   ├── lib/                           # الأدوات المساعدة، تصدير الإكسل، التحقق، والشبكة
│   ├── server/                        # خدمات الخادم (الذكاء الاصطناعي، الهجرات v1-v6، النسخ الاحتياطي، تيليجرام)
│   └── __tests__/                     # حزم الاختبارات الآلية الشاملة (32 ملف اختبار / 236 اختباراً)
├── docs/                              # مركز الوثائق والأدلة الإرشادية
│   ├── ARCHITECTURE.md                # توثيق المعمارية الهندسية وتدفق البيانات
│   ├── SETUP_GUIDE.md                 # دليل التثبيت والإعداد والتشغيل
│   ├── API_GUIDE.md                   # مرجع نقاط النهاية (REST APIs) والتكامل
│   ├── SECURITY.md                    # دليل الأمان وبروتوكولات التشفير وحماية البيانات
│   ├── BACKUP_RESTORE_GUIDE.md        # دليل النسخ الاحتياطي والاستعادة الذرية
│   ├── LAN_DEPLOYMENT.md              # دليل النشر والربط عبر الشبكة المحلية (LAN)
│   ├── BUILD_EXE_GUIDE.md             # دليل بناء وتحزيم ملفات Windows EXE
│   ├── TROUBLESHOOTING.md             # دليل استكشاف الأخطاء وحل المشكلات الفنية
│   ├── LAN_TEST_CHECKLIST.md          # قائمة التحقق لاختبارات الشبكة والتزامن
│   ├── WINDOWS_TEST_CHECKLIST.md      # قائمة الفحص الميداني للتثبيت والتشغيل المحمول على Windows
│   └── PRODUCTION_READINESS.md        # تقرير التدقيق والجاهزية للإنتاج
└── خيرات_الرافدين/                    # المجلد المركزي الموحد للبيانات والتقارير على القرص
    ├── قواعد_البيانات_والنسخ_الاحتياطية/ # قاعدة البيانات النشطة (local_db.sqlite) والنسخ اليومية
    ├── التقارير_المصدرة/                 # ملفات Excel المصدرة (.xlsx)
    ├── الصور_والتوثيقات/                 # صور تقارير العمال والتوثيق الميداني
    └── الإشعارات_والتنبيهات/             # سجلات الإشعارات والإنذارات البيولوجية
```

---

## 🚀 التشغيل السريع (Quick Start)

### 1. المتطلبات (Requirements)
- **Node.js**: الإصدار 18 أو 20 أو 22 (LTS).
- **npm**: الإصدار 9 أو أحدث.

### 2. تثبيت الحزم (Installation)
```bash
npm install
```

### 3. متغيرات البيئة (Environment Variables)
انسخ ملف الإعدادات النموذجي:
```bash
cp .env.example .env
```
*(ملاحظة: يعمل النظام بكفاءة تامة محلياً وبشكل افتراضي على قاعدة بيانات SQLite حتى دون إعداد أي متغيرات خارجية).*

### 4. أوامر التشغيل والفحص والبناء (Commands)
```bash
# تشغيل خادم التطوير المحلي على المنفذ 3000
npm run dev

# فحص سلامة الأنواع البرمجية (TypeScript)
npm run lint

# تشغيل حزمة الاختبارات الشاملة (32 ملف اختبار / 236 اختباراً)
npm test

# تجميع نسخة الإنتاج للواجهة والخادم
npm run build

# تشغيل الخادم في وضع الإنتاج
npm start
```

---

## 🖥️ حزم وتوزيع تطبيق سطح المكتب (Windows Packaging)

| الأمر / الأداة | الوظيفة |
|---|---|
| `start-app.bat` أو `تشغيل_التطبيق.bat` | تشغيل الخادم المحلي وفتح الواجهة وضبط جدار الحماية وعرض روابط الهواتف |
| `make_exe.bat` | توليد مشغل تنفيذي سريع (`KhairatPoultry.exe`) متوافق مع جميع نسخ Windows |
| `build_exe.bat` | تنظيف الكاش وبناء الكود وتوليد حزمة Electron المحمولة في `dist-electron/` |
| `فتح_جدار_الحماية_للهواتف.bat` | فتح المنفذ `3000` في جدار حماية Windows للسماح باتصال هواتف العمال |
| `npm run electron:portable` | بناء ملف تنفيذي محمول (`Portable EXE`) يعمل مباشرة بدون تثبيت |
| `npm run electron:installer` | بناء معالج تثبيت رسمي (`NSIS Setup Installer`) لنظام Windows |

---

## 🌐 بوابات الدخول والأدوار الميدانية (Roles & Default Access)

يشتمل النظام على بوابة تسجيل دخول موحدة تدعم الحسابات الميدانية التالية:

| الدور | الرابط المحلي | البريد الافتراضي | الرمز الافتراضي | الصلاحيات |
|---|---|---|---|---|
| **المدير العام** | `http://<SERVER_IP>:3000/?role=manager` | `admin@khairat.iq` | `2026` | التحكم الكامل، التقارير، الإعدادات، والنسخ الاحتياطي |
| **مسؤول فرز البيض** | `http://<SERVER_IP>:3000/?role=egg_worker` | `egg@khairat.iq` | `1010` | تسجيل فرز البيض اليومي للقاعات والطوابق |
| **مشرف القاعات والدواجن** | `http://<SERVER_IP>:3000/?role=poultry_worker` | `poultry@khairat.iq` | `2020` | تسجيل حركة الطيور، النفوق، الحرارة، والمياه |
| **مسؤول الأعلاف والصوامع** | `http://<SERVER_IP>:3000/?role=feed_worker` | `feed@khairat.iq` | `3030` | تسجيل الوارد والمسحوب وأرصدة صوامع العلف |

---

## 🩺 فحص صحة وتشخيص النظام (Startup Diagnostics)

للتحقق الفوري من سلامة قاعدة البيانات، تفعيل وضع `WAL`، وإصدار المخطط (`Schema v6`):
```bash
curl http://localhost:3000/api/diagnostics
```
الاستجابة القياسية:
```json
{
  "success": true,
  "healthy": true,
  "database": {
    "connected": true,
    "type": "better-sqlite3",
    "tablesCount": 15,
    "schemaVersion": 6,
    "walMode": true,
    "error": null
  }
}
```

---

## 📚 فهرس الوثائق والأدلة الإرشادية (`docs/`)

| الوثيقة | المسار | الوصف |
|---|---|---|
| **المعمارية الهندسية** | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | شرح طبقات النظام، تدفق البيانات، ومعمارية Offline-First |
| **دليل التثبيت والإعداد** | [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md) | خطوات الإعداد والتشغيل ومتغيرات البيئة |
| **مرجع الـ API والتكامل** | [`docs/API_GUIDE.md`](docs/API_GUIDE.md) | توثيق نقاط النهاية للخادم المحلي وجسر Electron والمزامنة |
| **دليل الأمان والحماية** | [`docs/SECURITY.md`](docs/SECURITY.md) | بروتوكولات التشفير، التحقق، وحماية الشبكة والبيانات |
| **دليل النسخ الاحتياطي** | [`docs/BACKUP_RESTORE_GUIDE.md`](docs/BACKUP_RESTORE_GUIDE.md) | النسخ التلقائي واليدوي وخطوات الاستعادة الذرية |
| **دليل النشر المحلي (LAN)** | [`docs/LAN_DEPLOYMENT.md`](docs/LAN_DEPLOYMENT.md) | ربط هواتف العمال، تثبيت الـ IP، والقفل التفاؤلي |
| **دليل بناء ملفات EXE** | [`docs/BUILD_EXE_GUIDE.md`](docs/BUILD_EXE_GUIDE.md) | خطوات بناء وتوقيع حزم سطح المكتب لنظام Windows |
| استكشاف الأخطاء وحلها | docs/TROUBLESHOOTING.md | حلول المشكلات التشغيلية الشائعة وأوامر التشخيص |
| اختبارات الشبكة (LAN) | docs/LAN_TEST_CHECKLIST.md | قائمة فحص التعددية، القفل التفاؤلي، وانقطاع الاتصال |
| اختبارات بيئة Windows | docs/WINDOWS_TEST_CHECKLIST.md | قائمة الفحص الميداني للتثبيت والتشغيل المحمول على Windows |
|تقرير جاهزية الإنتاج | docs/PRODUCTION_READINESS.md | التقييم الفني الشامل لحالة النظام والاختبارات |

📄 License

This project is open-source and licensed under the MIT License — see the LICENSE file for details.
