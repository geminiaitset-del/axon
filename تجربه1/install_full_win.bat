@echo off
setlocal EnableExtensions

cd /d "%~dp0"

echo ==========================================
echo AXON 369 full installer for Windows
echo ==========================================
echo.

where winget >nul 2>nul
if errorlevel 1 (
  echo [WARN] winget not found. Automatic dependency install may be limited.
)

where python >nul 2>nul
if errorlevel 1 (
  echo [INFO] Python not found. Trying to install Python 3.11...
  where winget >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] winget is required to auto-install Python.
    echo Install Python 3.11+ manually, then rerun this file.
    exit /b 1
  )
  winget install -e --id Python.Python.3.11 --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo [ERROR] Failed to install Python.
    exit /b 1
  )
)

where node >nul 2>nul
if errorlevel 1 (
  echo [INFO] Node.js not found. Trying to install Node.js LTS...
  where winget >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] winget is required to auto-install Node.js.
    echo Install Node.js LTS manually, then rerun this file.
    exit /b 1
  )
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo [ERROR] Failed to install Node.js.
    exit /b 1
  )
)

echo [INFO] Refreshing PATH for current shell...
set "PATH=%PATH%;%LocalAppData%\Programs\Python\Python311;%LocalAppData%\Programs\Python\Python311\Scripts;%ProgramFiles%\nodejs"

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Python is still not available in PATH.
  echo Close this terminal and run install_full_win.bat again.
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is still not available in PATH.
  echo Close this terminal and run install_full_win.bat again.
  exit /b 1
)

where pnpm >nul 2>nul
if errorlevel 1 (
  echo [INFO] pnpm not found. Trying corepack...
  where corepack >nul 2>nul
  if errorlevel 1 (
    echo [INFO] corepack not found. Installing pnpm globally with npm...
    call npm install -g pnpm
    if errorlevel 1 (
      echo [ERROR] Failed to install pnpm.
      exit /b 1
    )
  ) else (
    call corepack enable
    call corepack prepare pnpm@latest --activate
  )
)

where pnpm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] pnpm is not available.
  exit /b 1
)

echo.
echo [STEP] Installing backend dependencies...
cd /d "%~dp0server"

if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv
  if errorlevel 1 (
    echo [ERROR] Failed to create server virtual environment.
    exit /b 1
  )
)

call ".venv\Scripts\python.exe" -m pip install --upgrade pip wheel
if errorlevel 1 (
  echo [ERROR] Failed to upgrade pip/wheel.
  exit /b 1
)

call ".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
  echo [ERROR] Failed to install backend requirements.
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo [INFO] Created server\.env from template.
)

echo.
echo [STEP] Installing frontend dependencies...
cd /d "%~dp0web"
call pnpm install
if errorlevel 1 (
  echo [ERROR] Failed to install frontend dependencies.
  exit /b 1
)

echo.
echo ==========================================
echo Installation completed successfully.
echo Next step: run run_project.bat
echo ==========================================
echo.
pause
exit /b 0
