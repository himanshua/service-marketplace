$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$targetDir = 'frontend/public/images/wiki'
$quality = 82L

$files = @(
  'mars_-_august_30_2021_-_flickr_-_kevin_m._gill.png',
  'jupiter_opal_2024.png'
)

$jpegEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' }
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
  [System.Drawing.Imaging.Encoder]::Quality,
  $quality
)

foreach ($name in $files) {
  $src = Join-Path $targetDir $name
  if (-not (Test-Path $src)) {
    Write-Host "Skip missing: $name"
    continue
  }

  $dstName = [System.IO.Path]::GetFileNameWithoutExtension($name) + '.jpg'
  $dst = Join-Path $targetDir $dstName

  $img = $null
  $bmp = $null
  $g = $null

  try {
    $img = [System.Drawing.Image]::FromFile($src)
    $bmp = New-Object System.Drawing.Bitmap($img.Width, $img.Height)
    $bmp.SetResolution($img.HorizontalResolution, $img.VerticalResolution)

    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear([System.Drawing.Color]::White)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.DrawImage($img, 0, 0, $img.Width, $img.Height)

    if (Test-Path $dst) { Remove-Item -Force $dst }
    $bmp.Save($dst, $jpegEncoder, $encoderParams)

    $srcLen = (Get-Item $src).Length
    $dstLen = (Get-Item $dst).Length
    Write-Host ("Converted: {0} ({1:N2} MB -> {2:N2} MB)" -f $name, ($srcLen/1MB), ($dstLen/1MB))
  }
  finally {
    if ($g) { $g.Dispose() }
    if ($bmp) { $bmp.Dispose() }
    if ($img) { $img.Dispose() }
  }
}
