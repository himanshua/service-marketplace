$ErrorActionPreference = 'Continue'
$dest = 'frontend/public/images/wiki'
New-Item -ItemType Directory -Path $dest -Force | Out-Null

$targets = @(
  @{ q = 'military submarine'; out = 'submarine.jpg' },
  @{ q = 'nuclear mushroom cloud'; out = 'mushroom_cloud.jpg' },
  @{ q = 'White House Washington'; out = 'white_house.jpg' },
  @{ q = 'Hindu temple India'; out = 'hindu_temple.jpg' },
  @{ q = 'cathedral church building'; out = 'church_cathedral.jpg' },
  @{ q = 'grand mosque architecture'; out = 'mosque.jpg' },
  @{ q = 'wedding couple photo'; out = 'wedding_couple.jpg' },
  @{ q = 'romantic couple silhouette'; out = 'romantic_couple.jpg' }
)

$creditsPath = 'frontend/public/images/wiki/fascinating_media_credits.json'
$credits = @()
if (Test-Path $creditsPath) {
  $raw = Get-Content $creditsPath -Raw
  if ($raw.Trim().Length -gt 0) { $credits = @($raw | ConvertFrom-Json) }
}

foreach ($t in $targets) {
  $outPath = Join-Path $dest $t.out
  if (Test-Path $outPath) { continue }

  $q = [uri]::EscapeDataString($t.q)
  $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=20&prop=imageinfo|info&iiprop=url|extmetadata&inprop=url&format=json"
  $json = Invoke-RestMethod -Uri $api -Method Get
  if (-not $json.query.pages) {
    Write-Host "No results for $($t.q)"
    continue
  }

  $pages = $json.query.pages.PSObject.Properties.Value | Sort-Object { [int]$_.index }
  $picked = $null
  foreach ($p in $pages) {
    if ($p.imageinfo -and $p.imageinfo[0].url -match '\.(jpg|jpeg|png)$') {
      $picked = $p
      break
    }
  }
  if (-not $picked) { $picked = $pages[0] }

  $ii = $picked.imageinfo[0]
  try {
    Invoke-WebRequest -Uri $ii.url -OutFile $outPath
    $meta = $ii.extmetadata
    $credits += [pscustomobject]@{
      local_file = $t.out
      search_term = $t.q
      commons_title = $picked.title
      source_url = $picked.fullurl
      file_url = $ii.url
      license = $meta.LicenseShortName.value
      author = $meta.Artist.value
      attribution = $meta.AttributionRequired.value
      credit = $meta.Credit.value
    }
    Write-Host "Downloaded $($t.out) from $($picked.title)"
  }
  catch {
    Write-Host "Failed $($t.out): $($_.Exception.Message)"
  }
}

$credits | ConvertTo-Json -Depth 6 | Set-Content -Path $creditsPath -Encoding UTF8
Get-ChildItem $dest | Where-Object { $_.Name -in ($targets.out) } | Select-Object Name, Length | Format-Table -AutoSize
