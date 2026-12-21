// ZARE service worker: app shell is cached, so the app opens without internet.
// Change VERSION whenever any app file changes, so phones pick up the update.
const VERSION='zare-v116';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./apple-touch-icon.png','./splash.jpg','./logo.jpg','./feed-prices.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(u.origin===location.origin&&u.pathname.endsWith('/feed-prices.json')){e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{if(res.ok)caches.open(VERSION).then(c=>c.put(r,res.clone()));return res}).catch(async()=>await caches.match(r)||new Response('',{status:504})));return;}
  if(u.origin!==location.origin&&!font)return;
  e.respondWith(caches.open(VERSION).then(async c=>{
    const isAppPage=r.mode==='navigate'||u.pathname.endsWith('/index.html')||u.pathname.endsWith('/');
    if(isAppPage){
      try{const fresh=await fetch(r,{cache:'no-store'});if(fresh&&fresh.ok){c.put('./index.html',fresh.clone());return fresh}}catch(_){}
      return (await c.match(r,{ignoreSearch:true}))||(await c.match('./index.html'))||new Response('',{status:504});
    }
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    const res=await net;return res||new Response('',{status:504})}))});
