const CACHE='m4self-alpha-0.08-assistant';
const FILES=['./','./index.html','./styles.css','./app.js','./core.js','./manifest.webmanifest','./icons/icon.svg','./fonts/Manrope.ttf'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('m4self-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
if(r.mode==='navigate'){event.respondWith(fetch(r).catch(()=>caches.match('./index.html')));return}
event.respondWith(caches.match(r).then(hit=>hit||fetch(r)))});
