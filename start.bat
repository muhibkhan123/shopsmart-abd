@echo off
title ShopSmart — Intelligent Price Comparison Platform
chcp 65001 >nul
cd /d "%~dp0"

echo ====================================================================
echo             SHOPSMART FYP AUTO LAUNCHER
echo ====================================================================
echo.

:: 1. Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js install nahi hai ya system PATH me nahi mila!
    echo [ERROR] Node.js is not installed or not found in system PATH.
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: 2. Check if node_modules exists, install if missing
if not exist "node_modules\" (
    echo [INFO] Dependencies install ho rahi hain (npm install)...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Dependencies install karte waqt error aya!
        pause
        exit /b 1
    )
    echo [SUCCESS] Dependencies install ho chuki hain.
    echo.
)

:: 3. Launch default web browser automatically in background
echo [INFO] Browser automatically open ho raha hai: http://localhost:5000 ...
start /b "" cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:5000"

:: 4. Start Node.js Express Backend Server
echo.
echo ====================================================================
echo   Server URL:    http://localhost:5000
echo   API Base:      http://localhost:5000/api
echo   Health Check:  http://localhost:5000/api/health
echo ====================================================================
echo   * Server ko band karne ke liye is window me [Ctrl + C] dabayein *
echo ====================================================================
echo.

node server.js

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Server stop ho gaya ya koi error aya!
)

pause
