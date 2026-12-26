# Captures the running wallpaper window twice, across a minute change, and measures its CPU use.
param($out, $size = '2560x1440')
Add-Type -ReferencedAssemblies System.Drawing @'
using System;using System.Text;using System.Drawing;using System.Collections.Generic;using System.Runtime.InteropServices;
public class WP{public delegate bool P(IntPtr h,IntPtr l);
[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}
[DllImport("user32.dll")]public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
[DllImport("user32.dll")]public static extern bool EnumWindows(P p,IntPtr l);
[DllImport("user32.dll")]public static extern bool EnumChildWindows(IntPtr h,P p,IntPtr l);
[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);
[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")]public static extern IntPtr GetParent(IntPtr h);
[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(IntPtr h,StringBuilder s,int n);
[DllImport("user32.dll")]public static extern bool PrintWindow(IntPtr h,IntPtr dc,uint f);
static string C(IntPtr h){var c=new StringBuilder(200);GetClassName(h,c,200);return c.ToString();}
public static List<string> Find(uint pid){var r=new List<string>();P f=(h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(p==pid){R q;GetWindowRect(h,out q);r.Add(h+"|"+C(h)+"|vis="+IsWindowVisible(h)+"|"+q.L+","+q.T+" "+(q.Rt-q.L)+"x"+(q.B-q.T)+"|parent="+C(GetParent(h)));}return true;};
EnumWindows((h,l)=>{f(h,l);EnumChildWindows(h,f,IntPtr.Zero);return true;},IntPtr.Zero);return r;}
public static void Shot(IntPtr h,string file){R q;GetWindowRect(h,out q);using(var b=new Bitmap(q.Rt-q.L,q.B-q.T)){using(var g=Graphics.FromImage(b)){var d=g.GetHdc();PrintWindow(h,d,2);g.ReleaseHdc(d);}b.Save(file);}}}
'@
[void][WP]::SetProcessDpiAwarenessContext([IntPtr](-4))
$p = Get-Process Lively.Player.WebView2 | Select-Object -First 1
$w = [WP]::Find([uint32]$p.Id) | Select-Object -Unique; $w
$h = [IntPtr][int64](($w | Where-Object { $_ -match $size } | Select-Object -First 1) -split '\|')[0]
[WP]::Shot($h, "$out\desk1.png"); "shot 1 $(Get-Date -Format T)"
# this player plus the browser processes under it
$all = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId
$ids = @($p.Id); do { $n = $ids.Count; $ids += $all | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object { $_.ProcessId } } while ($ids.Count -gt $n)
$cpu = { (Get-Process -Id $ids -ErrorAction SilentlyContinue | Measure-Object CPU -Sum).Sum }
$a = & $cpu; Start-Sleep 10; $b = & $cpu; "cpu seconds in 10 s: $([math]::Round($b - $a, 2)) over $($ids.Count) processes"
Start-Sleep ([math]::Max(1, 63 - (Get-Date).Second)); [WP]::Shot($h, "$out\desk2.png"); "shot 2 $(Get-Date -Format T)"
