$data = Get-Content "frontend/app/destinations/destinationData.js" -Raw
$public = Resolve-Path "frontend/public"
$rows = [regex]::Matches($data, '\["([^"]+)",\s*"([^"]+)"[^\]]*?\]')
$items = @{}
foreach ($row in $rows) {
  $slug = $row.Groups[1].Value
  $name = $row.Groups[2].Value
  if (-not $items.ContainsKey($slug)) { $items[$slug] = $name }
}
$working = 0
$missing = 0
foreach ($slug in $items.Keys) {
  $file = Join-Path $public "images/wiki/destinations/$slug.jpg"
  if (Test-Path $file) { $working++ } else { $missing++ }
}
[pscustomobject]@{Total=$items.Count; Working=$working; Missing=$missing} | ConvertTo-Json
