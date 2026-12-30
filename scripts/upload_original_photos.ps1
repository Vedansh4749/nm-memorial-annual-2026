# SINGLE-REPO UPLOADER (Strictly READ-ONLY on C:\Users\khali\Documents\nm school final\P)
# Keeps `main` branch tiny (20.4 MB) for fast GitHub Pages builds,
# and stores ALL 942 original full-size JPGs (7.84 GB) in ONE orphan branch `original-photos`
# inside the SAME single repo: Vedansh4749/nm-memorial-annual-2026!

param(
    [string]$SourcePhotosDir = "$env:USERPROFILE\Documents\nm school final\P",
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$GitHubOwner = "Vedansh4749",
    [string]$RepoName = "nm-memorial-annual-2026",
    [string]$BranchName = "original-photos",
    [int]$ChunkSizeFiles = 25,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$gh = "C:\Users\khali\.gemini\config\plugins\github\skills\github\scripts\gh.cmd"
$gitDir = "C:\Users\khali\AppData\Local\GitHubDesktop\app-4.0.1\resources\app\git\cmd"
if (Test-Path $gitDir) {
    $env:PATH = "$gitDir;$env:PATH"
}
$git = (Get-Command git -ErrorAction Stop).Source

$credHelper = ("!f() { `"$gh`" auth git-credential `"`$@`"; }; f") -replace '\\','/'
$gitPushArgs = @("-c", "credential.helper=", "-c", "credential.helper=$credHelper")

$files = Get-ChildItem -LiteralPath $SourcePhotosDir -File |
    Where-Object { $_.Extension -match '\.(jpg|jpeg|png|webp)$' } |
    Sort-Object Name

$totalGB = [Math]::Round((($files | Measure-Object Length -Sum).Sum) / 1GB, 2)
Write-Host "SINGLE-REPO MODE: $GitHubOwner/$RepoName (branch: $BranchName)"
Write-Host "Photos: $($files.Count) files | Total: $totalGB GB | Chunk size: $ChunkSizeFiles files"

$mapping = @{}
foreach ($f in $files) {
    $encoded = [System.Uri]::EscapeDataString($f.Name)
    $mapping[$f.Name] = "https://raw.githubusercontent.com/$GitHubOwner/$RepoName/$BranchName/P/$encoded"
}

if ($DryRun) {
    Write-Host "DRY RUN complete. $($mapping.Count) single-repo raw URLs ready."
    Write-Host "Sample: $($mapping[$files[0].Name])"
    exit 0
}

# Clean up any leftover multi-repo temp staging
$oldStage = Join-Path $env:TEMP "nm_photos_stage"
if (Test-Path $oldStage) {
    Remove-Item -Recurse -Force $oldStage -ErrorAction SilentlyContinue
}

# Prepare isolated staging repo for the orphan branch `original-photos`
$stageDir = Join-Path $env:TEMP "nm_photos_single"
if (Test-Path $stageDir) { Remove-Item -Recurse -Force $stageDir }
New-Item -ItemType Directory -Force -Path (Join-Path $stageDir "P") | Out-Null

Set-Location $stageDir
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& $git init | Out-Null
& $git checkout --orphan $BranchName 2>$null | Out-Null
$ErrorActionPreference = $prevEap
& $git config http.postBuffer 524288000
& $git remote add origin "https://github.com/$GitHubOwner/$RepoName.git"

# Initial commit on orphan branch
"N.M. Memorial H.S. School - Annual Function 2026 Original Full-Size Photos (942 JPGs)" | Set-Content -Path "README.md" -Encoding UTF8
& $git add README.md | Out-Null
& $git commit -m "Initialize original-photos branch" | Out-Null
Write-Host "Creating branch '$BranchName' in $GitHubOwner/$RepoName..."
& $git @gitPushArgs push -u origin $BranchName --force
if ($LASTEXITCODE -ne 0) { throw "Failed to initialize branch $BranchName" }

# Push in small chunks (~25 files / ~200 MB per push) so nothing times out
$totalChunks = [Math]::Ceiling($files.Count / $ChunkSizeFiles)
$chunkNum = 0
for ($i = 0; $i -lt $files.Count; $i += $ChunkSizeFiles) {
    $chunkNum++
    $end = [Math]::Min($i + $ChunkSizeFiles - 1, $files.Count - 1)
    $chunk = $files[$i..$end]
    foreach ($f in $chunk) {
        Copy-Item -LiteralPath $f.FullName -Destination (Join-Path $stageDir "P\$($f.Name)") -Force
    }
    & $git add P
    & $git commit -m "Add original photos $($i+1)-$($end+1) of $($files.Count)" | Out-Null
    Write-Host "[Chunk $chunkNum/$totalChunks] Pushing photos $($i+1)-$($end+1) / $($files.Count)..."
    $pushed = $false
    for ($try = 1; $try -le 3; $try++) {
        & $git @gitPushArgs push origin $BranchName
        if ($LASTEXITCODE -eq 0) { $pushed = $true; break }
        Write-Warning "  Push attempt $try failed, retrying in 5s..."
        Start-Sleep -Seconds 5
    }
    if (-not $pushed) { throw "Chunk push failed at $($i+1)-$($end+1)" }
}

# Cleanup staging copy ONLY after confirmed full push
Set-Location $ProjectRoot
Remove-Item -Recurse -Force $stageDir -ErrorAction SilentlyContinue
Write-Host "All $($files.Count) original photos pushed to $GitHubOwner/$RepoName (branch: $BranchName)!"

# Update assets/data/photos.json with single-repo raw URLs
$photosJsonPath = Join-Path $ProjectRoot "assets\data\photos.json"
$photos = Get-Content -Raw -LiteralPath $photosJsonPath | ConvertFrom-Json
$updated = 0
foreach ($p in $photos) {
    if ($mapping.ContainsKey($p.filename)) {
        $p.originalUrl = $mapping[$p.filename]
        $p.downloadUrl = $mapping[$p.filename]
        $updated++
    }
}
$photos | ConvertTo-Json -Depth 4 | Set-Content -Path $photosJsonPath -Encoding UTF8
Write-Host "Updated photos.json ($updated / $($photos.Count) linked)."

# Commit & push photos.json + js/share.js to `main` (keeps Pages tiny & fast!)
Set-Location $ProjectRoot
& $git add assets/data/photos.json js/share.js scripts/upload_original_photos.ps1
& $git commit -m "Link all 942 original photos from single repo branch original-photos"
& $git @gitPushArgs push origin main
if ($LASTEXITCODE -ne 0) { throw "Failed to push updated photos.json to main" }

Write-Host "ALL DONE! Single repo + single website URL ready!"
