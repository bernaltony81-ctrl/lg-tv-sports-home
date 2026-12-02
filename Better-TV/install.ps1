param(
  [Parameter(Mandatory = $true)]
  [string]$DeviceName,
  [string]$Package = '.\build\com.gathin.tvhome_1.27.0_all.ipk'
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Package)) {
  throw "Package not found: $Package"
}

& ares-install --device $DeviceName $Package
& ares-launch --device $DeviceName com.gathin.tvhome

Write-Host 'Installed and launched Better TV 1.27.0.'
