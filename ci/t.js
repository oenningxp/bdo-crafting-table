const path=require('path'),D=path.resolve(__dirname,'../desktop'),fs=require('fs');const E=require('electron');const {app,BrowserWindow,protocol,ipcMain}=E;
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const say=(...a)=>fs.appendFileSync(__dirname+'/out.txt',a.join(' ')+'\n');
app.whenReady().then(async()=>{const {screen,desktopCapturer}=E,P=__dirname+'/../public/',M={html:'text/html',js:'text/javascript',json:'application/json',txt:'text/plain'};
 protocol.handle('app',async q=>{const n=new URL(q.url).pathname.slice(1),f=n==='__scan'?D+'/scan.html':n==='__scan-over'?D+'/scan-over.html':n.startsWith('__ocr/')?D+'/ocr/'+n.slice(6):P+n;try{return new Response(fs.readFileSync(f),{headers:{'content-type':M[f.split('.').pop()]||'application/octet-stream'}})}catch(e){say('404',n);return new Response('',{status:404})}});
 const page=new BrowserWindow({show:false,webPreferences:{preload:path.join(D,'preload.js'),contextIsolation:true,sandbox:true}});ipcMain.on('app-info',e=>{e.returnValue={version:'1.16.0',platform:'windows',overlay:false}});
 say('displays',JSON.stringify(screen.getAllDisplays().map(d=>[d.bounds,d.scaleFactor])));await page.loadURL('app://bdoct/robots.txt');
 let over=null;app.on('browser-window-created',(e,w)=>{setTimeout(()=>{if(!w.isDestroyed()&&/scan-over/.test(w.webContents.getURL()))over=w},1500)});
 const S=require(D+'/scan.js')({app,BrowserWindow,screen,desktopCapturer,ipcMain,path,getWin:()=>page,getOverlay:()=>null,log:(...a)=>say('LOG',...a)});
 page.webContents.on('console-message',e=>say('MSG',e.message));const v=fs.readdirSync(P+'journal').find(x=>fs.existsSync(P+'journal/'+x+'/scan.json')),js=fs.readdirSync(P).find(x=>/^scan-/.test(x));
 const green=im=>{const b=im.toBitmap();let n=0;for(let i=0;i<b.length;i+=4)if(Math.abs(b[i+2]-47)<12&&Math.abs(b[i+1]-158)<12&&Math.abs(b[i]-68)<12)n++;return n};const wait=ms=>new Promise(r=>setTimeout(r,ms));
 say('start',JSON.stringify(await page.webContents.executeJavaScript(`BDOCT_APP.scan.on(m=>console.log(JSON.stringify(m.t==="add"?{...m,ids:m.ids.length}:m)));BDOCT_APP.scan.start({js:${JSON.stringify(js)},lib:"journal/${v}/",done:[]})`)));
 await wait(20000);const shot=async n=>{if(!over)return say('no overlay');say('overlay',n,over.isVisible(),JSON.stringify(over.getBounds()),await over.webContents.executeJavaScript('document.body.children.length+" marks"'));const im=await over.webContents.capturePage();const G=(await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:1920,height:1080}}))[0].thumbnail;say('green on overlay',green(im),'· green in the screen picture',green(G),JSON.stringify(G.getSize()))};
 await shot('a');for(const n of ['b','c']){say('--',n);fs.writeFileSync(__dirname+'/show.txt',n);await wait(7000);await shot(n)}
 const L=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:1920,height:1080}});fs.writeFileSync(__dirname+'/screen.png',L[0].thumbnail.toPNG());
 S.stop('user');await wait(500);app.exit(0)}).catch(e=>{say('FAIL',e.stack);app.exit(1)});
