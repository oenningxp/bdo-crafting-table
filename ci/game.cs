using System;using System.Drawing;using System.IO;using System.Windows.Forms;using System.Runtime.InteropServices;
class G:Form{string cur="";[DllImport("user32.dll")]static extern bool SetProcessDPIAware();
G(string dir){Text="BLACK DESERT";FormBorderStyle=FormBorderStyle.None;StartPosition=FormStartPosition.Manual;Bounds=new Rectangle(0,0,1920,1080);BackgroundImageLayout=ImageLayout.None;DoubleBuffered=true;
var t=new Timer{Interval=200};t.Tick+=(s,e)=>{try{var f=File.ReadAllText(Path.Combine(dir,"show.txt")).Trim();if(f!=cur){cur=f;BackgroundImage=Image.FromFile(Path.Combine(dir,f+".png"));Invalidate();}}catch{}};t.Start();}
[STAThread]static void Main(string[] a){SetProcessDPIAware();Application.Run(new G(a[0]));}}
