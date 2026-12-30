const repo='Nasheiloco/TussiWorld-Content';
const releases='https://api.github.com/repos/'+repo+'/releases';
const newsList=document.getElementById('newsList');
for(const link of document.querySelectorAll('[data-social]')){
 const url=(window.TUSSI_SOCIALS||{})[link.dataset.social];
 if(url && /^https:\/\//i.test(url)){link.href=url;link.target='_blank';link.rel='noopener noreferrer'}
 else{link.removeAttribute('href');link.querySelector('small').textContent='Enlace pendiente'}
}
function renderNews(data,tag){
 if(!newsList)return;
 newsList.replaceChildren();
 const seen=new Set();
 for(const n of [data.news,...(data.newsHistory||[])]){
  if(!n||!n.title||!n.body)continue;
  const key=n.title+'\n'+n.body;if(seen.has(key))continue;seen.add(key);
  const card=document.createElement('article');card.className='news-card';
  if(n.image && /^[a-zA-Z0-9._-]+$/.test(n.image)){
   const img=document.createElement('img');img.alt='';
   img.src=tag?'https://github.com/'+repo+'/releases/download/'+encodeURIComponent(tag)+'/'+encodeURIComponent(n.image):'assets/news/'+n.image;
   img.onerror=()=>img.remove();card.append(img);
  }
  const content=document.createElement('div');content.className='news-content';
  const label=document.createElement('div');label.className='tag';label.textContent='TUSSIWORLD';
  const title=document.createElement('h3');title.textContent=n.title;
  const body=document.createElement('p');
  const clean=n.body.trim();
  body.textContent=clean.length>160?clean.slice(0,157).trimEnd()+'…':clean;
  content.append(label,title);
  if(Number.isFinite(n.publishedAt) && n.publishedAt>0){
   const date=new Date(n.publishedAt);
   if(!Number.isNaN(date.getTime())){
    const time=document.createElement('time');time.className='news-date';time.dateTime=date.toISOString();
    time.textContent=new Intl.DateTimeFormat('es-AR',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Argentina/Buenos_Aires'}).format(date)+' · hora Argentina';
    content.append(time);
   }
  }else{
   const time=document.createElement('small');time.className='news-date';time.textContent='Fecha de publicación no disponible';content.append(time);
  }
  content.append(body);
  if(clean.length>160){
   const details=document.createElement('details'),summary=document.createElement('summary'),full=document.createElement('p');
   summary.textContent='Leer novedad completa';full.textContent=clean;
   details.append(summary,full);content.append(details);
   details.addEventListener('toggle',()=>{body.hidden=details.open;summary.textContent=details.open?'Cerrar novedad':'Leer novedad completa'});
  }
  card.append(content);newsList.append(card);
  if(seen.size>=2)break;
 }
 if(!seen.size)newsList.textContent='Todavía no hay novedades publicadas.';
}
let lastNewsKey='';
let newsLoading=false;
const newsStatus=document.createElement('div');
newsStatus.className='news-status';
newsStatus.setAttribute('role','status');
const refresh=document.getElementById('refreshNews');
if(refresh)refresh.parentElement.after(newsStatus);
async function loadNews(manual=false){
 if(!newsList)return;
 if(newsLoading)return;
 newsLoading=true;
 if(manual&&refresh){refresh.disabled=true;newsStatus.textContent='Consultando novedades…'}
 if(!newsList.querySelector('.news-card') && window.TUSSI_NEWS)renderNews(window.TUSSI_NEWS,window.TUSSI_NEWS.releaseTag);
 try{
  let data=null;
  try{
   const response=await fetch(releases+'/latest?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('GitHub no respondió');
   const release=await response.json();
   const match=(release.body||'').match(/<!-- TUSSIWORLD_NEWS:([A-Za-z0-9+/=]+) -->/);
   if(match){
    const bytes=Uint8Array.from(atob(match[1]),c=>c.charCodeAt(0));
    data=JSON.parse(new TextDecoder().decode(bytes));
    if(data.sourceAssetId){
     const asset=await fetch('https://api.github.com/repos/'+repo+'/releases/assets/'+data.sourceAssetId+'?t='+Date.now(),{headers:{Accept:'application/octet-stream'},cache:'no-store',signal:AbortSignal.timeout(15000)});
     if(asset.ok){
      const payload=await asset.text();
      try{const actual=JSON.parse(payload);if(actual.news&&actual.releaseTag===data.releaseTag)data=actual}catch(e){}
     }
    }
   }
  }catch(e){}
  if(!data?.news){
   try{
    const releasesResponse=await fetch(releases+'?per_page=100&t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(releasesResponse.ok){
     const releasesData=await releasesResponse.json();
     const tags=releasesData.filter(x=>!x.draft&&/^\d+\.\d+\.\d+$/.test(x.tag_name||'')).sort((a,b)=>{
      const av=a.tag_name.split('.').map(Number),bv=b.tag_name.split('.').map(Number);
      return bv[0]-av[0]||bv[1]-av[1]||bv[2]-av[2]
     });
     const release=tags[0],match=(release?.body||'').match(/<!-- TUSSIWORLD_NEWS:([A-Za-z0-9+/=]+) -->/);
     if(match){const bytes=Uint8Array.from(atob(match[1]),c=>c.charCodeAt(0));data=JSON.parse(new TextDecoder().decode(bytes))}
    }
   }catch(e){}
  }
  const live=!!data?.news;
  if(!live){
   const response=await fetch('news.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('No se pudo consultar la copia web');
   data=await response.json();
  }
  if(!data.news)throw Error('Noticias inválidas');
  const key=JSON.stringify(data);
  if(key!==lastNewsKey){renderNews(data,data.releaseTag);lastNewsKey=key}
  if(manual)newsStatus.textContent=live?'Novedades actualizadas.':'Se consultó la última copia publicada.';
 }catch(e){
  if(manual)newsStatus.textContent='No se pudieron consultar las novedades. Intentá de nuevo.';
 }finally{
  newsLoading=false;
  if(refresh)refresh.disabled=false;
 }
}
if(refresh)refresh.onclick=()=>loadNews(true);
loadNews();
if(newsList){
 setInterval(()=>{if(!document.hidden)loadNews()},300000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadNews()});
}
(async()=>{
 if(!document.getElementById('pcDownload'))return;
 try{
  const r=await fetch(releases+'?per_page=100');if(!r.ok)return;
  const list=(await r.json()).filter(x=>!x.draft&&/^launcher-\d+\.\d+\.\d+$/.test(x.tag_name||''));
  list.sort((a,b)=>{
   const x=a.tag_name.slice(9).split('.').map(Number),y=b.tag_name.slice(9).split('.').map(Number);
   return y[0]-x[0]||y[1]-x[1]||y[2]-x[2];
  });
  if(!list.length)return;
  const release=list[0],asset=release.assets.find(x=>/setup.*\.exe$/i.test(x.name));
  document.getElementById('pcVersion').textContent='Minecraft Java · '+release.tag_name.slice(9);
  const link=document.getElementById('pcDownload');link.href=asset?asset.browser_download_url:release.html_url;
  if(!asset)link.textContent='Ver release para PC ↗';
 }catch(e){}
})();
