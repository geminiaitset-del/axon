param(
  [int]$ServerPort = 8000,
  [int]$WebPort = 3000
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverDir = Join-Path $root "server"
$webDir = Join-Path $root "web"
$logsDir = Join-Path $root "logs"
New-Item -ItemType Directory -Force -Path $logsDir | Out-Null

function Resolve-ServerPython {
  param([string]$ServerPath)

  $candidates = @(
    (Join-Path $ServerPath "venv\Scripts\python.exe"),
    (Join-Path $ServerPath ".venv\Scripts\python.exe")
  )

  foreach ($p in $candidates) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

function Resolve-NodeExe {
  param([string]$RootPath)

  $bundled = Join-Path $RootPath "runtimes\node\node.exe"
  if (Test-Path $bundled) { return $bundled }

  $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
  if ($nodeCmd) { return $nodeCmd.Source }
  return $null
}

function Wait-HttpReady {
  param(
    [Parameter(Mandatory = $true)][string]$Url,
    [int]$TimeoutSec = 45,
    [int]$RequestTimeoutSec = 2
  )

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  while ($sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
    try {
      $null = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $RequestTimeoutSec
      return $true
    } catch {
      Start-Sleep -Milliseconds 700
    }
  }
  return $false
}

$pythonExe = Resolve-ServerPython -ServerPath $serverDir
if (-not $pythonExe) {
  Write-Host "[ERROR] Python venv not found in server/venv or server/.venv" -ForegroundColor Red
  Write-Host "Run server\setup.bat first." -ForegroundColor Yellow
  exit 1
}

$nextBin = Join-Path $webDir "node_modules\next\dist\bin\next"
if (-not (Test-Path $nextBin)) {
  Write-Host "[ERROR] Next.js dependencies not found in web/node_modules" -ForegroundColor Red
  Write-Host "Run pnpm install inside web first." -ForegroundColor Yellow
  exit 1
}

$nodeExe = Resolve-NodeExe -RootPath $root
if (-not $nodeExe) {
  Write-Host "[ERROR] Node runtime not found." -ForegroundColor Red
  Write-Host "Install Node or add bundled runtime at runtimes/node/node.exe" -ForegroundColor Yellow
  exit 1
}

$serverLog = Join-Path $logsDir "server.log"
$serverErrLog = Join-Path $logsDir "server.err.log"
$webLog = Join-Path $logsDir "web.log"
$webErrLog = Join-Path $logsDir "web.err.log"
$webBuildId = Join-Path $webDir ".next\BUILD_ID"

Write-Host "Starting backend on port $ServerPort..."
$serverProc = Start-Process -FilePath $pythonExe `
  -ArgumentList @("-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "$ServerPort") `
  -WorkingDirectory $serverDir `
  -RedirectStandardOutput $serverLog `
  -RedirectStandardError $serverErrLog `
  -PassThru

Write-Host "Starting frontend on port $WebPort..."
$webArgs = "`"$nextBin`" dev -p $WebPort"
if (Test-Path $webBuildId) {
  $webArgs = "`"$nextBin`" start -p $WebPort"
}

$webProc = Start-Process -FilePath $nodeExe `
  -ArgumentList $webArgs `
  -WorkingDirectory $webDir `
  -RedirectStandardOutput $webLog `
  -RedirectStandardError $webErrLog `
  -PassThru

$serverOk = Wait-HttpReady -Url "http://localhost:$ServerPort/health" -TimeoutSec 70 -RequestTimeoutSec 3
$webOk = Wait-HttpReady -Url "http://localhost:$WebPort" -TimeoutSec 150 -RequestTimeoutSec 10

if (-not $serverOk -or -not $webOk) {
  Write-Host "[ERROR] One or more services failed readiness checks." -ForegroundColor Red
  Write-Host "Check logs:" -ForegroundColor Yellow
  Write-Host "  $serverLog"
  Write-Host "  $serverErrLog"
  Write-Host "  $webLog"
  Write-Host "  $webErrLog"
  try { if ($serverProc -and -not $serverProc.HasExited) { Stop-Process -Id $serverProc.Id -Force } } catch {}
  try { if ($webProc -and -not $webProc.HasExited) { Stop-Process -Id $webProc.Id -Force } } catch {}
  exit 1
}

Start-Process "http://localhost:$WebPort"

Write-Host ""
Write-Host "AXON 369 is running." -ForegroundColor Green
Write-Host "Backend: http://localhost:$ServerPort"
Write-Host "Frontend: http://localhost:$WebPort"
Write-Host "Server PID: $($serverProc.Id)"
Write-Host "Web PID:    $($webProc.Id)"
Write-Host "Logs:"
Write-Host "  $serverLog"
Write-Host "  $serverErrLog"
Write-Host "  $webLog"
Write-Host "  $webErrLog"
Write-Host ""
Write-Host "Press any key to stop all services..."
try {
  [void][System.Console]::ReadKey($true)
} catch {
  Write-Host "Running in non-interactive mode. Services will keep running. Stop the process/task to stop services."
  while ($true) {
    Start-Sleep -Seconds 60
  }
}

Write-Host "Stopping services..."
try { if ($webProc -and -not $webProc.HasExited) { Stop-Process -Id $webProc.Id -Force } } catch {}
try { if ($serverProc -and -not $serverProc.HasExited) { Stop-Process -Id $serverProc.Id -Force } } catch {}
Write-Host "Done."
