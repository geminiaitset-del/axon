@echo off
setlocal

cd /d "%~dp0"
call "%~dp0install_full_win.bat"
exit /b %errorlevel%
