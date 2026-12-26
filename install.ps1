param([switch]$Restore, [string]$Game = '', [switch]$Force)
# LPH EDITION: friendly install / restore wrapper around apply.ps1.
# Double-click install.cmd (install) or restore.cmd (rollback) - no console skills needed.
# -Force skips the "close the game" wait (for scripted/offline installs).
$ErrorActionPreference = 'Stop'
$proj = Split-Path -Parent $MyInvocation.MyCommand.Path
try {
    $Host.UI.RawUI.WindowTitle = if ($Restore) { 'LPH EDITION — восстановление' } else { 'LPH EDITION — установка' }
} catch {}

function Write-Ok([string]$s) { Write-Host $s -ForegroundColor Green }
function Write-Warn([string]$s) { Write-Host $s -ForegroundColor Yellow }
function Write-Err([string]$s) { Write-Host $s -ForegroundColor Red }

function Find-Game([string]$hint) {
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
        foreach ($u in @((Join-Path $c 'resources\game\greentech\cef\assets\ui'), (Join-Path $c 'greentech\cef\assets\ui'))) {
            if (Test-Path -LiteralPath (Join-Path $u 'App.js')) { return $c }
        }
    }
    return $null
}

function Wait-GameClosed {
    if ($Force) { return }
    while ($true) {
        $p = Get-Process -Name 'greentech' -ErrorAction SilentlyContinue
        if (-not $p) { return }
        Write-Warn 'Игра GreenTech сейчас запущена — файлы интерфейса заняты.'
        Write-Host 'Закрой игру (и лаунчер), затем нажми Enter...'
        [void](Read-Host)
    }
}

Write-Host ''
Write-Host '  LPH EDITION — кастомный HUD, спидометры и темы интерфейса для GreenTech' -ForegroundColor Cyan
Write-Host '  =======================================================================' -ForegroundColor DarkGray
Write-Host ''

try {
    if (-not $Game) { $Game = Find-Game '' }
    if (-not $Game) {
        Write-Warn 'Не нашёл папку GreenTech автоматически (искал C:\Games\GreenTech и другие диски).'
        Write-Host 'Введи путь к папке GreenTech (например, C:\Games\GreenTech):'
        $Game = Find-Game (Read-Host 'Путь')
        if (-not $Game) {
            Write-Err 'В этой папке нет GreenTech (не найден resources\game\greentech\cef\assets\ui\App.js).'
            exit 1
        }
    }
    Write-Host ("Папка игры: {0}" -f $Game)
    Wait-GameClosed
    if ($Restore) {
        & (Join-Path $proj 'apply.ps1') -Restore -Game $Game
        Write-Host ''
        Write-Ok 'Готово! Файлы интерфейса возвращены в стоковое состояние.'
    } else {
        & (Join-Path $proj 'apply.ps1') -Game $Game
        Write-Host ''
        Write-Ok 'Готово! LPH EDITION установлен.'
        Write-Host 'Играй как обычно, но НЕ запускай игру через лаунчер GreenTech — он перезапишет файлы мода.'
        Write-Host 'Настройки мода: пауза (Esc) -> Настройки -> Интерфейс: Спидометр / Стиль HUD / Тема интерфейса.'
        Write-Host 'Вернуть всё как было — запусти restore.cmd.'
    }
} catch {
    Write-Host ''
    Write-Err ("Ошибка: " + $_.Exception.Message)
    Write-Host 'Если не получается — напиши в чат/тему мода текст ошибки выше.'
    exit 1
}
