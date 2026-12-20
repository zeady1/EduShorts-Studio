$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host 'Open http://127.0.0.1:8765/production-v322.html?dir=left&mu=0.8 in your browser.'
python -m http.server 8765 --bind 127.0.0.1
