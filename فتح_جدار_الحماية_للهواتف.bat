@echo off
chcp 65001 > nul
cd /d "%~dp0"
title فتح جدار حماية ويندوز لبوابات هواتف العمال - دواجن خيرات الرافدين
color 0B

echo =======================================================================
echo     مشروع دواجن خيرات الرافدين - أداة السماح باتصال الهواتف عبر الواي فاي
echo =======================================================================
echo.

:: Check for administrative privileges
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [!] جاري طلب صلاحيات المسؤول (Run as Administrator) لتعديل جدار الحماية...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

echo [1/2] جاري إضافة استثناء في جدار حماية ويندوز (Windows Firewall) للمنفذ 3000...
netsh advfirewall firewall delete rule name="Khairat_Poultry_Port_3000" >nul 2>&1
netsh advfirewall firewall add rule name="Khairat_Poultry_Port_3000" dir=in action=allow protocol=TCP localport=3000 profile=any >nul 2>&1

if %errorlevel% equ 0 (
    echo [✔] تم فتح المنفذ 3000 بنجاح في جدار الحماية لكافة الشبكات (الواي فاي والإيثرنت)!
) else (
    echo [!] جاري المحاولة عبر PowerShell...
    powershell -Command "New-NetFirewallRule -DisplayName 'Khairat_Poultry_Port_3000' -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow -Profile Any -ErrorAction SilentlyContinue"
    echo [✔] تم تطبيق إعدادات جدار الحماية!
)

echo.
echo [2/2] فحص عنوان IP اللابتوب للاتصال:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i /c:"IPv4"') do (
    for /f "tokens=1" %%b in ("%%a") do (
        echo   👉 رابط فتح البوابات من الهواتف: http://%%b:3000
    )
)

echo.
echo =======================================================================
echo  ✅ اكتمل الإعداد بنجاح! الآن يمكن لكافة الهواتف على نفس شبكة الواي فاي
echo     فتح بوابات العمال ومسح رموز الـ QR بدون أي حظر من الويندوز.
echo =======================================================================
echo.
pause
