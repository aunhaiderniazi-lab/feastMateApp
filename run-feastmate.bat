@echo off
rem Starts FeastMate (run this from the repo root).
rem If backend\.env MONGO_URI is localhost, starts in-memory MongoDB too; otherwise uses remote (Atlas).
set "REPO=%~dp0"
cd /d "%REPO%backend"
for /f "tokens=1,* delims==" %%A in ('findstr /B "MONGO_URI=" .env 2^>nul') do set "MONGO_URI=%%B"
echo %MONGO_URI% | findstr /I "localhost 127.0.0.1" >nul
if %errorlevel%==0 (
  echo Starting local in-memory MongoDB...
  start /min "FeastMate DB" cmd /c "npm run db"
  timeout /t 20 >nul
) else (
  echo Using remote MongoDB (Atlas) from backend\.env; skipping local DB.
)
start /min "FeastMate API" cmd /c "node server.js"
timeout /t 8 >nul
cd /d "%REPO%frontend"
start /min "FeastMate Web" cmd /c "npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 12 >nul
start "" http://127.0.0.1:5173/
echo FeastMate is starting up...
