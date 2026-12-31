const C='edge-v2';
const F=["./", "index.html", "manifest.json", "pages/library.html", "data/library.js", "data/lessons.js", "css/style.css", "css/premium.css", "css/pro.css", "js/app.js", "js/premium.js", "js/pro.js", "js/library-link.js", "assets/icons/icon-192.png", "assets/icons/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// Network first, so updates show up; cache is the offline fallback
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();if(r.ok)caches.open(C).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request)))});
