@echo off
rem Starts FeastMate (run this from the repo root): in-memory MongoDB + backend + frontend, opens browser
set "REPO=%~dp0"
cd /d "%REPO%backend"
start /min "FeastMate DB" cmd /c "npm run db"
timeout /t 20 >nul
start /min "FeastMate API" cmd /c "node server.js"
timeout /t 8 >nul
cd /d "%REPO%frontend"
start /min "FeastMate Web" cmd /c "npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 12 >nul
start "" http://127.0.0.1:5173/
echo FeastMate is starting up...
