@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" (
 echo Chrome or Microsoft Edge is required.
 pause
 exit /b 1
)
set "ROOT=%~dp0"
set "ROOT=%ROOT:\=/%"
if not exist "%~dp0.local\Temp" mkdir "%~dp0.local\Temp"
set "TEMP=%~dp0.local\Temp"
set "TMP=%TEMP%"
start "" "%BROWSER%" --no-first-run --no-default-browser-check --disable-sync --disable-background-networking --user-data-dir="%~dp0.local\Profile" --disk-cache-dir="%~dp0.local\Cache" --new-window "file:///%ROOT%工业机器人实验室.html#physics"
endlocal
