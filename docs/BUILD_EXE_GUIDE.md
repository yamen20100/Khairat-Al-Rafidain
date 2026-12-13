# 🚀 دليل بناء وتحزيم تطبيق سطح المكتب لنظام ويندوز (Windows EXE Build Guide)
## نظام إدارة ومزامنة دواجن خيرات الرافدين (Production Edition v1.0.0)

يوثق هذا الدليل خطوات بناء وتجميع وتوقيع تطبيق سطح المكتب (`.exe`) لنظام Windows 10/11، بالإضافة إلى الحلول الهندسية المطبقة لضمان صغر حجم الحزمة وسرعة إقلاعها.

---

## 1. أوامر البناء والتحزيم السريعة (Build & Packaging Commands)

| الأمر / الأداة | الوظيفة والمخرجات |
|---|---|
| `npm run build` | بناء الواجهة الأمامية (Vite) وتجميع الخادم الخلفي في `dist/server.cjs` |
| `make_exe.bat` | إنشاء مشغل تنفيذي مباشر (`KhairatPoultry.exe` و `مشروع_خيرات_الرافدين.exe`) في جذر المشروع |
| `build_exe.bat` | تنظيف الكاش وبناء نسخة الإنتاج وتوليد حزمة Electron المحمولة داخل `dist-electron/` |
| `npm run electron:portable` | توليد ملف تنفيذي محمول (`Portable EXE`) يعمل مباشرة بدون تثبيت |
| `npm run electron:installer` | توليد معالج تثبيت رسمي (`NSIS Setup Installer`) لنظام Windows |
| `npm run electron:dir` | توليد مجلد تطبيق مباشر غير مضغوط للتشغيل والاختبار السريع |

---

## 2. التحسينات الهندسية المطبقة في نظام التحزيم

### أ. تجميع الخادم الخلفي وتقليص الحجم (`esbuild` + `asar`)
- يتم دمج كافة مكتبات الخادم الخلفي داخل ملف واحد مضغوط `dist/server.cjs` عبر `esbuild` مع استثناء الإضافة الأصلية `better-sqlite3` (`asarUnpack`).
- خفّض هذا التصميم حجم التطبيق من أكثر من `900 MB` إلى أقل من `100 MB` مع إقلاع فوري.

### ب. توليد الأيقونة الرسمية متعددة الدقات (`convert-icon.cjs`)
- يقوم السكربت `npm run prepare-icons` بتحويل شعار المزرعة تلقائياً إلى `public/icon.png` وملف أيقونة ويندوز قياسي `public/icon.ico` متوافق مع `electron-builder`.

### ج. عزل مجلدات البيانات خارج حزمة التطبيق (`Outside ASAR`)
- يتم حفظ كافة قواعد البيانات والنسخ الاحتياطية والصور والتقارير المصدرة داخل مجلد `خيرات_الرافدين/` بجانب الملف التنفيذي المحمول أو داخل مجلد مستندات المستخدم، مما يمنع أي تعارض مع صلاحيات القراءة فقط في `Program Files`.

---

## 3. توقيع الملف التنفيذي رقمياً (Windows Code Signing - اختياري)

في حال توفر شهادة توقيع رقمية لنظام ويندوز (`.pfx` أو `.p12`):
```bash
export CSC_LINK="/path/to/certificate.pfx"
export CSC_KEY_PASSWORD="YourCertificatePassword"
npm run electron:portable
```

---

## 4. المخرجات النهائية للبناء (Output Artifacts)
- **الحزمة المحمولة:** `dist-electron/Khairat Management_Portable_x64.exe`
- **معالج التثبيت:** `dist-electron/Khairat Management_Setup_1.0.0.exe`
- **الخادم المدمج:** `dist/server.cjs`
- **الواجهة الأمامية المجمعة:** `dist/index.html` و `dist/assets/*`
