@echo off
cd /d "%~dp0"
chcp 65001 > nul
title مشروع دواجن خيرات الرافدين - تشغيل السيرفر وبوابات العمال
color 0A

echo =======================================================================
echo          مشروع دواجن خيرات الرافدين للدواجن والفرز الآلي
echo          مشغل النظام المحلي وخادم بوابات الهواتف والعمال
echo =======================================================================
echo.

:: 1. Try adding Windows Firewall rule silently for port 3000
netsh advfirewall firewall add rule name="Khairat_Poultry_Port_3000" dir=in action=allow protocol=TCP localport=3000 profile=any >nul 2>&1

:: 2. Bypass PowerShell Execution Policy for the process
echo [1/3] فحص البيئة وصلاحيات التشغيل...
powershell -Command "Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force" >nul 2>&1

:: 3. Check node_modules folder existence and clear stale Vite cache
echo.
echo [2/3] فحص حزمة المكتبات المحلية وتنظيف الذاكرة المؤقتة...
if exist "node_modules\.vite\" (
    rd /s /q "node_modules\.vite" 2>nul
)
if not exist "node_modules\" (
    echo [i] المجلد node_modules غير موجود. جاري تثبيت كافة الحزم والمكتبات الآن (npm install)...
    call npm install
    if %errorlevel% neq 0 (
        echo [X] خطأ: تعذر تثبيت المكتبات. يرجى التأكد من توفر Node.js واتصال الشبكة.
        pause
        exit /b %errorlevel%
    )
)

:: 4. Display Local IP and Worker Portal Links
echo.
echo [3/3] جاري تشغيل خادم النظام وبوابات الهواتف على المنفذ 3000...
echo =======================================================================
echo  📱 روابط بوابات الهواتف للعمال عبر شبكة الواي فاي:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i /c:"IPv4"') do (
    for /f "tokens=1" %%b in ("%%a") do (
        echo    - بوابة فرز البيض:      http://%%b:3000/?role=egg_worker
        echo    - بوابة العنابر والدواجن: http://%%b:3000/?role=poultry_worker
        echo    - بوابة معمل العلف:     http://%%b:3000/?role=feed_worker
        echo    - لوحة الإدارة الكاملة: http://%%b:3000/?role=manager
    )
)
echo =======================================================================
echo.

:: Start the browser window after a brief moment to ensure server readiness
powershell -Command "Start-Sleep -Milliseconds 1500; Start-Process msedge -ArgumentList '--app=http://localhost:3000' -ErrorAction SilentlyContinue; if (-not $?) { Start-Process chrome -ArgumentList '--app=http://localhost:3000' -ErrorAction SilentlyContinue; } if (-not $?) { Start-Process 'http://localhost:3000'; }"

call npm run dev

pause
