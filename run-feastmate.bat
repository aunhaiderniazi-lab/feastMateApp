@echo off
rem Starts FeastMate: in-memory MongoDB + backend + frontend, opens browser
cd /d D:\feastMateApp-fixed\backend
start /min cmd /c "npm run db"
timeout /t 20 >nul
start /min cmd /c "node server.js"
timeout /t 8 >nul
start /min cmd /c "node D:\feastMateApp-fixed\frontend\node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5173"
timeout /t 12 >nul
start "" http://127.0.0.1:5173/
echo FeastMate is starting up...
