# Copies wallpaper/ over the installed copy in Lively's library (Microsoft Store version), keeps your panel settings,
# and restarts Lively. Add the wallpaper to Lively first, then pass its library folder name if it isn't liveworld.map.
param($name = 'liveworld.map')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$lib = "$env:LOCALAPPDATA\Packages\12030rocksdanister.LivelyWallpaper_97hta09mmv6hy\LocalCache\Local\Lively Wallpaper\Library\wallpapers\$name"
foreach ($d in $lib) { if (-not (Test-Path "$d\LivelyInfo.json")) { throw "not our folder: $d" }; Copy-Item "$root\wallpaper\*" $d -Recurse -Force }
foreach ($n in 'Lively.UI.WinUI', 'Lively') { Get-Process $n -ErrorAction SilentlyContinue | Stop-Process }
Start-Sleep 3
node "$PSScriptRoot\merge-settings.mjs" "$lib"
Start-Process 'shell:AppsFolder\12030rocksdanister.LivelyWallpaper_97hta09mmv6hy!App'
Start-Sleep 7
Get-ChildItem $lib | Select-Object Name, Length | Format-Table -AutoSize
Get-Process | Where-Object { $_.ProcessName -match 'lively' } | Select-Object ProcessName, Id | Format-Table -AutoSize
'UPDATED'
