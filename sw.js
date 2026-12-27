const prefix='snow-'+self.registration.scope,cache=prefix+'v1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','index.html','app.webmanifest','style.css','game.js','archive.js','icon.png','small.png','album.bin','winter.mp3','bell.mp3'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 let r=e.request
 if(!r.url.startsWith(self.registration.scope)||r.method!=='GET')return
 e.respondWith((async()=>{
 let res=await (await caches.open(cache)).match(r,{ignoreSearch:true})
 if(!res)return fetch(r)
 let range=/^bytes=(\d+)-(\d*)$/.exec(r.headers.get('range')||'')
 if(!range)return res
 let b=await res.blob(),s=+range[1],t=range[2]?Math.min(+range[2]+1,b.size):b.size
 return new Response(b.slice(s,t),{status:206,headers:{'Content-Range':'bytes '+s+'-'+(t-1)+'/'+b.size,'Content-Type':b.type,'Content-Length':t-s,'Accept-Ranges':'bytes'}})
 })())
})
