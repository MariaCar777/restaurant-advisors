@echo off
rem Double-click to open Restaurant Advisors on this laptop.
rem Edit CLIENT below to switch restaurants (folder name inside clients\). Leave empty for the demo.
set CLIENT=llaneros
cd /d "%~dp0"
rem Get the latest version of the experts and the app (skipped if offline or git is missing; your clients folder is never touched).
if exist ".git\" (where git >nul 2>nul && (git pull --ff-only --quiet || echo Could not update; opening the version already on this laptop.))
where node >nul 2>nul || (echo Node.js is not installed. Get the LTS version from https://nodejs.org and try again. & pause & exit /b 1)
if not exist "clients\%CLIENT%\" (
  echo No folder clients\%CLIENT%\ yet. Copy clients\example to clients\%CLIENT% and fill it in.
  echo Opening the demo team instead.
  set CLIENT=
)
node scripts\local.mjs %CLIENT%
pause
