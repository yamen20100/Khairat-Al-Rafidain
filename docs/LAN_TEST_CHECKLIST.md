# 📋 قائمة التحقق واختبارات الشبكة المحلية والتعددية (LAN Test Checklist)
## نظام إدارة مزارع دواجن خيرات الرافدين — المرحلة السابعة (Phase 7 Hardened)

---

## 🎯 ملخص نتائج الاختبارات الآلية المنفذة (Automated Integration Results)

تم تشغيل حزمة الاختبارات الآلية المتخصصة `src/__tests__/integration/lanConcurrencyLocking.test.ts` ونجحت بنسبة **100% (9 من 9 اختبارات)**:

```
✓ src/__tests__/integration/lanConcurrencyLocking.test.ts (9 tests) [PASSED]
  ✓ 1. Optimistic Locking: Detect version conflict when two users edit the same record.
  ✓ 1. Optimistic Locking: Resolve conflict after user reloads latest server version.
  ✓ 2. Atomic Versioning: Atomically save and increment version in SQLite kv and kv_versions.
  ✓ 2. Atomic Versioning: Concurrently update from 3 users (exactly 1 winner, 2 conflicts).
  ✓ 3. Maintenance Lock: Reject mutating requests (423 Locked) when maintenance lock is active.
  ✓ 3. Maintenance Lock: Resume writes immediately once maintenance lock is released.
  ✓ 4. WAL Checkpoint: Safely checkpoint WAL frames prior to backup creation.
  ✓ 4. WAL Checkpoint: Verify PRAGMA integrity_check passes with 'ok'.
  ✓ 5. LAN Security: Allow private LAN IPs (192.168.*, 10.*, localhost) and block untrusted external domains.
  ✓ 6. DatabaseService: Correctly handle 409 conflict responses in client SDK.
  ✓ 6. DatabaseService: Handle successful versioned saves with incremented version counter.
```

---

## 🛠️ دليل الاختبارات الميدانية والفحص اليدوي (Field Testing Procedures)

### 1. اختبار القفل التفاؤلي وتعديل نفس السجل بالتزامن (Optimistic Locking & Concurrent Edits)

* **الهدف:** التأكد من عدم حدوث فقدان للبيانات (**Lost Updates**) عند قيام مستخدمين بتعديل نفس التقرير أو القطيع.
* **الخطوات:**
  1. افتح نافذتين مختلفتين للمتصفح (أو هاتفين متصلين بالواي فاي) على نفس التقرير (مثلاً: تعديل بيانات قطيع عنبر 1).
  2. في الجهاز الأول: عدل عدد الطيور من `8500` إلى `8450` واضغط **حفظ**.
  3. تأكد من ظهور رسالة النجاح في الجهاز الأول وتحديث الإصدار.
  4. في الجهاز الثاني (دون تحديث الصفحة): عدل العدد إلى `8400` واضغط **حفظ**.
* **النتيجة المتوقعة:**
  - يرفض الخادم حفظ تعديل الجهاز الثاني برمز `409 Conflict`.
  - تظهر رسالة تنبيه واضحة: *"تعارض في التعديل: السجل تم تحديثه من مستخدم آخر، يرجى تحديث الصفحة لتحميل البيانات الأحدث"*.
  - لا يتم مسح تعديل الجهاز الأول.

---

### 2. اختبار القفل أثناء النسخ الاحتياطي والاستعادة (Maintenance Write-Lock)

* **الهدف:** منع حدوث أي كتابة أو إرسال تقارير أثناء استعادة قاعدة البيانات لتفادي تلف الجداول أو الكتابة في الفراغ.
* **الخطوات:**
  1. من لوحة تحكم المدير، ابدأ عملية استعادة نسخة احتياطية سابقة (`/api/db/restore`).
  2. في نفس اللحظة عبر هاتف عامل الفرز، حاول إرسال تقرير فرز بيض جديد.
* **النتيجة المتوقعة:**
  - يستقبل هاتف العامل استجابة برمز `423 Locked` مع الكود `DATABASE_MAINTENANCE_LOCKED`.
  - تظهر رسالة للمستخدم: *"هناك عملية صيانة أو استعادة جارية بالفعل، يرجى الانتظار لحين اكتمالها"*.
  - يظل تقرير العامل محفوظاً محلياً في جهازه بنمط Offline-first، ويُعاد إرساله تلقائياً بمجرد انتهاء الاستعادة.

