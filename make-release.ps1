param([string]$Version = '1.0.0')
# Builds dist\LPH-Edition-v<Version>.zip - the archive friends download from GitHub Releases.
$ErrorActionPreference = 'Stop'
$proj = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $proj 'dist'
$stage = Join-Path $dist '_stage'
$zip = Join-Path $dist ("LPH-Edition-v{0}.zip" -f $Version)

$files = @(
    'apply.ps1', 'install.ps1', 'install.cmd', 'restore.cmd', 'play.ps1', 'play.cmd', 'lph-common.ps1',
    'uaz-speedo.js', 'uaz-hud.js', 'uaz.css', 'uaz-hud.css', 'uaz-ui.css', 'uaz-setting-row.js',
    'LICENSE'
)

if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
foreach ($f in $files) {
    $src = Join-Path $proj $f
    if (-not (Test-Path -LiteralPath $src)) { throw "Missing file: $f" }
    Copy-Item -LiteralPath $src -Destination (Join-Path $stage $f) -Force
}

$readme = @'
LPH EDITION — кастомный HUD, спидометры и темы интерфейса для GreenTech
=======================================================================

УСТАНОВКА
1. Закрой игру и лаунчер GreenTech.
2. Запусти install.cmd (двойной клик).
   - Установщик сам найдёт папку GreenTech (C:\Games\GreenTech и т.п.);
     если игра в другом месте — попросит указать папку.
   - Введи свой игровой ник (например, Ivan_Ivanov) и номер сервера (обычно 3).
     Если ты раньше заходил через лаунчер, ник и сервер подставятся сами — просто нажми Enter.
3. Готово! На рабочем столе появятся два ярлыка:
   - «GreenTech — LPH EDITION» — запускай игру этим ярлыком (в нём уже твой ник и сервер);
   - «LPH EDITION — восстановить» — вернуть стоковые файлы игры.
   ВАЖНО: не запускай игру через лаунчер GreenTech — он перекачивает файлы интерфейса и затрёт мод.

КАК ПОЛЬЗОВАТЬСЯ
Пауза (Esc) -> Настройки -> Интерфейс:
  Спидометр       : Под стиль HUD / По классам / Стандартный
  Стиль HUD       : Стандартный, GTA SA, GTA IV, GTA V, СССР, Windows 95, Минимализм, Лесопромхоз
  Тема интерфейса : В стиле HUD / Стандартный
При "Тема интерфейса = В стиле HUD" под выбранный стиль HUD оформляются
меню, окна, диалоги, радар и меню персонажа (M).

СМЕНИТЬ НИК ИЛИ СЕРВЕР
Запусти play.cmd из папки мода (или install.cmd заново) — введи новый ник/сервер,
ярлык на рабочем столе обновится. Папка мода: %LOCALAPPDATA%\LPH Edition
(ярлык «LPH EDITION — восстановить» лежит на рабочем столе).

ЕСЛИ ОБНОВИЛСЯ ЛАУНЧЕР / ИГРА
Лаунчер мог вернуть стоковые файлы — просто запусти install.cmd ещё раз
(или apply.ps1 из папки мода). Сохранённые настройки (спидометр/HUD/тема) не сбрасываются.

ВЕРНУТЬ КАК БЫЛО
Ярлык «LPH EDITION — восстановить» на рабочем столе или restore.cmd в папке мода.

ПОДРОБНОСТИ И СКРИНШОТЫ
README.md в репозитории: https://github.com/PXNUNIX/freegreentechui
Новые версии: https://github.com/PXNUNIX/freegreentechui/releases/latest
'@
[IO.File]::WriteAllText((Join-Path $stage 'README.txt'), ($readme -replace "`r`n", "`n" -replace "`n", "`r`n"), (New-Object System.Text.UTF8Encoding($true)))

if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal
Remove-Item -LiteralPath $stage -Recurse -Force

$size = [Math]::Round((Get-Item -LiteralPath $zip).Length / 1KB, 1)
Write-Output ("Release archive: {0} ({1} KB)" -f $zip, $size)
