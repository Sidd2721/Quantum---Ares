@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PYTHON_BIN=.venv311\Scripts\python.exe"
if not exist "%PYTHON_BIN%" set "PYTHON_BIN=.venv\Scripts\python.exe"
"%PYTHON_BIN%" -u scripts\run_local.py
if errorlevel 1 (
    echo Startup failed. Check the messages above.
    pause
    exit /b 1
)
