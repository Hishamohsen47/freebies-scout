// Freebies Scout service worker. Only public runtime assets enter Cache Storage.
const V = 'freebies-scout-2026-12-22-p11';
const scope = self.registration.scope;
const index = new URL('index.html', scope).href;
const coreNames = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png'];
const dataNames = ['leads.json','scout.json'];
const assetURLs = new Set(coreNames.map(name=>new URL(name,scope).href));
const dataURLs = new Set(dataNames.map(name=>new URL(name,scope).href));
self.addEventListener('install', e => {
  e.waitUntil((async()=>{
    const cache=await caches.open(V);
    await cache.addAll([...assetURLs]);
    // Data is optional during install; a failed feed must not prevent offline launch.
    await Promise.allSettled([...dataURLs].map(url=>cache.add(url)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(k=>k.startsWith('freebies-scout-')&&k!==V).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
async function fresh(request, key) {
  const cache=await caches.open(V);
  try{
    const response=await fetch(request);
    if(response.ok){
      // A storage-quota failure must not hide a successful network response.
      try{await cache.put(key,response.clone())}catch(e){}
      return response;
    }
    if(response.status!==429&&response.status<500)return response;
    const cached=await cache.match(key);
    return cached||response;
  }catch(error){
    const cached=await cache.match(key);
    if(cached)return cached;
    throw error;
  }
}
self.addEventListener('fetch', e => {
  const request=e.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const canonical=url.origin+url.pathname;
  if(url.origin!==location.origin)return;
  if(request.mode==='navigate'&&(canonical===scope||canonical===index)){
    // Do not send private share-target query strings to the origin or cache them.
    e.respondWith(fresh(index,index));return;
  }
  if(dataURLs.has(canonical)){e.respondWith(fresh(canonical,canonical));return}
  if(assetURLs.has(canonical)){
    e.respondWith(caches.open(V).then(async cache=>(await cache.match(canonical))||fresh(canonical,canonical)));return;
  }
  // Other paths, external sites and fonts go directly to the network.
});