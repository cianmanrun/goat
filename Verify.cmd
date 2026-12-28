@echo off
setlocal
cd /d "%~dp0"
where py.exe >nul 2>&1
if errorlevel 1 (
  python.exe -B verify.py 
) else (
  py.exe -3 -B verify.py 
)
if errorlevel 1 pause
pause
