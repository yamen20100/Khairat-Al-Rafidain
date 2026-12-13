@echo off
setlocal EnableExtensions
cd /d "%~dp0"
chcp 65001 >nul
title بناء مُثبّت MSI - نظام دواجن خيرات الرافدين
color 0A

echo ================================================================
echo   نظام إدارة ومزامنة دواجن خيرات الرافدين - MSI Builder
echo ================================================================
echo.

rem Make the user-installed Node.js available when PATH is stale.
if exist "%ProgramFiles%\nodejs\" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%LocalAppData%\Programs\nodejs\" set "PATH=%LocalAppData%\Programs\nodejs;%PATH%"

where npm >nul 2>&1
if errorlevel 1 (
    echo [X] لم يتم العثور على npm.
    echo     ثبّت Node.js ثم افتح نافذة CMD جديدة وأعد المحاولة.
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo [X] لم يتم العثور على node.
    pause
    exit /b 1
)

echo [1/4] التحقق من Node.js وnpm...
node --version
npm --version
if errorlevel 1 goto :failed

echo.
echo [2/4] تثبيت الاعتماديات عند الحاجة...
if not exist "node_modules\" (
    call npm install
    if errorlevel 1 goto :failed
)

echo.
echo [3/4] بناء نسخة الإنتاج للواجهة والخادم...
call npm run build
if errorlevel 1 goto :failed

if not exist "dist\index.html" (
    echo [X] لم يتم إنشاء dist\index.html.
    goto :failed
)
if not exist "dist\server.cjs" (
    echo [X] لم يتم إنشاء dist\server.cjs.
    goto :failed
)

echo.
echo [4/4] إنشاء مُثبّت Windows بصيغة MSI x64...
call npm run prepare-icons
if errorlevel 1 goto :failed
call npx electron-builder --win msi --x64 --publish never --config.win.signAndEditExecutable=false
if errorlevel 1 goto :failed

echo.
echo ================================================================
echo [OK] اكتمل إنشاء مُثبّت MSI بنجاح.
echo     مجلد الناتج: dist-electron\
echo     ابحث عن ملف ينتهي بالامتداد .msi
echo ================================================================
echo.
pause
exit /b 0

:failed
echo.
echo ================================================================
echo [X] فشل بناء MSI. راجع رسالة الخطأ أعلاه.
echo ================================================================
pause
exit /b 1
