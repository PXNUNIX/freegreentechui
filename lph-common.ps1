# LPH EDITION shared helpers (dot-sourced by install.ps1 and play.ps1).
$script:LphInstallDirDefault = Join-Path $env:LOCALAPPDATA 'LPH Edition'
$script:LphFiles = @(
    'apply.ps1', 'install.ps1', 'install.cmd', 'restore.cmd', 'play.ps1', 'play.cmd', 'lph-common.ps1',
    'uaz-speedo.js', 'uaz-hud.js', 'uaz.css', 'uaz-hud.css', 'uaz-ui.css', 'uaz-setting-row.js',
    'LICENSE', 'README.txt'
)

function Write-Ok([string]$s) { Write-Host $s -ForegroundColor Green }
function Write-Warn([string]$s) { Write-Host $s -ForegroundColor Yellow }
function Write-Err([string]$s) { Write-Host $s -ForegroundColor Red }

function Get-LphReg([string]$path, [string]$name) {
    try {
        $v = (Get-ItemProperty -Path $path -Name $name -ErrorAction Stop).$name
        if ($null -ne $v) { return [string]$v }
    } catch {}
    return ''
}

function Find-LphGame([string]$hint) {
    $cands = New-Object System.Collections.Generic.List[string]
    if ($hint) { $cands.Add($hint) }
    if ($env:GT_GAME) { $cands.Add($env:GT_GAME) }
    $cands.Add('C:\Games\GreenTech')
    foreach ($d in 'D', 'E', 'F', 'G', 'H') {
        $cands.Add("${d}:\Games\GreenTech")
        $cands.Add("${d}:\GreenTech")
    }
    foreach ($c in $cands) {
        if (-not $c) { continue }
        $c = ([string]$c).Trim().Trim('"')
        foreach ($u in @(
            (Join-Path $c 'resources\game\greentech\cef\assets\ui'),
            (Join-Path $c 'greentech\cef\assets\ui'),
            (Join-Path $c 'cef\assets\ui')
        )) {
            if (Test-Path -LiteralPath (Join-Path $u 'App.js')) { return $c }
        }
    }
    return $null
}

function Get-LphGameExe([string]$game) {
    foreach ($rel in @('resources\game\greentech.exe', 'greentech.exe')) {
        $p = Join-Path $game $rel
        if (Test-Path -LiteralPath $p) { return (Resolve-Path -LiteralPath $p).Path }
    }
    return ''
}

function Test-LphNick([string]$n) {
    return ($n -match '^[A-Za-z0-9_\[\]\(\)\.\@\$\-]{3,28}$')
}

function Test-LphServer([string]$s) {
    if ($s -notmatch '^\d{1,2}$') { return $false }
    $n = [int]$s
    return ($n -ge 1 -and $n -le 20)
}

function Read-LphIni([string]$path) {
    $r = @{ nick = ''; server = ''; game = '' }
    if (Test-Path -LiteralPath $path) {
        foreach ($line in (Get-Content -LiteralPath $path -Encoding UTF8 -ErrorAction SilentlyContinue)) {
            if ($line -match '^\s*(nick|server|game)\s*=\s*(.+?)\s*$') { $r[$Matches[1]] = $Matches[2] }
        }
    }
    return $r
}

function Write-LphIni([string]$path, [hashtable]$v) {
    $txt = "nick=$($v.nick)`r`nserver=$($v.server)`r`ngame=$($v.game)`r`n"
    [IO.File]::WriteAllText($path, $txt, (New-Object System.Text.UTF8Encoding($false)))
}

function Same-LphPath([string]$a, [string]$b) {
    try {
        $ra = (Resolve-Path -LiteralPath $a).Path.TrimEnd('\')
        $rb = (Resolve-Path -LiteralPath $b).Path.TrimEnd('\')
        return ($ra -ieq $rb)
    } catch { return $false }
}

function New-LphShortcut([string]$lnkPath, [string]$target, [string]$arguments, [string]$workDir, [string]$icon, [string]$desc, [bool]$runAs) {
    $sh = New-Object -ComObject WScript.Shell
    $sc = $sh.CreateShortcut($lnkPath)
    $sc.TargetPath = $target
    if ($arguments) { $sc.Arguments = $arguments }
    if ($workDir) { $sc.WorkingDirectory = $workDir }
    if ($icon) { $sc.IconLocation = $icon }
    if ($desc) { $sc.Description = $desc }
    $sc.Save()
    if ($runAs) {
        # set the "Run as administrator" flag in the .lnk header (LinkFlags bit 0x2000)
        $bytes = [IO.File]::ReadAllBytes($lnkPath)
        $bytes[0x15] = $bytes[0x15] -bor 0x20
        [IO.File]::WriteAllBytes($lnkPath, $bytes)
    }
}
