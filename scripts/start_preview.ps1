# Zero-dependency local preview server for Windows PowerShell 5.1+
# Serves the website + read-only /local-media/ preview from C:\Users\khali\Documents\nm school final
# (Original files are strictly read-only and never modified.)

param(
    [int]$Port = 8080,
    [string]$MediaRoot = "$env:USERPROFILE\Documents\nm school final"
)

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$prefix = "http://localhost:$Port/"

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".png"  = "image/png"
    ".webp" = "image/webp"
    ".svg"  = "image/svg+xml"
    ".mp4"  = "video/mp4"
    ".ico"  = "image/x-icon"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
try {
    $listener.Start()
} catch {
    Write-Host "Could not start on port $Port ($_). Trying port 8090..."
    $Port = 8090
    $prefix = "http://localhost:$Port/"
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add($prefix)
    $listener.Start()
}

Write-Host "=========================================================="
Write-Host " N.M. Memorial H.S. School - Annual Function 2026 Preview"
Write-Host " Open in browser: $prefix"
Write-Host " Press Ctrl+C to stop server."
Write-Host "=========================================================="

function Send-FileResponse($ctx, [string]$filePath, [string]$reqMethod) {
    $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
    $ctype = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }

    $resp = $ctx.Response
    $resp.ContentType = $ctype
    $resp.AddHeader("Accept-Ranges", "bytes")
    $resp.AddHeader("Cache-Control", "no-cache")

    $fi = Get-Item -LiteralPath $filePath
    $totalLen = $fi.Length
    $rangeHeader = $ctx.Request.Headers["Range"]

    if ($rangeHeader -and $rangeHeader -match "^bytes=(\d*)-(\d*)$") {
        $start = if ($matches[1]) { [int64]$matches[1] } else { 0 }
        $maxChunk = 2 * 1024 * 1024
        $end = if ($matches[2]) { [int64]$matches[2] } else { [Math]::Min($start + $maxChunk - 1, $totalLen - 1) }
        if (($end - $start + 1) -gt $maxChunk) { $end = $start + $maxChunk - 1 }
        if ($end -ge $totalLen) { $end = $totalLen - 1 }
        if ($start -gt $end -or $start -lt 0) {
            $resp.StatusCode = 416
            $resp.Close()
            return
        }
        $chunkLen = $end - $start + 1
        $resp.StatusCode = 206
        $resp.AddHeader("Content-Range", "bytes $start-$end/$totalLen")
        $resp.ContentLength64 = $chunkLen

        if ($reqMethod -ne "HEAD") {
            $fs = [System.IO.File]::Open($filePath, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::Read)
            try {
                $fs.Seek($start, [System.IO.SeekOrigin]::Begin) | Out-Null
                $buf = New-Object byte[] 65536
                $rem = $chunkLen
                while ($rem -gt 0) {
                    $toRead = [int][Math]::Min($buf.Length, $rem)
                    $read = $fs.Read($buf, 0, $toRead)
                    if ($read -le 0) { break }
                    $resp.OutputStream.Write($buf, 0, $read)
                    $rem -= $read
                }
            } finally {
                $fs.Dispose()
            }
        }
        $resp.Close()
        return
    }

    $resp.StatusCode = 200
    $resp.ContentLength64 = $totalLen
    if ($reqMethod -ne "HEAD") {
        $fs = [System.IO.File]::Open($filePath, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::Read)
        try {
            $fs.CopyTo($resp.OutputStream)
        } finally {
            $fs.Dispose()
        }
    }
    $resp.Close()
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        try {
            $rawUrl = $ctx.Request.Url.AbsolutePath
            $relPath = [System.Uri]::UnescapeDataString($rawUrl).TrimStart('/')
            if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }

            $targetPath = $null
            if ($relPath.StartsWith("local-media/")) {
                $sub = $relPath.Substring("local-media/".Length) -replace '/', '\'
                $candidate = [System.IO.Path]::GetFullPath((Join-Path $MediaRoot $sub))
                $mediaFull = [System.IO.Path]::GetFullPath($MediaRoot)
                if ($candidate.StartsWith($mediaFull, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
                    $targetPath = $candidate
                }
            } else {
                $sub = $relPath -replace '/', '\'
                $candidate = [System.IO.Path]::GetFullPath((Join-Path $ProjectRoot $sub))
                $projFull = [System.IO.Path]::GetFullPath($ProjectRoot)
                if ($candidate.StartsWith($projFull, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
                    $targetPath = $candidate
                }
            }

            if ($targetPath) {
                Send-FileResponse $ctx $targetPath $ctx.Request.HttpMethod
            } else {
                $ctx.Response.StatusCode = 404
                $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
                $ctx.Response.Close()
            }
        } catch {
            try { $ctx.Response.Abort() } catch {}
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
