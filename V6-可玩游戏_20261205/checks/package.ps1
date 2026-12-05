$ErrorActionPreference = 'Stop'
$gameRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$projectRoot = Split-Path $gameRoot -Parent
$folderName = Split-Path $gameRoot -Leaf
$zipPath = Join-Path $projectRoot ($folderName + '.zip')
$profiles = @(Get-ChildItem -LiteralPath $PSScriptRoot -Directory -Force | Where-Object { $_.Name.StartsWith('.browser-profile-') })
if ($profiles.Count -gt 0) { throw 'Browser checks are still using a temporary profile.' }
Compress-Archive -LiteralPath $gameRoot -DestinationPath $zipPath -CompressionLevel Optimal -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($zipPath)
$entries = 0
$issues = @()
try {
    foreach ($entry in $zip.Entries) {
        if ($entry.FullName.EndsWith('/')) { continue }
        $localFile = [IO.Path]::GetFullPath((Join-Path $projectRoot $entry.FullName.Replace('/', [IO.Path]::DirectorySeparatorChar)))
        if (-not $localFile.StartsWith($gameRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Unexpected ZIP path.' }
        $stream = $entry.Open()
        $hasher = [Security.Cryptography.SHA256]::Create()
        try { $zipHash = [Convert]::ToHexString($hasher.ComputeHash($stream)) } finally { $stream.Dispose(); $hasher.Dispose() }
        $fileHash = (Get-FileHash -LiteralPath $localFile -Algorithm SHA256).Hash
        if ($zipHash -ne $fileHash) { $issues += $entry.FullName }
        $entries++
    }
} finally { $zip.Dispose() }
if ($issues.Count -gt 0) { throw ('ZIP hash mismatch: ' + ($issues -join ', ')) }
$result = [ordered]@{ pass = $true; file = $zipPath; entries = $entries; bytes = (Get-Item -LiteralPath $zipPath).Length; sha256 = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash; note = 'This verification record is generated after packaging and is not included in the ZIP itself.' }
$result | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'package-check.json') -Encoding utf8
$result | ConvertTo-Json
