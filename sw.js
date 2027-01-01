/* v47: تحديث نظيف — الشبكة أولاً لصفحة اللعبة، وكاش للباقي، ومسح كل الكاش القديم */
const CACHE = "yugi-duel-v47";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});

self.addEventListener("activate", e=>{
  e.waitUntil(
    caches.keys()
      .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method!=="GET") return;
  const url = new URL(req.url);
  const shell = req.mode==="navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if(shell){
    // صفحة اللعبة: الشبكة الأول (عشان أي نشر جديد يبان فوراً)، والكاش لو مفيش نت
    e.respondWith(
      fetch(req, {cache:"no-store"})
        .then(res=>{
          const copy = res.clone();
          caches.open(CACHE).then(c=>c.put(req, copy)).catch(()=>{});
          return res;
        })
        .catch(()=>caches.match(req, {ignoreSearch:true}).then(hit=>hit || caches.match("./index.html")))
    );
    return;
  }
  // باقي الملفات: كاش أول
  e.respondWith(
    caches.match(req, {ignoreSearch:true}).then(hit=>{
      if(hit) return hit;
      return fetch(req).then(res=>{
        const copy = res.clone();
        caches.open(CACHE).then(c=>c.put(req, copy)).catch(()=>{});
        return res;
      });
    })
  );
});
