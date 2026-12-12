@echo off
cd /d "%~dp0"
python --version >nul 2>&1 || (echo Python not found. Install it and tick "Add Python to PATH". & pause & exit /b)
if not exist .venv python -m venv .venv
call .venv\Scripts\activate
python build_sessions_data.py
pip install -q -r requirements.txt
start "" cmd /c "timeout /t 3 >nul & start http://localhost:5000"
python backend\app.py
pause
