$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$out = 'silent-preview-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.mp4'
node production-v333/build-silent.mjs production-v333/example-plan.json $out
if ($LASTEXITCODE -ne 0) { throw 'Silent export failed' }
Write-Host "Saved: $out"
