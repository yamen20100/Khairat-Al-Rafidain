# 🔒 Security Guide & Data Protection Protocols
## دليل الأمان وحماية البيانات (Production Edition v1.0.0)

---

### 1. المعمارية الأمنية متعددة الطبقات (Multi-Layer Security Architecture)

1. **عزل الأسرار والمفاتيح (Secrets Isolation):**
   - كافة المفاتيح الحساسة (`GEMINI_API_KEY`, `ADMIN_SECRET_KEY`, `DATABASE_ENCRYPTION_KEY`, `TELEGRAM_BOT_TOKEN`) لا تُدرج في حزم المتصفح (Client Bundles).
   - يتم التعامل مع العمليات السحابية حصرياً عبر نقاط نهاية الخادم الخلفي (`/api/*`).
   - استدعاءات تيليجرام تخضع للإخفاء (Token Masking) في الواجهة لمنع تسريبها.

2. **التحقق من صحة الترويسات ومقارنة التوقيت الآمن (Constant-Time Verification):**
   - حماية المسارات الحساسة مثل `/api/db/get/system_passwords` و `/api/telegram/*` و `/api/khairat/download-zip` عبر ترويسة الأمان `x-admin-secret`.
   - استخدام الدالة المشفرة `crypto.timingSafeEqual` لمنع هجمات التوقيت الجانبية (Timing Attacks).

3. **حماية التخزين المحلي والتشفير (Local Data Encryption & Anti-Tamper):**
   - تشفير متقدم للبيانات الحساسة باستخدام `AES-256-GCM` المدمج مع تواقيع `HMAC-SHA256`.
   - كاشف التلاعب `TamperingDetectionService` يسجل محاولات تزييف السجلات مباشرة في جدول تدقيق `audit_logs` غير القابل للتعديل.

4. **تأمين ملفات الوسائط والتنزيل (File Upload & Path Traversal Safeguards):**
   - التحقق من التواقيع الثنائية الحقيقية (Magic Bytes) لكافة الصور المرفوعة (PNG, JPEG, WebP, GIF) لمنع رفع ملفات تنفيذية ضارة.
   - التحقق من مسارات تصدير التقارير عبر `path.resolve` وقائمة امتدادات بيضاء محددة بدقة لمنع ثغرات الخروج من الدليل (Directory Traversal Attacks).
   - سقف حجمي صارم (15MB للصور، و50MB لملفات الإكسل المصدرة).

5. **أمان بيئة سطح المكتب (Electron Security Hardening):**
   - تفعيل `webSecurity: true` وعزل السياق `contextIsolation: true`.
   - إلغاء `nodeIntegration: false` لمنع إمكانية استدعاء وحدات نظام التشغيل مباشرة من DOM.
   - حظر فتح نوافذ خارجية غير موثوقة (`setWindowOpenHandler` يرفض العناوين غير المعتمدة).

6. **قفل الجلسات التلقائي عند الخمول (Inactivity Lockout):**
   - بعد مرور 15 دقيقة من عدم التفاعل في شاشات الإدارة، يتم قفل الجلسة وإخفاء البيانات الحساسة خلف نافذة تسجيل الدخول برمز PIN.

7. **قواعد الحماية السحابية الصارمة (`firestore.rules`):**
   - تفعيل الصلاحيات القائمة على الأدوار (RBAC).
   - منع الحذف والتعديل نهائياً على سجلات التدقيق وسجلات التلاعب (Append-Only).

---

### 2. توصيات الأمان التشغيلي في المزرعة (Farm Operational Guidelines)
- **شبكة الواي فاي الداخلية:** يُنصح بتخصيص شبكة واي فاي محلية (Local SSID) خاصة بعمال ومعدات المزرعة مع كلمة مرور قوية (WPA3 أو WPA2-Enterprise).
- **النسخ الاحتياطي الخارجي:** يُفضل توصيل وحدة تخزين USB خارجية مخصصة وتحديد مسارها في إعدادات النسخ الاحتياطي التلقائي.
- **تحديث رمز الإدارة:** يُنصح بتعيين متغير بيئة `ADMIN_SECRET_KEY` برمز معقد في ملف `.env` الخاص بالإنتاج.

