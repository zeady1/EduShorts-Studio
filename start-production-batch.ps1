Set-Location $PSScriptRoot
Write-Host 'Open http://127.0.0.1:8765/production-batch-preview.html'
python -m http.server 8765 --bind 127.0.0.1
