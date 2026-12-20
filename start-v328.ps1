Set-Location $PSScriptRoot
Write-Host 'Open http://127.0.0.1:8765/production-v328.html?dir=left&mu=0.8&env=room'
python -m http.server 8765 --bind 127.0.0.1
