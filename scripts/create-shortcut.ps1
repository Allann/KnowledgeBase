# Creates "Dev Knowledge Base" shortcuts on the Desktop and in the Start menu.
$appDir   = Split-Path -Parent $PSScriptRoot
$launcher = Join-Path $appDir 'Knowledge Base.vbs'
$icon     = Join-Path $appDir 'assets\knowledge-base.ico'
$shell    = New-Object -ComObject WScript.Shell

$targets = @(
  [Environment]::GetFolderPath('Desktop'),
  (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs')
)

foreach ($folder in $targets) {
  $lnk = $shell.CreateShortcut((Join-Path $folder 'Dev Knowledge Base.lnk'))
  $lnk.TargetPath       = Join-Path $env:WINDIR 'System32\wscript.exe'
  $lnk.Arguments        = "`"$launcher`""
  $lnk.WorkingDirectory = $appDir
  $lnk.IconLocation     = "$icon,0"
  $lnk.Description      = 'Open the Dev Knowledge Base'
  $lnk.Save()
  Write-Host "Created shortcut in $folder"
}
