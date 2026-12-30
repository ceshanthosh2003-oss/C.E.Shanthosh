$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:LOCAL_FILM_STUDIO = '1'
$env:NEXT_TELEMETRY_DISABLED = '1'
if (-not (Test-Path -LiteralPath 'node_modules/next')) {
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Could not install packages.' }
}
if (-not (Test-Path -LiteralPath '.next/BUILD_ID')) {
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
}
Write-Host 'Portfolio   http://localhost:3030/'
Write-Host 'Film library   http://localhost:3030/studio'
node.exe node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3030
