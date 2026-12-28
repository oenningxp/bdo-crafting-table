# Prints where the Black Desert window is (real pixels: left,top,width,height), about three times a second.
# "min" = minimized, "none" = not open. Used by the journal import (scan.js); it only asks Windows, it never touches the game.
$ErrorActionPreference='SilentlyContinue'
Add-Type @"
using System;using System.Runtime.InteropServices;
public class W{[StructLayout(LayoutKind.Sequential)]public struct R{public int l,t,r,b;}[StructLayout(LayoutKind.Sequential)]public struct P{public int x,y;}
[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref P p);
[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);[DllImport("user32.dll")]public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
public static string At(IntPtr h){SetThreadDpiAwarenessContext(new IntPtr(-4));if(IsIconic(h))return "min";R r;P p=new P();if(!GetClientRect(h,out r)||!ClientToScreen(h,ref p))return "none";return p.x+","+p.y+","+r.r+","+r.b;}}
"@
$h=[IntPtr]::Zero;$n=0
while($true){
  if($h -eq [IntPtr]::Zero -or ($n++ % 10) -eq 0){$p=Get-Process -Name 'BlackDesert*'|Where-Object{$_.MainWindowHandle -ne 0 -and $_.ProcessName -notmatch 'Launcher|Patcher'}|Select-Object -First 1;if($p){$h=$p.MainWindowHandle}else{$h=[IntPtr]::Zero}}
  if($h -eq [IntPtr]::Zero){'none'}else{[W]::At($h)};Start-Sleep -Milliseconds 330
}
