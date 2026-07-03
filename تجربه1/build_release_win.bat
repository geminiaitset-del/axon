@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\release\build_release_win.ps1"
exit /b %errorlevel%
