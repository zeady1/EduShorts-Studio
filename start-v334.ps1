$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
node production-v334/run-qa.mjs
if ($LASTEXITCODE -ne 0) { throw 'Regression suite failed. Review production-v334/regression-qa.json' }
node production-v334/build-silent.mjs dist-v334
if ($LASTEXITCODE -ne 0) { throw 'Silent production export failed.' }
Write-Host 'EduShorts V3.34 silent batch completed. Audio remains deferred.'
