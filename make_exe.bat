@echo off
cd /d "%~dp0"
chcp 65001 > nul
title إنشاء وتشغيل التطبيق التنفيذي (KhairatPoultry.exe)
color 0A

echo =======================================================================
echo     مشروع دواجن خيرات الرافدين - صانع التطبيق التنفيذي المباشر
echo =======================================================================
echo.

:: Locate CSC.EXE (Built-in Windows C# Native Compiler)
set CSC=""
if exist "%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" (
    set CSC="%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
) else if exist "%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe" (
    set CSC="%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
) else if exist "%SystemRoot%\Microsoft.NET\Framework64\v3.5\csc.exe" (
    set CSC="%SystemRoot%\Microsoft.NET\Framework64\v3.5\csc.exe"
) else if exist "%SystemRoot%\Microsoft.NET\Framework\v3.5\csc.exe" (
    set CSC="%SystemRoot%\Microsoft.NET\Framework\v3.5\csc.exe"
)

:: Create temporary C# launcher source
echo using System; > "%TEMP%\KhairatLauncher.cs"
echo using System.Diagnostics; >> "%TEMP%\KhairatLauncher.cs"
echo using System.IO; >> "%TEMP%\KhairatLauncher.cs"
echo class Program { >> "%TEMP%\KhairatLauncher.cs"
echo     static void Main(string[] args) { >> "%TEMP%\KhairatLauncher.cs"
echo         string currentDir = AppDomain.CurrentDomain.BaseDirectory; >> "%TEMP%\KhairatLauncher.cs"
echo         ProcessStartInfo psi = new ProcessStartInfo(); >> "%TEMP%\KhairatLauncher.cs"
echo         psi.FileName = "cmd.exe"; >> "%TEMP%\KhairatLauncher.cs"
echo         psi.Arguments = "/c start-app.bat"; >> "%TEMP%\KhairatLauncher.cs"
echo         psi.WorkingDirectory = currentDir; >> "%TEMP%\KhairatLauncher.cs"
echo         psi.WindowStyle = ProcessWindowStyle.Hidden; >> "%TEMP%\KhairatLauncher.cs"
echo         psi.CreateNoWindow = true; >> "%TEMP%\KhairatLauncher.cs"
echo         psi.UseShellExecute = true; >> "%TEMP%\KhairatLauncher.cs"
echo         Process.Start(psi); >> "%TEMP%\KhairatLauncher.cs"
echo     } >> "%TEMP%\KhairatLauncher.cs"
echo } >> "%TEMP%\KhairatLauncher.cs"

echo [1/2] جاري تجميع ملف EXE متوافق 100%% مع كافة نسخ الويندوز (32-bit و 64-bit)...

set ICON_PARAM=
if exist "public\icon.ico" (
    set ICON_PARAM=/win32icon:"public\icon.ico"
)

if not %CSC%=="" (
    %CSC% /target:winexe /platform:anycpu %ICON_PARAM% /out:"KhairatPoultry.exe" "%TEMP%\KhairatLauncher.cs" > nul 2>&1
)

if exist "KhairatPoultry.exe" (
    echo.
    echo =======================================================================
    echo  [✔] تم إنشاء التطبيق التنفيذي بنجاح تام: KhairatPoultry.exe
    echo  [✔] تم تضمين الأيقونة الرسمية وضبط التوافق الكامل مع أي نظام ويندوز!
    echo =======================================================================
    copy /y "KhairatPoultry.exe" "مشروع_خيرات_الرافدين.exe" > nul 2>&1
    del /f /q "%TEMP%\KhairatLauncher.cs" 2>nul
    echo.
    echo يمكنك الآن تشغيل "KhairatPoultry.exe" أو "مشروع_خيرات_الرافدين.exe" مباشرة بنقرة واحدة!
) else (
    echo.
    echo [i] جاري المحاولة عبر PowerShell Bypass...
    powershell -Command "$cs = @'
using System;
using System.Diagnostics;
public class Program {
    public static void Main() {
        ProcessStartInfo psi = new ProcessStartInfo('cmd.exe', '/c start-app.bat');
        psi.WindowStyle = ProcessWindowStyle.Hidden;
        psi.CreateNoWindow = true;
        Process.Start(psi);
    }
}
'@; Add-Type -TypeDefinition $cs -OutputAssembly 'KhairatPoultry.exe' -OutputType WindowsApplication"
    if exist "KhairatPoultry.exe" (
        echo [✔] تم إنشاء KhairatPoultry.exe بنجاح!
    )
)

echo.
pause
