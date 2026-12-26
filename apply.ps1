param([switch]$Restore, [string]$Game = '', [string]$Ui = '')
# LPH EDITION installer engine for GreenTech CEF UI.
# Rebuilds App.js / App.css from pristine copies stored in .\backup, so it can be
# re-run safely after a launcher update (the launcher restores stock UI files).
# On the first run .\backup is created automatically from the game's own UI files.
#
# Usage:
#   .\apply.ps1                       install / update into C:\Games\GreenTech
#   .\apply.ps1 -Game "D:\Games\GreenTech"
#   .\apply.ps1 -Restore              put the original UI files back
$ErrorActionPreference = 'Stop'
$proj = Split-Path -Parent $MyInvocation.MyCommand.Path
$utf8 = New-Object System.Text.UTF8Encoding($false)

if (-not $Ui) {
    if (-not $Game) {
        if ($env:GT_GAME) { $Game = $env:GT_GAME } else { $Game = 'C:\Games\GreenTech' }
    }
    $variants = @(
        (Join-Path $Game 'resources\game\greentech\cef\assets\ui'),
        (Join-Path $Game 'greentech\cef\assets\ui'),
        $Game
    )
    foreach ($v in $variants) {
        if (Test-Path -LiteralPath (Join-Path $v 'App.js')) { $Ui = $v; break }
    }
    if (-not $Ui) { $Ui = $variants[0] }
}
if (-not (Test-Path -LiteralPath (Join-Path $Ui 'App.js'))) {
    throw "GreenTech UI folder not found: $Ui  (use -Game <GreenTech folder> or -Ui <...\cef\assets\ui>)"
}
$Ui = (Resolve-Path -LiteralPath $Ui).Path
$liveJs = Join-Path $Ui 'App.js'
$liveCss = Join-Path $Ui 'App.css'
$backupDir = Join-Path $proj 'backup'
$origJs = Join-Path $backupDir 'App.orig.js'
$origCss = Join-Path $backupDir 'App.orig.css'

if ($Restore) {
    if (-not (Test-Path -LiteralPath $origJs) -or -not (Test-Path -LiteralPath $origCss)) {
        throw "No backup found in $backupDir - nothing to restore. Re-download the game files via the GreenTech launcher if needed."
    }
    Copy-Item -LiteralPath $origJs -Destination $liveJs -Force
    Copy-Item -LiteralPath $origCss -Destination $liveCss -Force
    Write-Output 'Restored stock App.js / App.css'
    exit 0
}

$haveBackup = (Test-Path -LiteralPath $origJs) -and (Test-Path -LiteralPath $origCss)
if (-not $haveBackup) {
    # First run on this PC: remember the game's own (pristine) UI files before patching.
    $curJs = [IO.File]::ReadAllText($liveJs, [Text.Encoding]::UTF8)
    if ($curJs.Contains('function uazDialCls') -or $curJs.Contains('=== HUD themes (custom)')) {
        throw "App.js in $Ui is already patched, but no backup exists in $backupDir. Restore the game files (GreenTech launcher / verify files) and run again."
    }
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    Copy-Item -LiteralPath $liveJs -Destination $origJs -Force
    Copy-Item -LiteralPath $liveCss -Destination $origCss -Force
    Write-Output ("Saved pristine UI backup to {0}" -f $backupDir)
}

$js = [IO.File]::ReadAllText($origJs, [Text.Encoding]::UTF8)

# 1) replace stock speedometer component (KG) with the custom dispatcher
$startAnchor = 'function KG(){'
$endAnchor = 'const xl={players:{'
$i0 = $js.IndexOf($startAnchor)
$i1 = $js.IndexOf($endAnchor, $i0)
if ($i0 -lt 0 -or $i1 -lt 0) { throw 'KG anchors not found in App.js - unexpected bundle version.' }
$patchJs = [IO.File]::ReadAllText((Join-Path $proj 'uaz-speedo.js'), [Text.Encoding]::UTF8)
$js = $js.Substring(0, $i0) + $patchJs + "`n" + $js.Substring($i1)

# 1b) replace stock HUD component (v8) with the HUD theme dispatcher
$vh0 = $js.IndexOf('function v8(){')
$vh1 = $js.IndexOf('const N8=1073741824', $vh0)
if ($vh0 -lt 0 -or $vh1 -lt 0) { throw 'HUD anchors (v8) not found in App.js - unexpected bundle version.' }
$patchHud = [IO.File]::ReadAllText((Join-Path $proj 'uaz-hud.js'), [Text.Encoding]::UTF8)
$js = $js.Substring(0, $vh0) + $patchHud + "`n" + $js.Substring($vh1)

function Replace-Once([string]$text, [string]$find, [string]$repl, [string]$label) {
    $c = ([regex]::Matches($text, [regex]::Escape($find))).Count
    if ($c -ne 1) { throw "Anchor '$label' found $c times (expected 1)." }
    return $text.Replace($find, $repl)
}

# 2) pause menu -> Settings -> Interface: add the speedometer row before the self-tag row
$row = [IO.File]::ReadAllText((Join-Path $proj 'uaz-setting-row.js'), [Text.Encoding]::UTF8).Trim()
$js = Replace-Once $js ',{key:"selftag",title:' ($row + ',{key:"selftag",title:') 'interface-row'

# 3) feed the row values from the local stores when the menu state arrives
$js = Replace-Once $js 'S("menu.state",ae=>{const je=Wh(ae);m(je),' 'S("menu.state",ae=>{const je=Wh(ae);je.set("uazspeedo",{value:uazStore.pref,low:0,high:2});je.set("uazhud",{value:uazHudStore.pref,low:0,high:7});je.set("lphui",{value:uazUiStore.pref,low:0,high:1});m(je),' 'menu-state'

# 4) handle the row changes locally (do not send the unknown keys to the game)
$js = Replace-Once $js 'm(_e=>new Map(_e).set(ae,{...ge,value:Le})),_("menu.set",ae,String(Le))}' 'm(_e=>new Map(_e).set(ae,{...ge,value:Le}));if(ae==="uazspeedo"){uazSetPref(Le);return}if(ae==="uazhud"){uazHudSetPref(Le);return}if(ae==="lphui"){uazUiSetPref(Le);return}_("menu.set",ae,String(Le))}' 'menu-set'

$css = [IO.File]::ReadAllText($origCss, [Text.Encoding]::UTF8)
$patchCss = [IO.File]::ReadAllText((Join-Path $proj 'uaz.css'), [Text.Encoding]::UTF8)
$patchHudCss = [IO.File]::ReadAllText((Join-Path $proj 'uaz-hud.css'), [Text.Encoding]::UTF8)
$patchUiCss = [IO.File]::ReadAllText((Join-Path $proj 'uaz-ui.css'), [Text.Encoding]::UTF8)
$outCss = $css + "`n" + $patchCss + "`n" + $patchHudCss + "`n" + $patchUiCss

[IO.File]::WriteAllText($liveJs, $js, $utf8)
[IO.File]::WriteAllText($liveCss, $outCss, $utf8)
Write-Output ("Applied LPH EDITION: App.js {0} chars, App.css {1} chars" -f $js.Length, $outCss.Length)
