/* Myocardium service worker: precache local files, serve cache-first, refresh in background. */
const CACHE='form-v12';
// The 3D files are big and rarely change, so they live in their own cache: saved on first open, then never downloaded again until this name changes.
const CACHE3D='form-3d-v8',BODY='3d/model/body.glb'; // the body itself hasn't changed, so an update carries the saved copy over
const FILES=['./','index.html','css/app.css','js/icons.js','js/defaults.js','js/store.js','js/ui.js','fonts/anton.woff2','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-512-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.match(BODY).then(async b=>{if(b)await(await caches.open(CACHE3D)).put(BODY,b)}).then(()=>caches.keys()).then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==CACHE3D).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 const path=new URL(r.url).pathname.slice(new URL('./',location).pathname.length);
 if(path.startsWith('3d-test/'))return;
 if(path.startsWith('3d/')){e.respondWith(caches.open(CACHE3D).then(async c=>await c.match(r,{ignoreSearch:true})||fetch(r.url,{cache:'no-cache'}).then(res=>{if(res.ok&&res.type==='basic')e.waitUntil(c.put(r,res.clone()));return res}).catch(()=>new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}}))));return}
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('index.html'):null);
  const net=fetch(r).then(res=>{if(res.ok&&res.type==='basic')c.put(r,res.clone());return res}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  return (await net)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}});
 }));
});
