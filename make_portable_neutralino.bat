@echo off
chcp 65001 > nul
title بناء تطبيق خيرات الرافدين المحمول (Neutralinojs + Portable Node)
echo ===================================================================
echo    مشروع دواجن خيرات الرافدين - بناء نسخة سطح المكتب المحمولة
echo    المحرك: Neutralinojs + Portable Node.js (Zero-Installation)
echo ===================================================================
echo.

:: 1. إنشاء المجلدات الأساسية إذا لم تكن موجودة
if not exist "bin" mkdir "bin"
if not exist "backend" mkdir "backend"

:: 2. التحقق من وجود ملف node.exe المحمول في مجلد bin
if not exist "bin\node.exe" (
    echo [تنبيه هام]: لم يتم العثور على ملف bin\node.exe
    echo يرجى تنزيل نسخة Node.js المحمولة الرسمية لويندوز (node-vXX.X.X-win-x64.zip)
    echo ونسخ ملف node.exe فقط وضعه داخل مجلد bin\ ليعمل البرنامج بدون تنصيب.
    echo.
)

:: 3. بناء الواجهة الأمامية React / Vite
echo [1/4] جاري بناء واجهة المستخدم الأمامية (React Production Build)...
call npm run build
if %errorlevel% neq 0 (
    echo [خطأ]: فشل بناء الواجهة الأمامية.
    pause
    exit /b %errorlevel%
)
echo ✓ اكتمل بناء الواجهة في مجلد dist.
echo.

:: 4. تجميع السيرفر الخلفي وقواعد البيانات كملف واحد CJS
echo [2/4] جاري تجميع السيرفر الخلفي وقواعد البيانات إلى backend\server.cjs...
call npx esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=backend\server.cjs
if %errorlevel% neq 0 (
    echo [خطأ]: فشل تجميع السيرفر.
    pause
    exit /b %errorlevel%
)
echo ✓ اكتمل تجميع السيرفر بنجاح.
echo.

:: 5. بناء التطبيق التنفيذي عبر Neutralino CLI
echo [3/4] جاري بناء حزمة Neutralinojs التنفيذية EXE...
call npx @neutralinojs/neu build --release
if %errorlevel% neq 0 (
    echo [تنبيه]: جاري محاولة تحديث ثنائيات neu ثم إعادة البناء...
    call npx @neutralinojs/neu update
    call npx @neutralinojs/neu build --release
)
echo.

:: 6. تجهيز مجلد التوزيع المحمول المتكامل
echo [4/4] جاري نسخ ملفات السيرفر وقاعدة البيانات إلى الحزمة النهائية...

set OUTPUT_DIR=dist\نظام_إدارة_الدواجن
if not exist "%OUTPUT_DIR%" (
    set OUTPUT_DIR=dist
)

if not exist "%OUTPUT_DIR%\bin" mkdir "%OUTPUT_DIR%\bin"
if not exist "%OUTPUT_DIR%\backend" mkdir "%OUTPUT_DIR%\backend"

if exist "bin\node.exe" (
    copy /Y "bin\node.exe" "%OUTPUT_DIR%\bin\node.exe" > nul
    echo ✓ تم نسخ محرك Node.js المحمول.
)

if exist "backend\server.cjs" (
    copy /Y "backend\server.cjs" "%OUTPUT_DIR%\backend\server.cjs" > nul
    echo ✓ تم نسخ السيرفر المجمع server.cjs.
)

if exist "local_db.sqlite" (
    copy /Y "local_db.sqlite" "%OUTPUT_DIR%\backend\local_db.sqlite" > nul
    echo ✓ تم نسخ قاعدة البيانات المحلية SQLite.
)

echo.
echo ===================================================================
echo    ✓ اكتملت عملية البناء بنجاح تام!
echo    المجلد الناتج جاهز للنقل والتشغيل مباشرة على أي كمبيوتر ويندوز:
echo    %OUTPUT_DIR%
echo ===================================================================
echo.
pause
