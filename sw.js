const CACHE='daily-english-v7-20261229';
const FILES=['./','./index.html','./style.css','./app.js','./listening.js','./lessons.js','./audio-manifest.js','./manifest.webmanifest','./icon-a-192.png','./icon-a-512.png','./icon-a-maskable-512.png','./fonts/NotoSans.ttf','./fonts/Literata.ttf','./fonts/NotoSansJP.woff2',...Array.from({length:30},(_,i)=>'./audio/lesson-'+String(i+1).padStart(3,'0')+'.mp3'),...Array.from({length:30},(_,i)=>'./audio/vocabulary-'+String(i+1).padStart(3,'0')+'.mp3')];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('daily-english-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function partialResponse(response,range){
 const body=await response.arrayBuffer(),size=body.byteLength;
 const m=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
 const fail=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size,'Accept-Ranges':'bytes'}});
 if(!m||(!m[1]&&!m[2])||size===0)return fail();
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
 const end=m[1]?(m[2]?Math.min(size-1,Number(m[2])):size-1):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return fail();
 const headers=new Headers(response.headers);
 headers.delete('Content-Encoding');headers.set('Content-Length',String(end-start+1));headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);headers.set('Accept-Ranges','bytes');
 return new Response(body.slice(start,end+1),{status:206,headers});
}
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
 event.respondWith(caches.open(CACHE).then(async c=>{
  if(req.mode==='navigate')return (await c.match('./index.html'))||fetch(req);
  const hit=await c.match(req,{ignoreSearch:true});
  if(hit){const range=req.headers.get('range');return range?partialResponse(hit,range):hit;}
  try{const res=await fetch(req);if(res.status===200&&!req.headers.has('range'))await c.put(req,res.clone());return res}catch{return Response.error()}
 }));
});
