param(
  [Parameter(Mandatory = $true)]
  [string]$InputPath,

  [string]$OutputPath = "tools/output/contactable_customers.csv",

  [int]$Limit = 2,

  [switch]$SendDemo,

  [string]$Endpoint = "https://httpbin.org/post",

  [string]$Message = "Hi from AheadTerra. We have a quick update for you."
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Test-Email {
  param([string]$Value)
  if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
  return [bool]($Value -match '^[^\s@]+@[^\s@]+\.[^\s@]+$')
}

function Normalize-Phone {
  param([string]$Value)
  if ([string]::IsNullOrWhiteSpace($Value)) { return "" }
  $raw = $Value.Trim()
  $digits = ($raw -replace '\D', '')
  if ($digits.Length -lt 7) { return "" }
  if ($raw.StartsWith('+')) { return "+$digits" }
  return $digits
}

function Get-StringValue {
  param($Row, [string[]]$Keys)
  foreach ($k in $Keys) {
    if ($Row.PSObject.Properties.Name -contains $k) {
      $v = [string]$Row.$k
      if (-not [string]::IsNullOrWhiteSpace($v)) {
        return $v.Trim()
      }
    }
  }
  return ""
}

function Find-JsonContact {
  param([string]$JsonText)
  $result = @{ email = ""; phone = "" }
  if ([string]::IsNullOrWhiteSpace($JsonText)) { return $result }

  $trimmed = $JsonText.Trim()
  if (-not (($trimmed.StartsWith('{')) -or ($trimmed.StartsWith('[')))) {
    return $result
  }

  try {
    $obj = $trimmed | ConvertFrom-Json -Depth 100
    $queue = New-Object System.Collections.Queue
    $queue.Enqueue($obj)

    while ($queue.Count -gt 0) {
      $cur = $queue.Dequeue()
      if ($null -eq $cur) { continue }

      if ($cur -is [string]) {
        if (-not $result.email -and (Test-Email $cur)) { $result.email = $cur.Trim() }
        if (-not $result.phone) {
          $p = Normalize-Phone $cur
          if ($p) { $result.phone = $p }
        }
      }
      elseif ($cur -is [System.Collections.IEnumerable] -and -not ($cur -is [string])) {
        foreach ($item in $cur) { $queue.Enqueue($item) }
      }
      elseif ($cur.PSObject -and $cur.PSObject.Properties) {
        foreach ($prop in $cur.PSObject.Properties) { $queue.Enqueue($prop.Value) }
      }

      if ($result.email -and $result.phone) { break }
    }
  }
  catch {
    return $result
  }

  return $result
}

$resolvedInput = Resolve-Path -Path $InputPath
$rawHeader = (Get-Content -Path $resolvedInput -TotalCount 1)
$delimiter = if ($rawHeader -match "`t") { "`t" } else { "," }
$rows = Import-Csv -Path $resolvedInput -Delimiter $delimiter

$emailKeys = @("customer_email", "email", "user_email")
$phoneKeys = @("customer_phone", "phone", "mobile", "msisdn")
$jsonKeys = @("data", "extra_data", "customer_data", "customer_extra_data")

$seen = @{}
$contactable = New-Object System.Collections.Generic.List[object]

foreach ($row in $rows) {
  $customerId = Get-StringValue -Row $row -Keys @("customer_id", "user_id", "id")
  $customerName = Get-StringValue -Row $row -Keys @("customer_name", "name", "username")

  $email = Get-StringValue -Row $row -Keys $emailKeys
  if (-not (Test-Email $email)) { $email = "" }

  $phone = Normalize-Phone (Get-StringValue -Row $row -Keys $phoneKeys)

  if (-not $email -or -not $phone) {
    foreach ($jk in $jsonKeys) {
      if ($row.PSObject.Properties.Name -contains $jk) {
        $nested = Find-JsonContact ([string]$row.$jk)
        if (-not $email -and $nested.email) { $email = $nested.email }
        if (-not $phone -and $nested.phone) { $phone = $nested.phone }
      }
    }
  }

  if (-not $email -and -not $phone) { continue }

  $key = "$email|$phone"
  if ($seen.ContainsKey($key)) { continue }
  $seen[$key] = $true

  $contactable.Add([PSCustomObject]@{
    customer_id = $customerId
    customer_name = $customerName
    customer_email = $email
    customer_phone = $phone
    preferred_channel = if ($email) { "email" } else { "phone" }
  })
}

$resolvedOutput = Join-Path (Get-Location) $OutputPath
$parent = Split-Path -Parent $resolvedOutput
if (-not (Test-Path $parent)) {
  New-Item -ItemType Directory -Path $parent | Out-Null
}

$contactable | Export-Csv -Path $resolvedOutput -NoTypeInformation -Encoding UTF8

Write-Host "Total rows parsed: $($rows.Count)"
Write-Host "Contactable customers: $($contactable.Count)"
Write-Host "Saved contacts to: $resolvedOutput"

$demoBatch = @($contactable | Select-Object -First $Limit)
if ($demoBatch.Count -eq 0) {
  Write-Host "No contactable customers found for demo batch."
  exit 0
}

Write-Host "Demo batch:"
$index = 1
foreach ($c in $demoBatch) {
  Write-Host "$index. id=$($c.customer_id) name=$($c.customer_name) channel=$($c.preferred_channel) email=$($c.customer_email) phone=$($c.customer_phone)"
  $index += 1
}

if ($SendDemo) {
  Write-Host "Sending demo batch to: $Endpoint"
  foreach ($c in $demoBatch) {
    $payload = @{
      customerId = $c.customer_id
      customerName = $c.customer_name
      channel = $c.preferred_channel
      email = $c.customer_email
      phone = $c.customer_phone
      message = $Message
      mode = "demo"
    } | ConvertTo-Json -Depth 5

    $resp = Invoke-RestMethod -Method Post -Uri $Endpoint -Body $payload -ContentType "application/json"

    if ($resp -and $resp.url) {
      Write-Host "customerId=$($c.customer_id) status=200 ok=True endpoint=$($resp.url)"
    } else {
      Write-Host "customerId=$($c.customer_id) status=200 ok=True"
    }
  }
} else {
  Write-Host "Dry run only. Add -SendDemo to post demo payloads."
}

Write-Host "Important: message only customers who provided consent/opt-in."
