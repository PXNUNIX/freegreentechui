param([switch]$Restore, [string]$Game = '', [string]$Nick = '', [string]$Server = '', [switch]$Force, [switch]$NoShortcut, [string]$InstallDir = '')
# LPH EDITION: friendly install / restore wizard.
# Double-click install.cmd (install) or restore.cmd (rollback) - no console skills needed.
# Asks for the player's nickname and server number once and creates desktop shortcuts:
#   "GreenTech — LPH EDITION"           - launches the game directly with -server N -n Nick
#   "LPH EDITION — восстановить"         - puts the original UI files back
# -Force skips the "close the game" wait, -NoShortcut skips desktop shortcuts (scripted installs).
$ErrorActionPreference = 'Stop'
$proj = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $proj 'lph-common.ps1')
if (-not $InstallDir) { $InstallDir = $script:LphInstallDirDefault }
try {
    $Host.UI.RawUI.WindowTitle = if ($Restore) { 'LPH EDITION — восстановление' } else { 'LPH EDITION — установка' }
} catch {}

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
    $inInstallDir = Test-Path -LiteralPath (Join-Path $InstallDir 'apply.ps1')
    $saved = if ($inInstallDir) { Read-LphIni (Join-Path $InstallDir 'player.ini') } else { @{ nick = ''; server = ''; game = '' } }

    if ($Restore) {
        $work = if ($inInstallDir) { $InstallDir } else { $proj }
        if (-not $Game) { $Game = Find-LphGame $saved.game }
        if (-not $Game) { $Game = Find-LphGame '' }
        if (-not $Game) {
            Write-Warn 'Не нашёл папку GreenTech автоматически.'
            $Game = Find-LphGame (Read-Host 'Путь к папке GreenTech (например, C:\Games\GreenTech)')
        }
        if (-not $Game) { Write-Err 'В этой папке нет GreenTech (не найден resources\game\greentech\cef\assets\ui\App.js).'; exit 1 }
        Write-Host ("Папка игры: {0}" -f $Game)
        Wait-GameClosed
        & (Join-Path $work 'apply.ps1') -Restore -Game $Game
        Write-Host ''
        Write-Ok 'Готово! Файлы интерфейса возвращены в стоковое состояние.'
        exit 0
    }

    # ---------- 1. game folder ----------
    if (-not $Game) { $Game = Find-LphGame $saved.game }
    if (-not $Game) { $Game = Find-LphGame '' }
    if (-not $Game) {
        Write-Warn 'Не нашёл папку GreenTech автоматически (искал C:\Games\GreenTech и другие диски).'
        Write-Host 'Введи путь к папке GreenTech (например, C:\Games\GreenTech):'
        $Game = Find-LphGame (Read-Host 'Путь')
        if (-not $Game) { Write-Err 'В этой папке нет GreenTech (не найден resources\game\greentech\cef\assets\ui\App.js).'; exit 1 }
    }
    Write-Host ("Папка игры: {0}" -f $Game)
    $gameExe = Get-LphGameExe $Game
    $gameDir = if ($gameExe) { Split-Path -Parent $gameExe } else { Join-Path $Game 'resources\game' }

    # ---------- 2. nickname ----------
    if ($Nick) {
        $Nick = $Nick.Trim()
        if (-not (Test-LphNick $Nick)) { Write-Err 'Ник — только латинские буквы, цифры и _ (3–28 символов, без пробелов).'; exit 1 }
    } else {
        $defNick = $saved.nick
        if (-not $defNick) { $defNick = Get-LphReg 'HKCU:\Software\SAMP' 'PlayerName' }
        while ($true) {
            $shown = if ($defNick) { "Твой игровой ник (Enter — оставить $defNick)" } else { 'Твой игровой ник (латиницей, как в игре, например Ivan_Ivanov)' }
            $inp = ([string](Read-Host $shown)).Trim()
            if (-not $inp) { $inp = $defNick }
            if (Test-LphNick $inp) { $Nick = $inp; break }
            Write-Warn 'Ник — только латинские буквы, цифры и _ (3–28 символов, без пробелов). Попробуй ещё раз.'
        }
    }

    # ---------- 3. server number ----------
    if ($Server) {
        $Server = ([string]$Server).Trim()
        if (-not (Test-LphServer $Server)) { Write-Err 'Номер сервера — число от 1 до 20.'; exit 1 }
    } else {
        $defSrv = $saved.server
        if (-not $defSrv) { $defSrv = Get-LphReg 'HKCU:\Software\GreenTech Launcher' 'Server' }
        if (-not (Test-LphServer $defSrv)) { $defSrv = '3' }
        while ($true) {
            $inp = ([string](Read-Host ("Номер сервера GreenTech (Enter — {0})" -f $defSrv))).Trim()
            if (-not $inp) { $inp = $defSrv }
            if (Test-LphServer $inp) { $Server = $inp; break }
            Write-Warn 'Номер сервера — число от 1 до 20. Попробуй ещё раз.'
        }
    }

    # ---------- 4. copy the mod into a permanent folder (%LOCALAPPDATA%\LPH Edition) ----------
    # so the downloaded zip/extracted folder can be deleted afterwards (backup\ and player.ini live there too)
    if (-not (Same-LphPath $proj $InstallDir)) {
        New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
        foreach ($f in $script:LphFiles) {
            $src = Join-Path $proj $f
            if (Test-Path -LiteralPath $src) { Copy-Item -LiteralPath $src -Destination (Join-Path $InstallDir $f) -Force }
        }
    }
    $work = if (Test-Path -LiteralPath (Join-Path $InstallDir 'apply.ps1')) { $InstallDir } else { $proj }

    # ---------- 5. patch the game ----------
    Wait-GameClosed
    & (Join-Path $work 'apply.ps1') -Game $Game
    Write-LphIni (Join-Path $work 'player.ini') @{ nick = $Nick; server = $Server; game = $Game }

    # ---------- 6. desktop shortcuts ----------
    if (-not $NoShortcut) {
        try {
            $desk = [Environment]::GetFolderPath('Desktop')
            $ico = ''
            $icoFile = Join-Path $gameDir 'data\Icons\app.ico'
            if (Test-Path -LiteralPath $icoFile) { $ico = "$icoFile,0" } elseif ($gameExe) { $ico = "$gameExe,0" }
            if ($gameExe) {
                New-LphShortcut (Join-Path $desk 'GreenTech — LPH EDITION.lnk') $gameExe ("-server {0} -n {1}" -f $Server, $Nick) $gameDir $ico 'GreenTech — LPH EDITION' $true
            }
            $restoreCmd = Join-Path $work 'restore.cmd'
            if (Test-Path -LiteralPath $restoreCmd) {
                New-LphShortcut (Join-Path $desk 'LPH EDITION — восстановить.lnk') $restoreCmd '' $work $ico 'LPH EDITION: вернуть стоковые файлы GreenTech' $true
            }
        } catch { Write-Warn ("Не получилось создать ярлык на рабочем столе: " + $_.Exception.Message) }
    }

    Write-Host ''
    Write-Ok 'Готово! LPH EDITION установлен.'
    Write-Host ("Для игры создан ярлык на рабочем столе: «GreenTech — LPH EDITION» (ник {0}, сервер {1})." -f $Nick, $Server)
    Write-Host 'Запускай игру этим ярлыком (или play.cmd), НЕ через лаунчер GreenTech — он перезапишет файлы мода.'
    Write-Host 'Настройки мода: пауза (Esc) -> Настройки -> Интерфейс: Спидометр / Стиль HUD / Тема интерфейса.'
    Write-Host 'Сменить ник или сервер: запусти play.cmd из папки мода (или install.cmd заново).'
    Write-Host ('Вернуть всё как было: restore.cmd в папке ' + $work + ' (или ярлык «LPH EDITION — восстановить»).')
} catch {
    Write-Host ''
    Write-Err ("Ошибка: " + $_.Exception.Message)
    Write-Host 'Если не получается — напиши в чат/тему мода текст ошибки выше.'
    exit 1
}
