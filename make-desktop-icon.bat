@echo off
rem Run once: puts a "Restaurant Advisors" icon on your desktop that opens the app.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$d=[Environment]::GetFolderPath('Desktop'); $s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Restaurant Advisors.lnk'));" ^
  "$s.TargetPath=(Join-Path '%~dp0' 'start-local.bat'); $s.WorkingDirectory='%~dp0'; $s.IconLocation=(Join-Path '%~dp0' 'assets\advisors.ico');" ^
  "$s.Description='Open Restaurant Advisors on this laptop'; $s.Save()"
if errorlevel 1 (echo Could not create the icon. & pause & exit /b 1)
echo Done: "Restaurant Advisors" is on your desktop.
pause
