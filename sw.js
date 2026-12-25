// One GitHub project scope only. No drafts, local imports, query strings or third-party requests.
const config={"build":"b000cea682fc8141","bytes":708612,"sum":"818ab30617ec0cee37b29ccb0a49ed396089d4f538b5689f9caef0d8dbbeeed5","static":{"alpha.png.webp":7154,"bloom.png.webp":6014,"book01.webp":15884,"book02.webp":24200,"book03.webp":12934,"book04.webp":21012,"book05.webp":18212,"book06.webp":22706,"book07.webp":21604,"book08.webp":17596,"book09.webp":18664,"book10.webp":16180,"book11.webp":32832,"book12.webp":28762,"brick.png.webp":3710,"camera.png.webp":4378,"chelsea.png.webp":4776,"city.jpg.webp":8556,"coffee.png.webp":5816,"coins.png.webp":5284,"dots0.webp":17316,"dots1.webp":10798,"dots2.webp":15728,"fog.jpg.webp":4792,"grass.png.webp":10772,"ibm-plex-mono-cyrillic-400-normal-BPCjvrD2.woff":7196,"ibm-plex-mono-cyrillic-400-normal-DLZYduzh.woff2":8324,"ibm-plex-mono-cyrillic-ext-400-normal-DMdlQ8Kv.woff":5820,"ibm-plex-mono-cyrillic-ext-400-normal-xuaO2J-f.woff2":6912,"ibm-plex-mono-latin-400-normal-B6RhGwqP.woff2":14648,"ibm-plex-mono-latin-400-normal-VQZwGNOI.woff":13116,"ibm-plex-mono-latin-ext-400-normal-BAy4Vx0-.woff2":13356,"ibm-plex-mono-latin-ext-400-normal-C-AVHoYA.woff":11752,"ibm-plex-mono-symbols2-400-normal-CfHJle3d.woff2":5340,"ibm-plex-mono-symbols2-400-normal-zcgetLsW.woff":4512,"ibm-plex-mono-vietnamese-400-normal-B9pY-CC4.woff2":5852,"ibm-plex-mono-vietnamese-400-normal-BZawu-6i.woff":5608,"inter-latin-wght-normal-Dx4kXJAl.woff2":48256,"inter-tight-latin-wght-normal-DX-nOvPD.woff2":44872,"lines0.webp":16414,"lines1.webp":18264,"lines2.webp":13428,"mark.svg":342,"rocket.jpg.webp":3298,"shell.png.webp":5614,"stone.png.webp":4820,"type0.webp":20218,"type1.webp":17312,"type2.webp":19752}}, root=self.registration.scope
const shell='imprint-pages-shell-'+config.build, assets='imprint-pages-assets-'+config.build
const matches=async response=>{
 if(!response || response.status!==200 || response.redirected || !response.headers.get('content-type')?.includes('text/html'))return false
 const bytes=await response.clone().arrayBuffer()
 if(bytes.byteLength!==config.bytes)return false
 const signature=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(signature),n=>n.toString(16).padStart(2,'0')).join('')===config.sum
}
async function bootstrap(){
 const cache=await caches.open(shell)
 if(await matches(await cache.match(root)))return
 // A first visit usually populated HTTP cache. A mismatched CDN copy never replaces a good install.
 // Match the actual public navigation's HTTP cache key. Never copy arbitrary queries into the cache.
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 const exact=clients.map(c=>c.url.split('#')[0]).find(href=>href===root||href===root+'?check=1')
 let response=await fetch(exact||root,{cache:'force-cache',credentials:'omit',redirect:'error'})
 if(!await matches(response)){
  response=await fetch(root,{cache:'reload',credentials:'omit',redirect:'error'})
  if(!await matches(response))throw Error('Release not yet consistent')
 }
 await cache.put(root,response)
 await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(bootstrap()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 const keep=new Set([shell,assets])
 await Promise.all((await caches.keys()).filter(k=>/^imprint-pages-(shell|assets)-[0-9a-f]{16}$/.test(k)&&!keep.has(k)).map(k=>caches.delete(k)))
})()))
async function page(request){
 try{
  const old=await (await caches.open(shell)).match(root)
  if(old)return old
 }catch{}
 const result=await fetch(request)
 try{if(await matches(result))await (await caches.open(shell)).put(root,result.clone())}catch{}
 return result
}
async function resource(request,name){
 const key=root+name
 let cache
 try{
  cache=await caches.open(assets)
  const old=await cache.match(key)
  if(old&&request.cache!=='reload')return old
 }catch{}
 const response=await fetch(request)
 if(cache&&response.status===200&&!response.redirected){
  try{
   const clone=response.clone()
   if((await clone.clone().arrayBuffer()).byteLength===config.static[name])await cache.put(key,clone)
  }catch{}
 }
 return response
}
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||!request.url.startsWith(root)||request.headers.has('range'))return
 const url=new URL(request.url),name=url.pathname.slice(new URL(root).pathname.length)
 if(request.mode==='navigate'&&(name===''||name==='index.html')){
  event.respondWith(page(request));return
 }
 // Originals and cover data are cached by the app after length verification.
 if(!url.search&&Object.prototype.hasOwnProperty.call(config.static,name))event.respondWith(resource(request,name))
})
