@echo off
title NEUROX Server
cd /d "%~dp0"
where python >nul 2>nul || (echo Python was not found. Install it from python.org and tick "Add to PATH". & pause & exit /b)
python -c "import flask" 2>nul || python -m pip install flask
python app.py
pause
