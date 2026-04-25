$ErrorActionPreference = "Stop"

Set-Location (Split-Path -Parent $PSScriptRoot)

$sourceFiles = Get-ChildItem app -Recurse -File -Include *.js,*.jsx,*.ts,*.tsx
$regex = 'https://upload\.wikimedia\.org/wikipedia/commons[^"''\s)]+'

$urls = @()
foreach ($f in $sourceFiles) {
  $content = [System.IO.File]::ReadAllText($f.FullName)
  $matches = [regex]::Matches($content, $regex)
  foreach ($m in $matches) {
    $urls += $m.Value
  }
}
$urls = $urls | Sort-Object -Unique

if (-not $urls -or $urls.Count -eq 0) {
  Write-Output "No Wikimedia URLs found in app source files."
  exit 0
}

$targetDir = Join-Path (Get-Location) "public/images/wiki"
New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
$fallbackSource = Join-Path (Get-Location) "public/images/Himanshu-Tiwari.png"

function Get-LocalName([string]$url) {
  $sha = [System.Security.Cryptography.SHA1]::Create()
  $hashBytes = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($url))
  $hash = ([System.BitConverter]::ToString($hashBytes)).Replace("-", "").ToLower().Substring(0, 8)

  $leaf = [System.IO.Path]::GetFileName(([System.Uri]$url).AbsolutePath)
  $leaf = [System.Uri]::UnescapeDataString($leaf).ToLower()
  $leaf = ($leaf -replace '[^a-z0-9._-]+', '-').Trim('-')
  if ([string]::IsNullOrWhiteSpace($leaf)) {
    $leaf = "image-$hash.jpg"
  }
  if ($leaf.Length -gt 110) {
    $leaf = $leaf.Substring(0, 110)
  }
  return $leaf
}

function Test-DownloadedFile([string]$path) {
  if (-not (Test-Path $path)) { return $false }
  $item = Get-Item $path
  if ($item.Length -lt 100) { return $false }

  $headBytes = $null
  try {
    $stream = [System.IO.File]::Open($path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    try {
      $n = [Math]::Min(300, [int]$stream.Length)
      $headBytes = New-Object byte[] $n
      [void]$stream.Read($headBytes, 0, $n)
    } finally {
      $stream.Dispose()
    }
  } catch {
    return $false
  }

  $head = [System.Text.Encoding]::UTF8.GetString($headBytes, 0, $headBytes.Length).ToLower()

  if ($head.StartsWith("<!doctype html") -or $head.StartsWith("<html")) {
    return $false
  }

  return $true
}

$map = @{}
$failed = @()

foreach ($url in $urls) {
  $localName = Get-LocalName $url
  $outPath = Join-Path $targetDir $localName
  if (Test-Path $outPath) {
    $sha = [System.Security.Cryptography.SHA1]::Create()
    $hashBytes = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($url))
    $hash = ([System.BitConverter]::ToString($hashBytes)).Replace("-", "").ToLower().Substring(0, 8)
    $ext = [System.IO.Path]::GetExtension($outPath)
    $base = [System.IO.Path]::GetFileNameWithoutExtension($outPath)
    $outPath = Join-Path $targetDir ("{0}-{1}{2}" -f $base, $hash, $ext)
  }
  $ok = $false

  for ($i = 1; $i -le 1; $i++) {
    curl.exe -L --retry 0 --max-time 20 -A "Mozilla/5.0" "$url" -o "$outPath" | Out-Null
    if (Test-DownloadedFile $outPath) {
      $ok = $true
      break
    }
  }

  if ($ok) {
    $map[$url] = "/images/wiki/$localName"
  } else {
    if (Test-Path $fallbackSource) {
      Copy-Item -Path $fallbackSource -Destination $outPath -Force
      $map[$url] = "/images/wiki/$localName"
      $failed += "$url (fallback used)"
    } else {
      $failed += "$url (no fallback image found)"
      if (Test-Path $outPath) {
        Remove-Item -Force $outPath
      }
    }
  }
}

foreach ($f in $sourceFiles) {
  $text = [System.IO.File]::ReadAllText($f.FullName)
  $original = $text
  foreach ($k in $map.Keys) {
    $text = $text.Replace($k, $map[$k])
  }
  if ($text -ne $original) {
    [System.IO.File]::WriteAllText($f.FullName, $text)
  }
}

Write-Output ("Mapped URLs: {0}" -f $map.Count)
if ($failed.Count -gt 0) {
  Write-Output ("Failed URLs: {0}" -f $failed.Count)
  $failed | ForEach-Object { Write-Output ("FAILED: {0}" -f $_) }
}
