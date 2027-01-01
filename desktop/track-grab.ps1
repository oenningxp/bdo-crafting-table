# The eyes of the minimap tracker (track.js): says where the Black Desert window is and sends a grey picture of one square of it, the minimap.
# It only looks at the screen and talks to the app over a private pipe; it never touches the game. Nothing is saved.
param([string]$pipe)
$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies System.Drawing,System.Core -TypeDefinition @'
using System;using System.Diagnostics;using System.Drawing;using System.Drawing.Imaging;using System.IO;using System.IO.Pipes;using System.Runtime.InteropServices;using System.Text;using System.Threading;
public static class Grab{
  [StructLayout(LayoutKind.Sequential)]public struct RECT{public int l,t,r,b;}[StructLayout(LayoutKind.Sequential)]public struct PT{public int x,y;}
  [StructLayout(LayoutKind.Sequential)]struct TEXDESC{public uint W,H,Mips,Arr,Fmt,Cnt,Qual,Usage,Bind,Cpu,Misc;}
  [StructLayout(LayoutKind.Sequential)]struct MAPPED{public IntPtr Data;public uint Row,Depth;}
  [StructLayout(LayoutKind.Sequential)]struct BOX{public uint l,t,f,r,b,k;}
  [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]static extern bool IsIconic(IntPtr h);[DllImport("user32.dll")]static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")]static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]static extern bool ClientToScreen(IntPtr h,ref PT p);
  [DllImport("user32.dll")]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);[DllImport("user32.dll")]static extern IntPtr GetDC(IntPtr h);[DllImport("user32.dll")]static extern int ReleaseDC(IntPtr h,IntPtr dc);
  [DllImport("gdi32.dll")]static extern bool BitBlt(IntPtr d,int x,int y,int w,int h,IntPtr s,int sx,int sy,int op);
  [DllImport("d3d11.dll")]static extern int D3D11CreateDevice(IntPtr adapter,int type,IntPtr sw,uint flags,IntPtr levels,uint n,uint sdk,out IntPtr dev,out int level,out IntPtr ctx);
  [DllImport("dxgi.dll")]static extern int CreateDXGIFactory1(ref Guid id,out IntPtr f);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int EnumFn(IntPtr self,uint i,out IntPtr o);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int DescFn(IntPtr self,IntPtr buf);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int DupFn(IntPtr self,IntPtr dev,out IntPtr dup);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int AcqFn(IntPtr self,uint ms,IntPtr info,out IntPtr res);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int RelFn(IntPtr self);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate void TexDescFn(IntPtr self,out TEXDESC d);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int MakeTexFn(IntPtr self,ref TEXDESC d,IntPtr init,out IntPtr tex);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int MapFn(IntPtr self,IntPtr res,uint sub,int type,uint flags,out MAPPED m);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate void UnmapFn(IntPtr self,IntPtr res,uint sub);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate void CopyFn(IntPtr self,IntPtr dst,uint dsub,uint x,uint y,uint z,IntPtr src,uint ssub,ref BOX b);
  static T Fn<T>(IntPtr o,int i)where T:class{return (T)(object)Marshal.GetDelegateForFunctionPointer(Marshal.ReadIntPtr(Marshal.ReadIntPtr(o),i*IntPtr.Size),typeof(T));}
  static void Free(ref IntPtr p){if(p!=IntPtr.Zero){Marshal.Release(p);p=IntPtr.Zero;}}
  static void Chk(int hr,string what){if(hr<0)throw new Exception(what+" 0x"+hr.ToString("X8"));}

  static Stream pipe;static readonly object gate=new object();static volatile bool quit=false,shot=false;static volatile int pace=60;static volatile int[] box=null;
  static void Send(char type,byte[] a,byte[] b){lock(gate){byte[] h=new byte[5];int n=a.Length+(b==null?0:b.Length);BitConverter.GetBytes(n).CopyTo(h,0);h[4]=(byte)type;pipe.Write(h,0,5);pipe.Write(a,0,a.Length);if(b!=null)pipe.Write(b,0,b.Length);pipe.Flush();}}
  static void Say(char type,string s){Send(type,Encoding.UTF8.GetBytes(s),null);}

  /* ---- the picture of one rectangle of the screen: from the graphics card (fast), or the old way when that is refused */
  static IntPtr dev,ctx,dup,stage;static int ox,oy,ow,oh,sw,sh;static AcqFn acq;static RelFn rel;static MapFn map;static UnmapFn unmap;static CopyFn copy;static bool noDx=false;static int dxFail=0;static IntPtr buf=Marshal.AllocHGlobal(512);
  static void CloseDx(){Free(ref stage);Free(ref dup);Free(ref ctx);Free(ref dev);sw=sh=0;}
  static void OpenDx(int x,int y){
    IntPtr fac=IntPtr.Zero,ad=IntPtr.Zero,op=IntPtr.Zero,op1=IntPtr.Zero;
    try{Guid gf=new Guid("770aae78-f26f-4dba-a829-253c83d1b387"),go=new Guid("00cddea8-939b-4b83-a340-a685226666cc");Chk(CreateDXGIFactory1(ref gf,out fac),"factory");bool found=false;
      for(uint i=0;!found&&Fn<EnumFn>(fac,12)(fac,i,out ad)>=0;i++){
        for(uint j=0;!found&&Fn<EnumFn>(ad,7)(ad,j,out op)>=0;j++){Chk(Fn<DescFn>(op,7)(op,buf),"desc");int l=Marshal.ReadInt32(buf,64),t=Marshal.ReadInt32(buf,68),r=Marshal.ReadInt32(buf,72),b=Marshal.ReadInt32(buf,76);
          if(x>=l&&x<r&&y>=t&&y<b){found=true;ox=l;oy=t;ow=r-l;oh=b-t;}else Free(ref op);}
        if(!found)Free(ref ad);}
      if(!found)throw new Exception("no screen there");int lv;Chk(D3D11CreateDevice(ad,0,IntPtr.Zero,0x20,IntPtr.Zero,0,7,out dev,out lv,out ctx),"device");
      Chk(Marshal.QueryInterface(op,ref go,out op1),"output1");Chk(Fn<DupFn>(op1,22)(op1,dev,out dup),"duplicate");
      acq=Fn<AcqFn>(dup,8);rel=Fn<RelFn>(dup,14);map=Fn<MapFn>(ctx,14);unmap=Fn<UnmapFn>(ctx,15);copy=Fn<CopyFn>(ctx,46);
    }finally{Free(ref op1);Free(ref op);Free(ref ad);Free(ref fac);}
  }
  /* -> w*h*4 bytes, or null when nothing changed on the screen */
  static byte[] Dx(int x,int y,int w,int h){
    if(dup!=IntPtr.Zero&&!(x>=ox&&y>=oy&&x+w<=ox+ow&&y+h<=oy+oh))CloseDx();
    if(dup==IntPtr.Zero)OpenDx(x+w/2,y+h/2);if(!(x>=ox&&y>=oy&&x+w<=ox+ow&&y+h<=oy+oh))throw new Exception("across screens");
    IntPtr res,tex=IntPtr.Zero;int hr=acq(dup,100,buf,out res);if(hr==unchecked((int)0x887A0027))return null;Chk(hr,"frame");
    try{Guid gt=new Guid("6f15aaf2-d208-4e89-9ab4-489535d34f9c");Chk(Marshal.QueryInterface(res,ref gt,out tex),"texture");
      if(stage==IntPtr.Zero||sw!=w||sh!=h){Free(ref stage);TEXDESC d;Fn<TexDescFn>(tex,10)(tex,out d);if(d.Fmt!=87&&d.Fmt!=28)throw new Exception("colours "+d.Fmt);if(d.W!=ow||d.H!=oh)throw new Exception("turned screen");
        d.W=(uint)w;d.H=(uint)h;d.Mips=1;d.Arr=1;d.Cnt=1;d.Qual=0;d.Usage=3;d.Bind=0;d.Cpu=0x20000;d.Misc=0;Chk(Fn<MakeTexFn>(dev,5)(dev,ref d,IntPtr.Zero,out stage),"stage");sw=w;sh=h;}
      BOX b=new BOX();b.l=(uint)(x-ox);b.t=(uint)(y-oy);b.r=b.l+(uint)w;b.b=b.t+(uint)h;b.k=1;copy(ctx,stage,0,0,0,0,tex,0,ref b);
      MAPPED m;Chk(map(ctx,stage,0,1,0,out m),"map");byte[] o=new byte[w*h*4];for(int i=0;i<h;i++)Marshal.Copy(new IntPtr(m.Data.ToInt64()+(long)i*m.Row),o,i*w*4,w*4);unmap(ctx,stage,0);return o;
    }finally{if(tex!=IntPtr.Zero)Marshal.Release(tex);Marshal.Release(res);rel(dup);}
  }
  static Bitmap Gdi(int x,int y,int w,int h){Bitmap bm=new Bitmap(w,h,PixelFormat.Format32bppRgb);IntPtr scr=GetDC(IntPtr.Zero);try{using(Graphics g=Graphics.FromImage(bm)){IntPtr dc=g.GetHdc();bool ok=BitBlt(dc,0,0,w,h,scr,x,y,0x00CC0020);g.ReleaseHdc(dc);if(!ok)throw new Exception("BitBlt");}return bm;}catch{bm.Dispose();throw;}finally{ReleaseDC(IntPtr.Zero,scr);}}
  static byte[] Take(int x,int y,int w,int h){
    if(!noDx)try{byte[] d=Dx(x,y,w,h);dxFail=0;return d;}catch(Exception e){CloseDx();if(++dxFail==1||dxFail==4)Say('L',"graphics card picture: "+e.Message);if(dxFail<4){Thread.Sleep(150);return null;}noDx=true;}
    using(Bitmap bm=Gdi(x,y,w,h)){BitmapData bd=bm.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppRgb);byte[] o=new byte[w*h*4];Marshal.Copy(bd.Scan0,o,0,o.Length);bm.UnlockBits(bd);return o;}
  }

  static IntPtr game=IntPtr.Zero;static int look=0;
  static string Where(){
    if(game==IntPtr.Zero||!IsWindow(game)||look++%30==0){game=IntPtr.Zero;foreach(Process p in Process.GetProcesses())using(p){try{string n=p.ProcessName;if(n.StartsWith("BlackDesert",StringComparison.OrdinalIgnoreCase)&&n.IndexOf("Launcher",StringComparison.OrdinalIgnoreCase)<0&&n.IndexOf("Patcher",StringComparison.OrdinalIgnoreCase)<0&&p.MainWindowHandle!=IntPtr.Zero)game=p.MainWindowHandle;}catch{}}}
    if(game==IntPtr.Zero)return "none";if(IsIconic(game))return "min";RECT r;PT q=new PT();if(!GetClientRect(game,out r)||!ClientToScreen(game,ref q))return "none";return q.x+","+q.y+","+r.r+","+r.b+","+(GetForegroundWindow()==game?1:0);
  }
  static void Orders(){try{StreamReader sr=new StreamReader(pipe,Encoding.ASCII);string l;while((l=sr.ReadLine())!=null){string[] a=l.Split(' ');
      if(a[0]=="box"){int[] b=new int[4];for(int i=0;i<4;i++)b[i]=int.Parse(a[i+1]);box=b;}else if(a[0]=="off")box=null;else if(a[0]=="pace")pace=Math.Max(30,Math.Min(2000,int.Parse(a[1])));else if(a[0]=="shot")shot=true;else if(a[0]=="noshot")shot=false;else if(a[0]=="quit")break;}}catch{}quit=true;}

  public static void Run(string name){
    try{SetThreadDpiAwarenessContext(new IntPtr(-4));}catch{}
    NamedPipeClientStream p=new NamedPipeClientStream(".",name,PipeDirection.InOut,PipeOptions.Asynchronous);p.Connect(8000);pipe=p;Thread t=new Thread(Orders);t.IsBackground=true;t.Start();
    Stopwatch c=Stopwatch.StartNew();string was="";long asked=-1000,front=-1;uint last=0;int lw=0;int[] g=null;bool fg=false;
    try{while(!quit){long a=c.ElapsedMilliseconds;
      if(a-asked>=200){asked=a;string w=Where();string[] s=w.Split(',');if(s.Length==5){g=new int[4];for(int i=0;i<4;i++)g[i]=int.Parse(s[i]);fg=s[4]=="1";}else{g=null;fg=false;}if(fg){if(front<0)front=a;}else front=-1;if(w!=was){was=w;Say('S',w);last=0;}}
      if(shot&&fg&&a-front>900){shot=false;try{using(Bitmap bm=Gdi(g[0],g[1],g[2],g[3]))using(MemoryStream ms=new MemoryStream()){bm.Save(ms,ImageFormat.Png);Send('B',ms.ToArray(),null);}}catch(Exception e){Say('L',"shot: "+e.Message);Send('B',new byte[0],null);}}
      int[] b=box;if(b==null||!fg){if(dup!=IntPtr.Zero)CloseDx();Thread.Sleep(box==null&&!shot?250:120);continue;}
      int x=g[0]+b[0],y=g[1]+b[1],W=b[2],H=b[3];
      if(W>=60&&H>=60&&b[0]>=0&&b[1]>=0&&b[0]+W<=g[2]&&b[1]+H<=g[3]){byte[] d=Take(x,y,W,H);
        if(d!=null){byte[] o=new byte[W*H];uint sum=2166136261;for(int i=0,j=0;i<o.Length;i++,j+=4){o[i]=(byte)((d[j]*29+d[j+1]*150+d[j+2]*77)>>8);if(i%7==0)sum=(sum^o[i])*16777619;}
          if(sum!=last||lw!=W){last=sum;lw=W;byte[] h=new byte[8];BitConverter.GetBytes(W).CopyTo(h,0);BitConverter.GetBytes(H).CopyTo(h,4);Send('F',h,o);}}}
      int left=pace-(int)(c.ElapsedMilliseconds-a);if(left>0)Thread.Sleep(left);}
    }catch(IOException){}catch(ObjectDisposedException){}finally{CloseDx();}
  }
}
'@
[Grab]::Run($pipe)
