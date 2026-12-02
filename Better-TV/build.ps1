param(
  [string]$Output = '.\build'
)

$ErrorActionPreference = 'Stop'

node --check '.\app\google-tv-setup.js'
if ($LASTEXITCODE -ne 0) {
  throw 'JavaScript validation failed.'
}

New-Item -ItemType Directory -Force -Path $Output | Out-Null
& ares-package '.\app' '.\service' -o $Output
if ($LASTEXITCODE -ne 0) {
  throw 'webOS packaging failed.'
}

Write-Host "Better TV package created in $Output"
