$ErrorActionPreference = 'Stop'
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$V336Root = Split-Path -Parent $ScriptDir
$ProjectRoot = Split-Path -Parent $V336Root
$ThreeRoot = Split-Path -Parent $ProjectRoot
$Runtime = Join-Path $V336Root 'runtime'
$PocRoot = Join-Path $ThreeRoot '_Rigby2D-POC-v0.1\EduShorts-Rigby2D-POC-v0.1'
$DemoSource = Join-Path $PocRoot 'public\rigby-demo'
$DemoDest = Join-Path $Runtime 'public\rigby-demo'
$Vite = Join-Path $PocRoot 'node_modules\.bin\vite.cmd'
$Config = Join-Path $Runtime 'vite.config.js'

Write-Host 'EduShorts V3.36 — Rigby2D single-Three-renderer POC' -ForegroundColor Cyan
Write-Host "Project: $ProjectRoot"
Write-Host "POC runtime: $PocRoot"

if (!(Test-Path $DemoSource)) { throw "Rigby evaluation assets not found: $DemoSource. Run the earlier isolated Rigby POC setup first." }
if (!(Test-Path $Vite)) { throw "Vite executable not found: $Vite. The earlier Rigby POC node_modules must be installed." }
if (!(Test-Path (Join-Path $PocRoot 'node_modules\pixi.js'))) { throw 'PixiJS 8.22.0 is missing from the isolated POC node_modules.' }
if (!(Test-Path (Join-Path $PocRoot 'node_modules\@rigby2d\pixi-js'))) { throw 'Rigby2D 0.6.2 is missing from the isolated POC node_modules.' }
if (!(Test-Path $Config)) { throw "Vite config missing: $Config" }

$port = Get-NetTCPConnection -LocalPort 4180 -State Listen -ErrorAction SilentlyContinue
if ($port) { throw 'Port 4180 is already in use. Close the previous V3.36 preview server and retry.' }

New-Item -ItemType Directory -Path $DemoDest -Force | Out-Null
Copy-Item -Path (Join-Path $DemoSource '*') -Destination $DemoDest -Recurse -Force

$env:EDUSHORTS_RIGBY_POC_ROOT = $PocRoot
$command = "cd /d `"$Runtime`" && `"$Vite`" --config `"$Config`" --host 127.0.0.1 --port 4180 --strictPort `"$Runtime`""
Start-Process -FilePath 'cmd.exe' -ArgumentList @('/k', $command) -WindowStyle Normal | Out-Null

$ready = $false
for ($i=0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 500
    try {
        $r = Invoke-WebRequest -Uri 'http://127.0.0.1:4180/' -TimeoutSec 2 -UseBasicParsing
        if ($r.StatusCode -eq 200) { $ready = $true; break }
    } catch { }
}
if (!$ready) { throw 'V3.36 preview server did not become ready. Check the separate CMD window.' }

Start-Process 'http://127.0.0.1:4180/'
Write-Host 'PASS: V3.36 adapter preview ready at http://127.0.0.1:4180/' -ForegroundColor Green
Write-Host 'This test creates one Three.js WebGL context and no PixiJS renderer.'
Write-Host 'NILA is evaluation-only; do not use it in EduShorts production.'
