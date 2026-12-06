# Shown by the app while Windows installs an update (the app itself has closed by then):
# the start-up window with "Updating…" (build/updating.gif), closed as soon as the updated app opens.
param([string]$gif, [string]$exe)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$start = Get-Date
$f = New-Object Windows.Forms.Form
$f.FormBorderStyle = 'None'; $f.StartPosition = 'CenterScreen'; $f.TopMost = $true; $f.Text = 'BDO Crafting Table'
$f.BackColor = [Drawing.Color]::FromArgb(13, 14, 16)
$img = [Drawing.Image]::FromFile($gif)
$f.ClientSize = $img.Size
$pb = New-Object Windows.Forms.PictureBox
$pb.Dock = 'Fill'; $pb.Image = $img
$f.Controls.Add($pb)
$t = New-Object Windows.Forms.Timer
$t.Interval = 600
$t.Add_Tick({
  $el = ((Get-Date) - $start).TotalSeconds
  $new = Get-Process -Name $exe -ErrorAction SilentlyContinue | Where-Object { $_.StartTime -gt $start.AddSeconds(3) -and $_.MainWindowHandle -ne 0 }
  if ($new -or $el -gt 150) { $t.Stop(); $f.Close() }
})
$f.Add_Shown({ $f.Activate(); $t.Start() })
[Windows.Forms.Application]::Run($f)
