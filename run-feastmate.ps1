# Starts the FeastMate app. 
# - If backend/.env MONGO_URI points to localhost, starts in-memory MongoDB too.
# - If MONGO_URI points to Atlas/remote, skips local MongoDB.
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File .\run-feastmate.ps1
$repo = $PSScriptRoot
$backend = Join-Path $repo "backend"
$frontend = Join-Path $repo "frontend"

$envPath = Join-Path $backend ".env"
$mongoUri = ""
if (Test-Path $envPath) {
  $m = Select-String -Path $envPath -Pattern '^MONGO_URI=(.*)$' | Select-Object -First 1
  if ($m) { $mongoUri = $m.Matches.Groups[1].Value.Trim() }
}
$useLocalDb = ($mongoUri -eq "" -or $mongoUri -match 'localhost|127\.0\.0\.1')

if ($useLocalDb) {
  Write-Host "Starting local in-memory MongoDB..."
  Start-Process -FilePath "npm.cmd" -ArgumentList @("run", "db") -WorkingDirectory $backend -WindowStyle Hidden -PassThru | Out-Null
  Start-Sleep -Seconds 20
} else {
  Write-Host "Using remote MongoDB (Atlas) from backend/.env; skipping local DB."
}

# Backend
Start-Process -FilePath "node" -ArgumentList @("server.js") -WorkingDirectory $backend -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 8

# Frontend
Start-Process -FilePath "node" -ArgumentList @("node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173") -WorkingDirectory $frontend -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 12

Start-Process "http://127.0.0.1:5173/"
Write-Host "FeastMate is starting up..."
