# ⚙️ دليل التثبيت والإعداد والتشغيل (Setup & Installation Guide)
## نظام إدارة ومزامنة دواجن خيرات الرافدين (Production Edition v1.0.0)

---

## 1. المتطلبات الأساسية (Prerequisites)
- **نظام التشغيل:** Windows 10 / Windows 11 (64-bit) أو Linux / macOS.
- **بيئة Node.js:** الإصدار `v18.x` أو `v20.x` أو `v22.x` (LTS).
- **مدير الحزم npm:** الإصدار `v9.x` أو أحدث.

---

## 2. خطوات الإعداد والتشغيل المحلي (Local Setup)

### الخطوة 1: تثبيت المكتبات والحزم
افتح موجه الأوامر في المجلد الرئيسي للمشروع ونفذ:
```bash
npm install
```

### الخطوة 2: إعداد متغيرات البيئة (اختياري)
يعمل النظام محلياً بشكل كامل وافتراضي عبر محرك **SQLite** دون الحاجة لأي مفاتيح خارجية. وفي حال الرغبة بتفعيل المزامنة السحابية أو الذكاء الاصطناعي أو تيليجرام، انسخ ملف الإعدادات النموذجي:
```bash
cp .env.example .env
```
أهم المتغيرات المدعومة داخل `.env`:
```env
PORT=3000
HOST=0.0.0.0
ADMIN_SECRET_KEY=khairat_admin_sec_2026
GEMINI_API_KEY=your_optional_gemini_api_key
VITE_FIREBASE_API_KEY=your_optional_firebase_api_key
VITE_FIREBASE_PROJECT_ID=your_optional_firebase_project_id
```

### الخطوة 3: تشغيل النظام
- **على نظام Windows (بنقرة واحدة):**
  شغّل الملف `تشغيل_التطبيق.bat` أو `start-app.bat` ليقوم تلقائياً بضبط جدار الحماية وعرض روابط الهواتف وفتح النظام على العنوان `http://localhost:3000`.
- **عبر سطر الأوامر (وضع التطوير):**
  ```bash
  npm run dev
  ```
- **عبر سطر الأوامر (وضع الإنتاج):**
  ```bash
  npm run build
  npm start
  ```

---

## 3. فحص الجودة والاختبارات الآلية (Quality & Automated Tests)

- **فحص الأنواع البرمجية (TypeScript Check):**
  ```bash
  npm run lint
  ```
- **تشغيل جميع الاختبارات الآلية (32 ملف اختبار / 236 اختباراً):**
  ```bash
  npm test
  ```
- **تشغيل الاختبارات في وضع المراقبة المستمرة:**
  ```bash
  npm run test:watch
  ```

---

## 4. بناء تطبيق سطح المكتب لنظام Windows (Desktop EXE Build)

- **توليد مشغل تنفيذي خفيف وفوري (`KhairatPoultry.exe`):**
  ```cmd
  make_exe.bat
  ```
- **بناء حزمة Electron المحمولة الكاملة (`Portable EXE`):**
  ```cmd
  build_exe.bat
  ```
  أو عبر الأمر:
  ```bash
  npm run electron:portable
  ```
  *(راجع الدليل التفصيلي في [`docs/BUILD_EXE_GUIDE.md`](BUILD_EXE_GUIDE.md) لمزيد من التفاصيل).*
