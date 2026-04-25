$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$targetDir = 'frontend/public/images/wiki'
$quality = 78L
$maxWidth = 2200
$minBytes = 900KB

if (-not (Test-Path $targetDir)) {
	throw "Target folder not found: $targetDir"
}

$jpegEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
	Where-Object { $_.MimeType -eq 'image/jpeg' }

$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
	[System.Drawing.Imaging.Encoder]::Quality,
	$quality
)

$allFiles = Get-ChildItem $targetDir -File | Where-Object { $_.Extension -match '^(?i)\.(jpg|jpeg)$' }
$targets = $allFiles | Where-Object { $_.Length -ge $minBytes }

$summary = [ordered]@{
	scanned = $allFiles.Count
	targeted = $targets.Count
	optimized = 0
	skipped = 0
	beforeBytes = 0L
	afterBytes = 0L
}

$summary.beforeBytes = ($targets | Measure-Object Length -Sum).Sum

foreach ($file in $targets) {
	$tmp = Join-Path $file.DirectoryName ("__opt_" + [Guid]::NewGuid().ToString('N') + '.jpg')
	$original = $null
	$bitmap = $null
	$graphics = $null

	try {
		$original = [System.Drawing.Image]::FromFile($file.FullName)

		$newWidth = [Math]::Min($original.Width, $maxWidth)
		$newHeight = [int][Math]::Round($original.Height * ($newWidth / [double]$original.Width))

		$bitmap = New-Object System.Drawing.Bitmap($newWidth, $newHeight)
		$bitmap.SetResolution($original.HorizontalResolution, $original.VerticalResolution)

		$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
		$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
		$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
		$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
		$graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
		$graphics.DrawImage($original, 0, 0, $newWidth, $newHeight)

		$bitmap.Save($tmp, $jpegEncoder, $encoderParams)

		$tmpLen = (Get-Item $tmp).Length

		if ($tmpLen -lt $file.Length) {
			if ($graphics) { $graphics.Dispose(); $graphics = $null }
			if ($bitmap) { $bitmap.Dispose(); $bitmap = $null }
			if ($original) { $original.Dispose(); $original = $null }

			Copy-Item -Force $tmp $file.FullName
			Remove-Item -Force $tmp
			$summary.optimized++
			Write-Host ("Optimized: {0} ({1:N2} MB -> {2:N2} MB)" -f $file.Name, ($file.Length / 1MB), ($tmpLen / 1MB))
		}
		else {
			Remove-Item -Force $tmp
			$summary.skipped++
			Write-Host ("Skipped:   {0} (no gain)" -f $file.Name)
		}
	}
	catch {
		if (Test-Path $tmp) { Remove-Item -Force $tmp }
		$summary.skipped++
		Write-Host ("Failed:    {0} ({1})" -f $file.Name, $_.Exception.Message)
		if ($_.InvocationInfo -and $_.InvocationInfo.PositionMessage) {
			Write-Host ($_.InvocationInfo.PositionMessage)
		}
	}
	finally {
		if ($graphics) { $graphics.Dispose() }
		if ($bitmap) { $bitmap.Dispose() }
		if ($original) { $original.Dispose() }
	}
}

$updatedTargets = Get-ChildItem $targetDir -File | Where-Object {
	$_.Extension -match '^(?i)\.(jpg|jpeg)$' -and $_.Length -ge $minBytes
}

$summary.afterBytes = ($updatedTargets | Measure-Object Length -Sum).Sum
$savedBytes = [Math]::Max(0, $summary.beforeBytes - $summary.afterBytes)

Write-Host ''
Write-Host 'Optimization Summary'
Write-Host ('Scanned JPG/JPEG: {0}' -f $summary.scanned)
Write-Host ('Targeted (>= {0} KB): {1}' -f [int]($minBytes / 1KB), $summary.targeted)
Write-Host ('Optimized: {0}' -f $summary.optimized)
Write-Host ('Skipped/Failed: {0}' -f $summary.skipped)
Write-Host ('Saved: {0:N2} MB' -f ($savedBytes / 1MB))
