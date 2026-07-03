@echo off
REM AXON 369 server setup for Windows (USB webcam testing, before deploying to Pi)
cd /d "%~dp0"

python -m venv venv
call venv\Scripts\activate.bat
python -m pip install --upgrade pip wheel
pip install -r requirements.txt

if not exist .env (
  copy .env.example .env
  echo .env created — edit it and add OPENROUTER_API_KEY
)

echo.
echo Setup complete. Run:
echo   venv\Scripts\activate.bat
echo   uvicorn main:app --host 0.0.0.0 --port 8000
