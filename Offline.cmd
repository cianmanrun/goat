@echo off
setlocal
cd /d "%~dp0"
where py.exe >nul 2>&1
if errorlevel 1 (
  python.exe -B server.py --port 4790 --offline --open
) else (
  py.exe -3 -B server.py --port 4790 --offline --open
)
if errorlevel 1 pause
