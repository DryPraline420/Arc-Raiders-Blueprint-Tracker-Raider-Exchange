@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo       RAIDER EXCHANGE - LOCAL START
echo ========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22.12 or newer from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm included.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing website packages. This requires internet access on first run...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Package installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
echo Starting the website at http://localhost:5173 ...
start "Raider Exchange" cmd /c "timeout /t 3 /nobreak ^>nul ^& start http://localhost:5173"
call npm run dev
pause
