const V="chroniques-v209", EXT="pq-ext", /* polices et SDK : gardés d'une version à l'autre */ SHELL=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-fl-192.png","icon-fl-512.png","fond-bibliotheque.webp","fond-biblio-g.webp","fond-biblio-d.webp","fond-espace.webp","fond-instruments.svg","fond-clef.svg","fond-canard.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=="pq-meta"&&x!==EXT).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  const u=new URL(r.url);
  /* Icône de l'appli installée selon le thème : même adresse de manifeste, contenu adapté au thème mémorisé par la page */
  if(u.origin===location.origin && u.pathname.endsWith("manifest.webmanifest")){
    e.respondWith((async()=>{
      const base = await fetch(r).catch(()=>caches.match(r,{ignoreSearch:true}));
      let th=""; try { const h=await (await caches.open("pq-meta")).match("pq-theme"); th = h ? await h.text() : ""; } catch(x){}
      if(!base || th!=="med") return base; /* Mercenaire par défaut (manifeste du dépôt) ; Aventurier si mémorisé */
      const m = await base.clone().json();
      m.background_color = m.theme_color = "#1d0a22";
      m.icons = m.icons.map(i=>Object.assign({}, i, {src: i.src.replace("icon-fl-","icon-")}));
      return new Response(JSON.stringify(m), {headers:{"Content-Type":"application/manifest+json"}});
    })());
    return;
  }
  const own=u.origin===location.origin, sdk=u.hostname==="www.gstatic.com"||u.hostname.endsWith("googleapis.com")&&u.pathname.includes("/css")||u.hostname==="fonts.gstatic.com";
  if(!own&&!sdk) return;
  if(own && (r.mode==="navigate"||u.pathname.endsWith("/")||u.pathname.endsWith("index.html"))){
    /* Réseau d'abord, mais jamais d'attente sans fin : au bout de 3 s (ou si le serveur répond une erreur), on ouvre la copie gardée ; la nouvelle arrive en arrière-plan */
    const net=fetch(r).then(async res=>{ if(res.ok){ const c=await caches.open(V); await c.put(r,res.clone()); } return res; });
    e.waitUntil(net.catch(()=>{}));
    e.respondWith((async()=>{
      const old=()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match("index.html"));
      const first=await Promise.race([net.catch(()=>null), new Promise(ok=>setTimeout(ok,3000,null))]);
      if(first&&(first.ok||first.type==="opaqueredirect")) return first;
      return (await old())||first||net;
    })());
    return;
  }
  if(sdk){ /* la feuille de polices est demandée en CORS : sinon sa réponse est opaque et n'était jamais gardée */
    const q=u.hostname.endsWith("googleapis.com")?new Request(r.url,{mode:"cors",credentials:"omit"}):r;
    e.respondWith(caches.open(EXT).then(async c=>{
      const hit=await c.match(r.url);
      const net=fetch(q).then(async res=>{ if(res.ok) await c.put(r.url,res.clone()); return res; });
      if(hit){ e.waitUntil(net.catch(()=>{})); return hit; }
      return net;
    }));
    return;
  }
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{ if(res&&res.ok) c.put(r,res.clone()); return res; }).catch(()=>hit);
    return hit||net;
  }));
});
