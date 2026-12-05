$ErrorActionPreference = 'Stop'
$versionRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$projectRoot = Split-Path $versionRoot -Parent
$zipPath = Join-Path $projectRoot 'V6-微信小游戏_20261206.zip'
$profiles = @(Get-ChildItem -LiteralPath (Join-Path $versionRoot 'checks') -Directory -Force | Where-Object { $_.Name.StartsWith('.browser-profile-') })
if ($profiles.Count -gt 0) { throw 'Wait for the verification browser to exit before packaging.' }
$inputs = @('wechat','shared','tools','checks','previews','README.md') | ForEach-Object { Join-Path $versionRoot $_ }
Compress-Archive -LiteralPath $inputs -DestinationPath $zipPath -CompressionLevel Optimal -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($zipPath)
$count = 0
try {
    foreach ($entry in $zip.Entries) {
        if ($entry.FullName.EndsWith('/')) { continue }
        $actual = [IO.Path]::GetFullPath((Join-Path $versionRoot $entry.FullName.Replace('/', [IO.Path]::DirectorySeparatorChar)))
        if (-not $actual.StartsWith($versionRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Unexpected archive path.' }
        $stream = $entry.Open()
        $hasher = [Security.Cryptography.SHA256]::Create()
        try { $zipHash = [Convert]::ToHexString($hasher.ComputeHash($stream)) } finally { $stream.Dispose(); $hasher.Dispose() }
        if ($zipHash -ne (Get-FileHash -LiteralPath $actual -Algorithm SHA256).Hash) { throw ('Archive mismatch: ' + $entry.FullName) }
        $count++
    }
} finally { $zip.Dispose() }
$result = [ordered]@{ pass = $true; file = $zipPath; entries = $count; bytes = (Get-Item -LiteralPath $zipPath).Length; sha256 = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash; importDirectory = 'wechat'; note = 'Generated after ZIP creation; this check record is not included in the ZIP itself.' }
$result | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $versionRoot 'checks\package-check.json') -Encoding utf8
$result | ConvertTo-Json
