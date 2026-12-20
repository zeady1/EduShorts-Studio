param([switch]$Render,[ValidateRange(0,3)][int]$Profile=0,[ValidateSet('cartoon','classic-stickman','advanced-stickman')][string]$Style='cartoon',[switch]$Clean,[string]$Font='DejaVuSans.ttf')
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
    node .\production-v340\test-character.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Character tests failed' }
    # The historical regression report is preserved after the existing runner writes it.
    $report=Join-Path $PSScriptRoot 'production-v335\regression-qa.json'
    $old=[IO.File]::ReadAllBytes($report)
    try {
        node .\production-v335\run-qa.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Regression failed' }
    } finally { [IO.File]::WriteAllBytes($report,$old) }
    node .\production-v336\test-rigby-three-adapter.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Adapter contract failed' }
    if ($Render) {
        $env:EDU_STYLE=$Style
        $env:EDU_PROFILE=[string]$Profile
        $env:EDU_FONT=$Font
        $out=Join-Path $PSScriptRoot ('dist-v340-'+$Style+'-'+$Profile+'-'+(Get-Date -Format yyyyMMdd-HHmmss))
        $args2=@('.\production-v340\build.mjs','.\production-v338\sleep24.json',$out)
        if ($Clean) { $args2+='--clean' }
        node @args2
        if ($LASTEXITCODE -ne 0) { throw 'Render failed' }
        Write-Host "Output: $out"
    }
    Write-Host 'V3.40 character preview checks complete. Visual/contact approval remains pending.'
} finally { Pop-Location }
