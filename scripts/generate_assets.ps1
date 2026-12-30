# Strictly READ-ONLY on source folder: C:\Users\khali\Documents\nm school final
# Generates low-quality thumbnails (max 480px, JPEG q=62) and JSON manifests into the project folder.

param(
    [string]$SourceRoot = "$env:USERPROFILE\Documents\nm school final",
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot),
    [int]$MaxThumbSize = 480,
    [int]$JpegQuality = 62
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$photosSource = Join-Path $SourceRoot "P"
$videosSource = Join-Path $SourceRoot "FINAL DANCE"
$fullMoviePath = Join-Path $SourceRoot "NM FINAL.mp4"

$thumbsDir = Join-Path $ProjectRoot "assets\thumbs"
$dataDir = Join-Path $ProjectRoot "assets\data"
New-Item -ItemType Directory -Force -Path $thumbsDir | Out-Null
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

# JPEG encoder with explicit quality
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq "image/jpeg" } | Select-Object -First 1
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality, [long]$JpegQuality
)

function Rotate-ByExif([System.Drawing.Image]$img) {
    $propId = 0x0112
    if ($img.PropertyIdList -contains $propId) {
        $orientation = $img.GetPropertyItem($propId).Value[0]
        switch ($orientation) {
            2 { $img.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
            3 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
            4 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipX) }
            5 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
            6 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
            7 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
            8 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
        }
    }
}

Write-Host "Scanning photos in: $photosSource (read-only)"
$photoFiles = Get-ChildItem -LiteralPath $photosSource -File |
    Where-Object { $_.Extension -match '\.(jpg|jpeg|png|webp)$' } |
    Sort-Object Name

$totalPhotos = $photoFiles.Count
$photosList = New-Object System.Collections.Generic.List[object]
$index = 0

foreach ($file in $photoFiles) {
    $index++
    $thumbName = [System.IO.Path]::GetFileNameWithoutExtension($file.Name) + ".jpg"
    $thumbPath = Join-Path $thumbsDir $thumbName
    $origW = 0
    $origH = 0
    $thumbW = 0
    $thumbH = 0

    try {
        # Open strictly read-only stream so source file is never locked for write or modified
        $fs = [System.IO.File]::Open($file.FullName, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::Read)
        $img = [System.Drawing.Image]::FromStream($fs, $false, $false)
        try {
            Rotate-ByExif $img
            $origW = $img.Width
            $origH = $img.Height

            if ($origW -ge $origH) {
                $ratio = [double]$MaxThumbSize / [double]$origW
            } else {
                $ratio = [double]$MaxThumbSize / [double]$origH
            }
            if ($ratio -gt 1.0) { $ratio = 1.0 }

            $thumbW = [Math]::Max(1, [int][Math]::Round($origW * $ratio))
            $thumbH = [Math]::Max(1, [int][Math]::Round($origH * $ratio))

            if (-not (Test-Path -LiteralPath $thumbPath)) {
                $bmp = New-Object System.Drawing.Bitmap($thumbW, $thumbH)
                try {
                    $g = [System.Drawing.Graphics]::FromImage($bmp)
                    try {
                        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
                        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
                        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighSpeed
                        $g.DrawImage($img, 0, 0, $thumbW, $thumbH)
                    } finally {
                        $g.Dispose()
                    }
                    $bmp.Save($thumbPath, $jpegCodec, $encoderParams)
                } finally {
                    $bmp.Dispose()
                }
            }
        } finally {
            $img.Dispose()
            $fs.Dispose()
        }
    } catch {
        Write-Warning "Failed thumbnail for $($file.Name): $_"
    }

    $thumbBytes = 0
    if (Test-Path -LiteralPath $thumbPath) {
        $thumbBytes = (Get-Item -LiteralPath $thumbPath).Length
    }

    $photosList.Add([ordered]@{
        id           = "p-$($index.ToString('D4'))"
        filename     = $file.Name
        thumb        = "assets/thumbs/$thumbName"
        originalUrl  = "" # Fill with Google Drive / CDN direct view URL when deploying
        downloadUrl  = "" # Fill with Google Drive / CDN direct download URL when deploying
        localUri     = "file:///" + ($file.FullName -replace '\\','/')
        width        = $origW
        height       = $origH
        thumbWidth   = $thumbW
        thumbHeight  = $thumbH
        sizeMB       = [Math]::Round($file.Length / 1MB, 2)
        thumbKB      = [Math]::Round($thumbBytes / 1KB, 1)
    })

    if ($index % 50 -eq 0 -or $index -eq $totalPhotos) {
        Write-Host "Thumbnails: $index / $totalPhotos"
    }
}

$photosJsonPath = Join-Path $dataDir "photos.json"
$photosList | ConvertTo-Json -Depth 4 | Set-Content -Path $photosJsonPath -Encoding UTF8
Write-Host "Saved $photosJsonPath ($totalPhotos entries)"

