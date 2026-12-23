@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 24 LTS from https://nodejs.org and retry. & pause & exit /b 1)
node server.mjs --open
if errorlevel 1 pause
