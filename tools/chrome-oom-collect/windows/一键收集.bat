@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "PS1=%~dp0collect-chrome-oom.ps1"
if not exist "%PS1%" set "PS1=%~dp0..\collect-chrome-oom.ps1"
if not exist "%PS1%" (
  echo 找不到 collect-chrome-oom.ps1，请完整解压 zip 后再试。
  pause
  exit /b 1
)

echo ========================================
echo  Chrome 内存不足诊断收集（仅本地）
echo  不会联网下载或上传任何文件
echo ========================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%PS1%"
set ERR=%ERRORLEVEL%

echo.
if %ERR% NEQ 0 (
  echo 收集失败，错误码: %ERR%
) else (
  echo 收集完成。
  echo 请到桌面查看 chrome-oom-diag-时间戳 文件夹，以及其中的 zip。
  explorer "%USERPROFILE%\Desktop"
)
echo.
pause
exit /b %ERR%
