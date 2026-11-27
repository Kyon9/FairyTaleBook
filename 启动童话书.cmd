@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if not errorlevel 1 (
  node.exe server.cjs --open
  goto :finish
)
set "FAIRY_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%FAIRY_NODE%" (
  "%FAIRY_NODE%" server.cjs --open
  goto :finish
)
echo Install Node.js 18 or newer, then run this launcher again.
:finish
if errorlevel 1 pause

