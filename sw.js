const V="chroniques-v115", SHELL=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-livre-192.png","fond-bibliotheque.webp","fond-biblio-g.webp","fond-biblio-d.webp","fond-espace.webp","fond-instruments.svg","fond-clef.svg","fond-canard.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  const u=new URL(r.url);
  const own=u.origin===location.origin, sdk=u.hostname==="www.gstatic.com"||u.hostname.endsWith("googleapis.com")&&u.pathname.includes("/css")||u.hostname==="fonts.gstatic.com";
  if(!own&&!sdk) return;
  if(own && (r.mode==="navigate"||u.pathname.endsWith("/")||u.pathname.endsWith("index.html"))){
    e.respondWith(fetch(r).then(res=>{ const cp=res.clone(); caches.open(V).then(c=>c.put(r,cp)); return res; }).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{ if(res&&res.ok&&(own||res.type==="cors"||res.type==="basic")) c.put(r,res.clone()); return res; }).catch(()=>hit);
    return hit||net;
  }));
});