# Generate videos manifest
function Format-VideoTitle([string]$name) {
    $base = [System.IO.Path]::GetFileNameWithoutExtension($name)
    $clean = $base -replace '\s+', ' '
    $clean = $clean.Trim()
    # Fix a few common typos nicely for display while keeping exact filename
    $map = @{
        '01 FATHER MOTHER DANCE NURSARY'       = '01 · Father & Mother Dance (Nursery)'
        '02 KF 1 DANCE ANIMAL'                 = '02 · Animal Dance (KG-1)'
        '03 KG 1 GIRLS GIGLEBELLS'             = '03 · Jingle Bells Dance (KG-1 Girls)'
        '04 shiv tandav'                       = '04 · Shiv Tandav'
        '05 char yug'                          = '05 · Char Yug'
        '06 chair dance'                       = '06 · Chair Dance'
        '06 coco jumbo girls'                  = '06 · Coco Jumbo (Girls)'
        '07 horrar dance'                      = '07 · Horror Dance'
        '08 welcome dance'                     = '08 · Welcome Dance'
        '09 lakshmi bai'                       = '09 · Rani Lakshmi Bai'
        '10 old age home'                      = '10 · Old Age Home (Drama & Act)'
        '11 state dance'                       = '11 · State Dance Showcase'
        '12 circus'                            = '12 · Circus Act'
        '12 ye bhai jara dekh kar chalo cicus' = '12 · Ye Bhai Zara Dekh Kar Chalo (Circus)'
        '15 patreotic final'                   = '15 · Patriotic Finale'
        '16 food song'                         = '16 · Food Song'
        '17 ai teacher'                        = '17 · AI Teacher (Skit)'
        '18 lagan'                             = '18 · Lagan'
        '19 bollywood theame'                  = '19 · Bollywood Theme'
        '20 compition dance'                   = '20 · Competition Dance'
        '21 hindi play'                        = '21 · Hindi Play'
        '22 teacher ramp wolk'                 = '22 · Teachers Ramp Walk'
    }
    if ($map.ContainsKey($clean)) { return $map[$clean] }
    return $clean
}

function Get-VideoCategory([string]$title) {
    $t = $title.ToLower()
    if ($t -match 'play|drama|skit|old age|ai teacher|circus') { return 'Drama & Skits' }
    if ($t -match 'ramp|finale|patriotic|welcome') { return 'Highlights' }
    if ($t -match 'nursery|kg-1|food|jingle|animal|coco|chair') { return 'Junior Stars' }
    return 'Dance'
}

$videosList = New-Object System.Collections.Generic.List[object]

# Add Full Annual Function Movie first (featured)
if (Test-Path -LiteralPath $fullMoviePath) {
    $fm = Get-Item -LiteralPath $fullMoviePath
    $videosList.Add([ordered]@{
        id          = "v-full"
        title       = "Full Annual Function 2026 — Complete Film"
        filename    = $fm.Name
        category    = "Full Film"
        featured    = $true
        sizeGB      = [Math]::Round($fm.Length / 1GB, 2)
        sizeMB      = [Math]::Round($fm.Length / 1MB, 1)
        youtubeId   = "" # Paste unlisted YouTube video ID here (gives 360p/480p/720p/1080p/4K automatically!)
        driveUrl    = "" # Optional Google Drive download/watch URL
        sources     = @() # Optional multi-res MP4 URLs: [{ "label": "1080p", "url": "..." }, { "label": "720p", "url": "..." }]
        duration    = "Full Show"
        description = "Complete recorded coverage of N.M. Memorial H.S. School Annual Function 2026."
    })
}

$vFiles = Get-ChildItem -LiteralPath $videosSource -File |
    Where-Object { $_.Extension -match '\.(mp4|mov|mkv|webm)$' } |
    Sort-Object Name

$vIdx = 0
foreach ($vf in $vFiles) {
    $vIdx++
    $title = Format-VideoTitle $vf.Name
    $cat = Get-VideoCategory $title
    $videosList.Add([ordered]@{
        id          = "v-$($vIdx.ToString('D2'))"
        title       = $title
        filename    = $vf.Name
        category    = $cat
        featured    = $false
        sizeGB      = [Math]::Round($vf.Length / 1GB, 2)
        sizeMB      = [Math]::Round($vf.Length / 1MB, 1)
        youtubeId   = ""
        driveUrl    = ""
        sources     = @()
        duration    = "Stage Act"
        description = "Stage performance from N.M. Memorial H.S. School Annual Function 2026."
    })
}

$videosJsonPath = Join-Path $dataDir "videos.json"
$videosList | ConvertTo-Json -Depth 5 | Set-Content -Path $videosJsonPath -Encoding UTF8
Write-Host "Saved $videosJsonPath ($($videosList.Count) entries)"

$totalThumbMB = [Math]::Round(((Get-ChildItem -LiteralPath $thumbsDir -File | Measure-Object Length -Sum).Sum) / 1MB, 2)
Write-Host "DONE! Total thumbnails size: $totalThumbMB MB"
