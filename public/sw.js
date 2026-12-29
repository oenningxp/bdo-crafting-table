self.addEventListener("install",e=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
/* sent by worker/push.js: {t: title, b: text, g: tag (a newer one replaces it), u: page to open} */
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(d.t||"BDO Crafting Table",{body:d.b||"",tag:d.g||"bdoct",renotify:true,icon:"/icon-192.png",badge:"/icon-192.png",data:{u:d.u||"/"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=new URL((e.notification.data||{}).u||"/",self.location.origin);if(u.origin!==self.location.origin)return;
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async L=>{for(const c of L)if("focus" in c){if(u.hash&&"navigate" in c)await c.navigate(u.href).catch(()=>{});return c.focus()}return self.clients.openWindow(u.href)}))});
