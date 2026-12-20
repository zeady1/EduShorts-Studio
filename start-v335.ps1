$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host 'EduShorts V3.35 - Character Body Design' -ForegroundColor Cyan
node .\production-v335\run-qa.mjs
if ($LASTEXITCODE -ne 0) { throw 'Regression tests failed. Preview build stopped.' }
node .\production-v335\build-body-preview.mjs .\dist-v335
if ($LASTEXITCODE -ne 0) { throw 'Character body preview build failed.' }
node .\production-v335\build-body-sheet.mjs .\dist-v335
if ($LASTEXITCODE -ne 0) { throw 'Character turnaround sheet build failed.' }
Write-Host 'V3.35 body design tests and silent preview completed.' -ForegroundColor Green
