@echo off
setlocal

cd /d "%~dp0"

if not exist "server\.venv\Scripts\python.exe" if not exist "server\venv\Scripts\python.exe" (
  echo [ERROR] Backend environment not found.
  echo Run install_full_win.bat first.
  pause
  exit /b 1
)

if not exist "web\node_modules\next\dist\bin\next" (
  echo [ERROR] Frontend dependencies not found.
  echo Run install_full_win.bat first.
  pause
  exit /b 1
)

call "%~dp0start.bat"
exit /b %errorlevel%
