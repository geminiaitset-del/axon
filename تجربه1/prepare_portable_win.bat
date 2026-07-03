@echo off
setlocal
cd /d "%~dp0"

echo [1/4] Checking Python venv...
if exist "server\venv\Scripts\python.exe" (
  set "PY_OK=1"
) else if exist "server\.venv\Scripts\python.exe" (
  set "PY_OK=1"
) else (
  echo [ERROR] Python venv not found in server\venv or server\.venv
  echo Run server\setup.bat first.
  exit /b 1
)

echo [2/4] Checking web dependencies...
if not exist "web\node_modules\next\dist\bin\next" (
  echo [ERROR] web dependencies missing.
  echo Run: cd web ^&^& pnpm install
  exit /b 1
)

echo [3/4] Copying local Node runtime...
for /f "delims=" %%i in ('where node 2^>nul') do (
  set "NODE_EXE=%%i"
  goto :node_found
)

echo [ERROR] Node executable not found in PATH.
echo Install Node once on build machine, then rerun this script.
exit /b 1

:node_found
if not exist "runtimes\node" mkdir "runtimes\node"
copy /Y "%NODE_EXE%" "runtimes\node\node.exe" >nul
if errorlevel 1 (
  echo [ERROR] Failed to copy Node runtime.
  exit /b 1
)

echo [4/4] Portable runtime is ready.
echo You can now copy this project folder to another Windows machine and run start.bat without downloads.
exit /b 0
