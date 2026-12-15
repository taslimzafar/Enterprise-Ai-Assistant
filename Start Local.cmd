@echo off
cd /d "%~dp0"
"backend\venv\Scripts\python.exe" start_local.py
if errorlevel 1 pause
