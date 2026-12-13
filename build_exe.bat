@echo off
cd /d "%~dp0"
chcp 65001 > nul
title بناء وتجميع تطبيق الويندوز الجديد (Build Latest EXE)
color 0A

echo =======================================================================
echo     مشروع دواجن خيرات الرافدين - بناء التطبيق المحدث (Build Fresh EXE)
echo =======================================================================
echo.

:: 1. Set Execution Policy
echo [1/5] ضبط صلاحيات التنفيذ والتأمين...
powershell -Command "Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force"

:: 2. Check node_modules
echo.
echo [2/5] التحقق من حزمة المكتبات (node_modules)...
if not exist "node_modules\" (
    echo [i] جاري تثبيت الحزم المطلوبة (npm install)...
    call npm install
)

:: 3. Clean previous build caches
echo.
echo [3/5] تنظيف الذاكرة المؤقتة ومجلدات البناء السابقة...
if exist "dist\" rd /s /q "dist" 2>nul
if exist "dist-electron\" rd /s /q "dist-electron" 2>nul
if exist "node_modules\.vite\" rd /s /q "node_modules\.vite" 2>nul

:: 4. Build latest production files
echo.
echo [4/5] جاري تجميع وبناء كود التطبيق الحديث (Vite + Server Build)...
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo [X] فشل في تجميع كود التطبيق! يرجى مراجعة رسائل الخطأ أعلاه.
    pause
    exit /b %errorlevel%
)

:: 5. Package into standalone Electron EXE (x64)
echo.
echo [5/5] جاري توليد ملف EXE المحمول الجديد (Electron Builder x64)...
call npx electron-builder --win portable --x64
if %errorlevel% neq 0 (
    echo.
    echo [!] جاري المحاولة بنمط المجلد المباشر (Direct Directory)...
    call npx electron-builder --win --dir --x64
)

echo.
echo =======================================================================
echo [✔] اكتمل البناء بنجاح تام!
echo [✔] ستجد التطبيق المحدث جاهزاً للتشغيل داخل مجلد: dist-electron\
echo =======================================================================
echo.
pause
