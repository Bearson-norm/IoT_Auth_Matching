@echo off
echo ========================================
echo Production Relay System - Dev Mode
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo.
)

REM Check if nodemon is installed
call npm list nodemon >nul 2>&1
if errorlevel 1 (
    echo Installing nodemon for auto-reload...
    call npm install --save-dev nodemon
    echo.
)

echo Starting server in development mode (auto-reload)...
echo.
echo Server will be available at: http://localhost:3000
echo Press Ctrl+C to stop the server
echo Changes will auto-reload
echo.
echo ========================================
echo.

call npm run dev

pause



