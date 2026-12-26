param([switch]$Edit, [switch]$NoShortcut, [switch]$DryRun)
# LPH EDITION game launcher: launches GreenTech directly (not via the official launcher,
# which would overwrite the mod) using the saved nickname and server number.
# Run play.cmd (or "play.cmd -Edit") to change nickname/server - the desktop shortcut is updated too.
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $dir 'lph-common.ps1')
try { $Host.UI.RawUI.WindowTitle = 'LPH EDITION — запуск игры' } catch {}

try {
    $iniPath = Join-Path $dir 'player.ini'
    $cfg = Read-LphIni $iniPath
    $changed = $false

    $game = ''
    if ($cfg.game) { $game = Find-LphGame $cfg.game }
    if (-not $game) { $game = Find-LphGame '' }
    if (-not $game) {
        Write-Warn 'Не нашёл папку GreenTech автоматически.'
        $game = Find-LphGame (Read-Host 'Путь к папке GreenTech (например, C:\Games\GreenTech)')
        if (-not $game) { Write-Err 'В этой папке нет GreenTech.'; exit 1 }
    }
    if ($game -ne $cfg.game) { $cfg.game = $game; $changed = $true }

    $nick = $cfg.nick
    $server = $cfg.server
    if ($Edit -or -not (Test-LphNick $nick) -or -not (Test-LphServer $server)) {
        Write-Host ''
        Write-Host '  LPH EDITION — ник и сервер' -ForegroundColor Cyan
        Write-Host '  ==========================' -ForegroundColor DarkGray
        if (-not (Test-LphNick $nick)) { $nick = Get-LphReg 'HKCU:\Software\SAMP' 'PlayerName' }
        if (-not (Test-LphServer $server)) { $server = Get-LphReg 'HKCU:\Software\GreenTech Launcher' 'Server' }
        if (-not (Test-LphServer $server)) { $server = '3' }
        while ($true) {
            $shown = if ($nick) { "Твой игровой ник (Enter — оставить $nick)" } else { 'Твой игровой ник (латиницей, как в игре, например Ivan_Ivanov)' }
            $inp = ([string](Read-Host $shown)).Trim()
            if (-not $inp) { $inp = $nick }
            if (Test-LphNick $inp) { $nick = $inp; break }
            Write-Warn 'Ник — только латинские буквы, цифры и _ (3–28 символов, без пробелов). Попробуй ещё раз.'
        }
        while ($true) {
            $inp = ([string](Read-Host ("Номер сервера GreenTech (Enter — {0})" -f $server))).Trim()
            if (-not $inp) { $inp = $server }
            if (Test-LphServer $inp) { $server = $inp; break }
            Write-Warn 'Номер сервера — число от 1 до 20. Попробуй ещё раз.'
        }
        $cfg.nick = $nick
        $cfg.server = $server
        $changed = $true
    }
    if ($changed) { Write-LphIni $iniPath $cfg }

    $exe = Get-LphGameExe $game
    if (-not $exe) { Write-Err 'Не найден greentech.exe в папке игры.'; exit 1 }
    $gameDir = Split-Path -Parent $exe

    if ($DryRun) {
        Write-Host ("DryRun: exe={0} args=-server {1} -n {2} workdir={3}" -f $exe, $server, $nick, $gameDir)
        exit 0
    }

    if (-not $NoShortcut) {
        try {
            $desk = [Environment]::GetFolderPath('Desktop')
            $ico = ''
            $icoFile = Join-Path $gameDir 'data\Icons\app.ico'
            if (Test-Path -LiteralPath $icoFile) { $ico = "$icoFile,0" } else { $ico = "$exe,0" }
            New-LphShortcut (Join-Path $desk 'GreenTech — LPH EDITION.lnk') $exe ("-server {0} -n {1}" -f $server, $nick) $gameDir $ico 'GreenTech — LPH EDITION' $true
        } catch {}
    }

    if (Get-Process -Name 'greentech' -ErrorAction SilentlyContinue) {
        Write-Ok 'GreenTech уже запущена.'
        exit 0
    }
    Write-Host ("Запускаю GreenTech: сервер {0}, ник {1}..." -f $server, $nick)
    Start-Process -FilePath $exe -ArgumentList @('-server', $server, '-n', $nick) -WorkingDirectory $gameDir -Verb RunAs
    Write-Ok 'Игра запускается (если Windows спросит разрешение администратора — нажми «Да»).'
} catch {
    Write-Host ''
    Write-Err ("Ошибка: " + $_.Exception.Message)
    exit 1
}
