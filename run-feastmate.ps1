# Starts the FeastMate app: in-memory MongoDB + backend + frontend, then opens the browser.
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File .\run-feastmate.ps1
$repo = $PSScriptRoot
$backend = Join-Path $repo "backend"
$frontend = Join-Path $repo "frontend"

# 1. In-memory MongoDB (background)
Start-Process -FilePath "npm.cmd" -ArgumentList @("run", "db") -WorkingDirectory $backend -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 20

# 2. Backend
Start-Process -FilePath "node" -ArgumentList @("server.js") -WorkingDirectory $backend -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 8

# 3. Frontend
Start-Process -FilePath "node" -ArgumentList @("node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173") -WorkingDirectory $frontend -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 12

Start-Process "http://127.0.0.1:5173/"
Write-Host "FeastMate is starting up..."
