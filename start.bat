@echo off
setlocal
cd /d "%~dp0"
title ShopSmart Launcher

echo ====================================================================
echo             SHOPSMART FYP AUTO LAUNCHER
echo ====================================================================
echo.

:: 1. Check Node.js (with fallback to default install paths)
where node >nul 2>nul
if errorlevel 1 (
    if exist "%ProgramFiles%\nodejs\node.exe" (
        set "PATH=%ProgramFiles%\nodejs;%PATH%"
    ) else if exist "%ProgramFiles(x86)%\nodejs\node.exe" (
        set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
    ) else if exist "%LocalAppData%\Programs\node\node.exe" (
        set "PATH=%LocalAppData%\Programs\node;%PATH%"
    )
)

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js install nahi hai ya PATH me nahi mila!
    echo [ERROR] Node.js is not installed or not found in system PATH.
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: 2. Check node_modules
if not exist "node_modules\" (
    echo [INFO] Dependencies install ho rahi hain, please wait...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Dependencies install karte waqt error aya!
        pause
        exit /b 1
    )
    echo [SUCCESS] Dependencies install ho chuki hain.
    echo.
)

:: 3. Launch browser in background
echo [INFO] Browser open ho raha hai: http://localhost:5000 ...
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:5000"

:: 4. Start Server
echo.
echo ====================================================================
echo   Server URL:    http://localhost:5000
echo   API Base:      http://localhost:5000/api
echo   Health Check:  http://localhost:5000/api/health
echo ====================================================================
echo   Server band karne ke liye is window me [Ctrl + C] dabayein
echo ====================================================================
echo.

node server.js
if errorlevel 1 (
    echo.
    echo [ERROR] Server stop ho gaya ya koi error aya!
)

pause