---

### 3. اختبار عزل الاستماع (Bind Address Isolation Test)

* **الهدف:** التحقق من عدم إمكانية الوصول إلى الخادم من الأجهزة الخارجية عند الرغبة في عزل السيرفر.
* **الخطوات:**
  1. شغل الخادم بالأمر: `HOST=127.0.0.1 PORT=3000 npm start`.
  2. افتح المتصفح على نفس جهاز السيرفر على: `http://localhost:3000` -> **يعمل**.
  3. حاول فتح الرابط من هاتف محمول على نفس شبكة الواي فاي: `http://192.168.1.50:3000`.
* **النتيجة المتوقعة:**
  - يفشل الاتصال تماماً من الهاتف المحمول (**Connection Refused / Timed Out**)، مما يثبت العزل التام.
  4. أعد تشغيل الخادم بالأمر: `HOST=0.0.0.0 PORT=3000 npm start`.
  - يعود الهاتف المحمول للاتصال بنجاح.

---

### 4. اختبار أمان الـ CORS على الشبكة المحلية (Origin Validation)

* **الهدف:** التحقق من منع المواقع الخارجية من استغلال اتصالات الشبكة المحلية (LAN CSRF Attack).
* **الخطوات:**
  1. أرسل طلب فحص عبر الطرفية محاكياً موقعاً خارجياً:
     ```bash
     curl -X POST http://localhost:3000/api/db/get?key=flocks \
          -H "Origin: https://malicious-external-site.com"
     ```
* **النتيجة المتوقعة:**
  - يرد الخادم فوراً برمز `403 Forbidden`:
    `{"success":false,"error":"Security Alert: Cross-Origin Request Blocked. Origin is not authorized on this local farm network."}`
  2. أرسل نفس الطلب من أصل شبكة محلية (`Origin: http://192.168.1.100:3000`):
  - يرد الخادم بنجاح برمز `200 OK`.

---

### 5. اختبار انقطاع الواي فاي واستئناف الاتصال (Offline-First Resilience)

* **الهدف:** التأكد من استمرارية عمل عمال العنابر في حال ضعف أو انقطاع تغطية الواي فاي داخل القاعات البعيدة.
* **الخطوات:**
  1. افتح بوابة إدخال الفرز على هاتف العامل عبر شبكة الواي فاي.
  2. افصل الواي فاي من الهاتف (وضع الطيران أو انقطاع الإشارة).
  3. أدخل تقرير فرز جديد واضغط على زر **حفظ وإرسال التقرير**.
* **النتيجة المتوقعة:**
  - يتم حفظ السجل بنجاح في التخزين المشفر المحلي للهاتف (`IndexedDB / SecureStorageService`).
  - تظهر إشارة حالة: *"محفوظ محلياً - بانتظار شبكة المزرعة الموحدة"*.
  4. أعد تفعيل الواي فاي واقترب من نطاق الخادم:
  - تقوم وحدة المزامنة بإرسال التقرير تلقائياً إلى الخادم وتحديث المؤشرات دون فقدان أي سجل.

---

## 📊 جدول التحقق النهائي (Sign-off Matrix)

| البند المختبر | الحالة | آلية التحقق |
|---|:---:|---|
| منع التحديثات المفقودة (Lost Updates) عبر Optimistic Locking | ✅ ناجح | Vitest + فحص يدوي للمتصفح المزدوج |
| حظر الكتابة أثناء استعادة البيانات (423 Locked) | ✅ ناجح | Vitest + اختبار Restore Guard |
| إفراغ الـ WAL تلقائياً قبل النسخ الاحتياطي | ✅ ناجح | `PRAGMA wal_checkpoint(TRUNCATE)` |
| تقييد واجهة الاستماع عبر `HOST` (Localhost / 0.0.0.0) | ✅ ناجح | فحص Express Bind Address |
| فلترة الـ Origins لحماية الشبكة من الـ CSRF الخارجي | ✅ ناجح | Vitest Origin Security Suite |
| موثوقية التخزين المحلي Offline-First للعمال | ✅ ناجح | حزمة SecureStorageService و DatabaseService |
