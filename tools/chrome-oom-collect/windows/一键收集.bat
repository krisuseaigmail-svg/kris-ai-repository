@echo off
chcp 936 >nul
cd /d "%~dp0"

set "PS1=%~dp0collect-chrome-oom.ps1"
if not exist "%PS1%" set "PS1=%~dp0..\collect-chrome-oom.ps1"
if not exist "%PS1%" (
  echo [ERROR] collect-chrome-oom.ps1 not found. Please unzip the full package.
  echo [错误] 找不到 collect-chrome-oom.ps1，请完整解压后再试。
  pause
  exit /b 1
)

echo ========================================
echo  Chrome OOM local collector
echo  Chrome 内存不足诊断收集（仅本地）
echo  No network download/upload
echo  不会联网下载或上传
echo ========================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%PS1%"
set ERR=%ERRORLEVEL%

echo.
if %ERR% NEQ 0 (
  echo Collect failed / 收集失败, code=%ERR%
) else (
  echo Done / 收集完成.
  echo Check Desktop folder chrome-oom-diag-* and the zip inside.
  echo 请到桌面查看 chrome-oom-diag-时间戳 文件夹及其中的 zip。
  explorer "%USERPROFILE%\Desktop"
)
echo.
pause
exit /b %ERR%
