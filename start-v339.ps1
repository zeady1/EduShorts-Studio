param([ValidateSet('cartoon','classic-stickman','advanced-stickman')][string]$Style='cartoon',[switch]$Render,[switch]$Clean,[string]$Font='')
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
node .\production-v336\run-v336-qa.mjs
if($LASTEXITCODE -ne 0){throw 'QA failed'}
if($Render){
 $env:EDU_STYLE=$Style
 if(!$Font){$candidates=@("$env:WINDIR\Fonts\arial.ttf","$env:WINDIR\Fonts\NotoSansArabic-Regular.ttf");$Font=$candidates | Where-Object {Test-Path $_} | Select-Object -First 1}
 if(!$Font -or !(Test-Path $Font)){throw 'Specify a local Arabic font with -Font'}
 $env:EDU_FONT=$Font
 $argsList=@('.\production-v338\build.mjs','.\production-v338\sleep24.json',"dist-v338-$Style")
 if($Clean){$argsList+='--clean'}
 & node @argsList
 if($LASTEXITCODE -ne 0){throw 'Render failed'}
}
Write-Host 'QA completed. Rigby native retarget and final speech remain unapproved.'
