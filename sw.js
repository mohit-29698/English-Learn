const C='edge-v14';
const F=["./", "index.html", "manifest.json", "css/style.css", "js/app.js", "js/pro.js", "data/lessons.js", "data/library.js", "assets/icons/icon-192.png", "assets/icons/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// Network first, so updates show up; cache is the offline fallback
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();if(r.ok)caches.open(C).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request)))});
