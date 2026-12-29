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
  if(seen.size>=4)break;
 }
 if(!seen.size)newsList.textContent='Todavía no hay novedades publicadas.';
}
async function loadNews(){
 if(!newsList)return;
 if(!newsList.querySelector('.news-card') && window.TUSSI_NEWS)renderNews(window.TUSSI_NEWS,window.TUSSI_NEWS.releaseTag);
 try{
  const response=await fetch('news.json?t='+Date.now(),{cache:'no-store'});
  if(!response.ok)return;
  const data=await response.json();
  if(data.news)renderNews(data,data.releaseTag);
 }catch(e){}
}
const refresh=document.getElementById('refreshNews');
if(refresh)refresh.onclick=loadNews;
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
