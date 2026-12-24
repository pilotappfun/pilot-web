'use strict'
const workspaceIcons={
 extension:'M10 4a2.5 2.5 0 1 1 5 0v1h5v5h1a2.5 2.5 0 0 1 0 5h-1v5h-5a2.5 2.5 0 0 0-5 0H4v-6a2.5 2.5 0 1 0 0-5V5h6z',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 bell:'M5 10a7 7 0 1 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0',
 recent:'M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v6l4 2',
 mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'
}
const shortQuery=q=>q.map(x=>displayQuery(x)===x&&x.length>16?x.slice(0,5)+'…'+x.slice(-4):displayQuery(x)).join(' / ')
function recentResearch(){
 const seen=new Set()
 return db.events.map((e,i)=>({...e,i})).filter(e=>{
   if(!e.q||!e.msg.startsWith('Searched '))return false
   const key=e.q.join('|')
   if(seen.has(key))return false
   seen.add(key);return true
 })
}
function sidebarTools(){
 const entries=recentResearch().slice(0,5)
 const noteRows=db.notes.slice(0,4).map((n,i)=>btn('edit:'+i,'note','<span class="cut">'+esc(n.text.split('\n')[0])+'</span>','nav recent')).join('')
 return '<div class="scroll"><section class="shelf">'+btn('finder','search','Search workspace<kbd>Alt K</kbd>','nav finder')+
 '<div class="row label">Recent research'+btn('Research','arrow','','end icon','Open Research')+'</div>'+
 (entries.length?entries.map(e=>btn('resume:'+e.i,e.q.length===2?'compare':'recent','<span class="cut">'+esc(shortQuery(e.q))+'</span>','nav recent')).join(''):
 '<small class="quiet">Reopen recent lookups here after your first search.</small>')+
 '<div class="row label">Notes'+btn('note','plus','','end icon','New note')+'</div>'+
 (noteRows||btn('note','new','Write a note','nav recent'))+'</section></div>'
}
function restoreQuery(q){
 cancel();draft=q[0];second=q[1]||'';mode=second?'Compare':'Token lookup';go('Research');$('#q').focus()
}
function findWorkspace(){
 popup('Search workspace','<input type="search" aria-label="Search workspace" placeholder="Notes, tokens and recent lookups"><div id="matches"></div>')
 const field=modal.querySelector('input')
 function matches(){
  const term=field.value.toLowerCase().trim()
  const rows=[
   ...recentResearch().map(e=>['resume:'+e.i,'recent',shortQuery(e.q),'Research',e.q.join(' ')]),
   ...db.notes.map((n,i)=>['edit:'+i,'note',n.text,'Note','']),
   ...db.watch.map((w,i)=>['saved:'+i,'save',w.name,'Watchlist',w.q+' '+(w.title||'')])
  ]
  $('#matches').innerHTML=rows.filter(r=>r.slice(2).join(' ').toLowerCase().includes(term)).map(([action,k,t,label])=>btn(action,k,'<span class="cut">'+esc(t)+'</span><small class="end">'+label+'</small>','nav')).join('')||'<p>No matches in this workspace.</p>'
 }
 field.oninput=matches
 field.onkeydown=e=>{if(e.key==='Enter')$('#matches button')?.click();if(e.key==='ArrowDown')$('#matches button')?.focus()}
 matches()
}
const releases=[
 ['windows-1','Windows','Pilot for Windows','Explore Solana pools, check your microphone and test speech output on this device. Model access and transcription require a configured Pilot service.','Download','View the app','screen'],
 ['search-1','Web','Pick up a previous lookup','Search your notes, saved tokens and recent research with Alt K. Reopen a lookup and edit the symbols before requesting fresh data.','finder','Search workspace','search'],
 ['compare-1','Web','Compare two tokens side by side','Compare price, liquidity and 24-hour activity across the most liquid matching pools. Save a snapshot to your notes for later.','compare','Compare tokens','compare'],
 ['access-1','Web','Review your connections','See which features run on this device, review data sharing and disconnect public research from one place.','Connections','Manage access','Connections']
]
function unread(id){return !(db.readUpdates||[]).includes(id)}
function bell(){
 const n=releases.filter(r=>unread(r[0])).length
 return btn('updates','bell',n?'<i></i>':'','icon bell','Updates'+(n?' · '+n+' unread':''))
}
function featureArt(id){
 const images={
 'windows-1':'<img alt="Pilot for Windows conversation screen" src="./'+(db.light?'Light':'Conversation')+'.png">',
 'search-1':'<div class="keys"><span>'+icon('search')+'</span><kbd>Alt</kbd><kbd>K</kbd></div>',
 'compare-1':'<div class="pairArt"><b>'+coin(starters[0])+'SOL</b>'+icon('compare')+'<b>'+coin(starters[2])+'JUP</b></div>',
 'access-1':'<div class="accessArt"><span>'+icon('mic')+'</span><i></i><b>'+logo+'</b><i></i><span>'+icon('globe')+'</span></div>'
 }
 return '<div class="featureArt" aria-hidden="true">'+images[id]+'</div>'
}
function showStartupUpdates(){
 if(!db.hideUpdates&&!document.querySelector('dialog[open]'))openUpdates()
}
function openUpdates(){
 if($('#news'))return
 const d=document.createElement('dialog')
 d.id='news';d.setAttribute('aria-labelledby','newsTitle')
 d.innerHTML=`<div class="newsBar row"><h2 id="newsTitle">Updates</h2>
 <select aria-label="Filter updates" class="end"><option value="All">All</option><option>Web</option><option>Windows</option></select>
 <button value="close" class="icon" aria-label="Close updates">${icon('close')}</button></div>
 <div id="story" aria-live="polite" aria-atomic="true"></div>
 <div class="row newsFoot"><button value="prev" class="icon" aria-label="Previous update">${icon('arrow')}</button>
 <div id="pages" class="row"></div>
 <button value="next" class="icon" aria-label="Next update">${icon('arrow')}</button>
 <button value="read" class="end">Mark all read</button></div>
 <label class="newsPref"><input type="checkbox">Never show again</label>`
 body.append(d)
 const pref=d.querySelector('input')
 pref.checked=!!db.hideUpdates
 let closing=false
 async function dismiss(){
   if(closing)return
   closing=true
   const target=$('.bell')
   const animate=target&&target.offsetWidth&&!reduced.matches&&!db.paused&&d.animate
   if(animate){
     const box=d.getBoundingClientRect(),r=target.getBoundingClientRect()
     const x=r.left+r.width/2-box.left-box.width/2,y=r.top+r.height/2-box.top-box.height/2
     d.classList.add('docking')
     const flight=d.animate([
       {transform:'translate(0,0) scale(1)',opacity:1},
       {transform:'translate('+x*.56+'px,'+y*.35+'px) scale(.46,.37)',opacity:.94,offset:.55},
       {transform:'translate('+x+'px,'+y+'px) scale(.025)',opacity:0}
     ],{duration:355,easing:'cubic-bezier(.36,.02,.44,1)',fill:'forwards'})
     await flight.finished.catch(()=>{})
     if(!reduced.matches)target.querySelector('svg')?.animate([{transform:'scale(.88)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:220})
   }
   d.close()
   target?.focus({preventScroll:true})
 }
 pref.onchange=()=>{
   db.hideUpdates=pref.checked;save()
   if(pref.checked)dismiss()
 }
 d.oncancel=e=>{e.preventDefault();dismiss()}
 let items=releases,index=Math.max(0,releases.findIndex(r=>unread(r[0])))
 const story=d.querySelector('#story'),pages=d.querySelector('#pages')
 function mark(rows){
   db.readUpdates=[...new Set([...(db.readUpdates||[]),...rows.map(r=>r[0])])]
   save()
   $('.bell').outerHTML=bell()
 }
 function draw(){
   const [id,type,title,copy,a,label,k]=items[index]
   const fresh=unread(id)
   story.innerHTML=featureArt(id)+`<article><small>${type} &nbsp;·&nbsp; December 24, 2026${fresh?' &nbsp;·&nbsp; New':''}</small>
   <h3>${title}</h3><p>${copy}</p><button class="primary" value="open">${icon(k)}${label}</button></article>`
   story.scrollTop=0
   if(fresh)mark([items[index]])
   pages.innerHTML=items.map((r,i)=>'<button aria-label="Update '+(i+1)+' of '+items.length+' · '+r[2]+'" aria-current="'+(i===index)+'" value="'+i+'"></button>').join('')
   for(const v of ['next','prev'])d.querySelector('[value='+v+']').disabled=items.length<2
   const read=d.querySelector('[value=read]'),all=releases.every(r=>!unread(r[0]))
   read.textContent=all?'All read':'Mark all read';read.disabled=all
 }
 const step=delta=>{index=(index+delta+items.length)%items.length;draw()}
 d.querySelector('select').onchange=e=>{
  items=releases.filter(r=>e.target.value==='All'||r[1]===e.target.value)
  index=0;draw()
 }
 d.onkeydown=e=>{
  if(closing){e.preventDefault();return}
  if(e.target.tagName==='SELECT'||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const dot=pages.contains(e.target)
  step(e.key==='ArrowLeft'?-1:1)
  if(dot)pages.children[index].focus()
 }
 d.onclick=e=>{
  if(closing){e.preventDefault();return}
  const b=e.target.closest('button')
  if(!b){
   const r=d.getBoundingClientRect()
   if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss()
   return
  }
  const v=b.value
  if(v==='close'){dismiss();return}
  if(v==='read'){mark(releases);draw();d.querySelector('[value=close]').focus();return}
  if(v==='open'){d.close();act(items[index][4]);return}
  if(v==='prev'||v==='next')step(v==='prev'?-1:1)
  else{index=Number(v);draw();pages.children[index].focus()}
 }
 d.onclose=()=>{d.remove();refreshProfile();if(!modal.open&&document.activeElement===body)$('.bell')?.focus()}
 draw();d.showModal();d.querySelector('[value=close]').focus()
}

const windowsLogo='<svg viewBox="0 0 22 22" fill="currentColor" aria-hidden="true"><path d="M1 1h9v9H1zm11 0h9v9h-9zM1 12h9v9H1zm11 0h9v9h-9z"/></svg>'
function renderDownload(){
 const win=$('#content')
 main.querySelector('h1').textContent='Pilot for Windows'
 win.innerHTML=`<div class="appLead"><div><p>Research Solana from your desktop. Compare pools, keep your library on your PC and review each request for window access.</p>
 <button type="button" class="primary get" disabled aria-describedby="buildState">${windowsLogo} Download for Windows</button>
 <small id="buildState">Windows beta · Coming soon</small><small class="buildInfo">We’re finishing sign-in and AI for Windows.</small></div>
 <button type="button" class="preview" aria-label="Enlarge Pilot desktop screenshot"><img class="desktopShot" alt="Pilot for Windows conversation preview"><span>${icon('expand')}</span></button></div>
 <details class="install"><summary>Setup and package details</summary>
 <p>Pilot is a Windows desktop app built with .NET Framework and WPF. The preview shows an earlier build. The release package and installation instructions will appear here when the download is ready.</p></details>
 <div class="groupTitle">Included in the Windows build</div>
 ${service(icon('Research'),'Solana research','Look up pools, open hourly charts and inspect public wallet history. No wallet signing or trading.','')}
 ${service(icon('mic'),'Voice','Check your microphone and test Windows speech. Voice transcription requires a connected service and your approval.','')}
 ${service(icon('chip'),'Custom AI','Ask about Solana pools, liquidity and token launches. Chat is live on the web. Windows integration is in progress.','')}
 ${service(icon('screen'),'Window permissions','Choose a window and enable snapshots or navigation separately. Model-guided actions require a connected service and individual approval. Take over revokes access.','')}
 <p>Your desktop library stays on your PC. Cross-device library sync is not available yet.</p>`
 updateShot()
 win.querySelector('.preview').onclick=()=>{
   popup('Pilot for Windows','<img class="fullShot" src="'+$('.desktopShot').src+'" alt="Earlier Windows app conversation screen">')
   modal.classList.add('wideShot')
   modal.addEventListener('close',()=>modal.classList.remove('wideShot'),{once:true})
 }
}
function updateShot(){const img=$('.desktopShot');if(img)img.src='./'+(db.light?'Light':'Conversation')+'.png'}


function extensionPage(){
 const page=main.querySelector('.page')
 page.classList.add('extensionPage')
 page.innerHTML=`<div class="extIntro">
 <div><h1>Pilot Extension</h1><p>Ask about a chart without leaving your tab.</p></div>
 <div class="chromeOffer"><button type="button" class="primary get" disabled aria-describedby="chromeState"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="12" r="4.2"/><path d="M2.2 7A11 11 0 0 1 21.5 6.5H12A5.5 5.5 0 0 0 6.6 11.1Z M22.1 7.8A11 11 0 0 1 13 23L17 14.4A5.5 5.5 0 0 0 15.5 7.8Z M11.4 23A11 11 0 0 1 1.6 8.4L7.3 15A5.5 5.5 0 0 0 14.5 16.9Z"/></svg> Add to Chrome</button><small id="chromeState">Coming soon</small></div></div>
 <figure class="extFilm">
 <video muted playsinline preload="metadata" poster="./chart-preview.png" aria-label="Concept on a simulated Axiom chart. Asked what stands out on a candle, Pilot highlights quadrupled volume and explains the chart cannot identify buyers." aria-describedby="extCaption"><source src="./chart-preview.webm" type="video/webm"></video>
 <figcaption id="extCaption"><span>Concept preview · Simulated data</span>
 <div class="filmTools"><button class="outline" type="button" id="extPlay">Play preview</button><button type="button" class="outline" id="extFull" aria-label="Full screen" hidden>${icon('expand')}</button></div></figcaption>
 </figure>
 <div class="extInfo"><h2>Keep the chart in view.</h2><div><p>In this concept, you choose a chart to share. Pilot opens at the top of the tab, highlights the candle and explains what changed.</p>
 <small>The extension isn’t available yet. You can research Solana tokens on the web today.</small>
 <div>${btn('Research','Research','Open Research','outline')}</div></div></div>`
 const video=page.querySelector('video'),toggle=$('#extPlay')
 const full=page.querySelector('#extFull')
 if(document.fullscreenEnabled&&video.requestFullscreen||video.webkitEnterFullscreen){
  full.hidden=false
  full.onclick=async()=>{try{if(document.fullscreenEnabled&&video.requestFullscreen)await video.requestFullscreen();else video.webkitEnterFullscreen();video.controls=true;if(video.paused)play()}catch{video.controls=true}}
  video.onfullscreenchange=()=>{video.controls=!!document.fullscreenElement}
  video.onwebkitendfullscreen=()=>{video.controls=false}
 }
 const button=()=>{toggle.textContent=video.ended?'Replay preview':video.paused?'Play preview':'Pause preview'}
 const play=()=>video.play().catch(button)
 video.onplaying=video.onpause=video.onended=button
 toggle.onclick=()=>video.paused?play():video.pause()
 const stop=()=>video.pause()
 video.querySelector('source').onerror=()=>{full.hidden=toggle.hidden=true;$('#extCaption span').textContent='Concept still'}
 const hide=()=>{if(document.hidden)stop()}
 document.addEventListener('visibilitychange',hide)
 reduced.addEventListener('change',stop)
 video.release=()=>{stop();document.removeEventListener('visibilitychange',hide);reduced.removeEventListener('change',stop)}
 if(!reduced.matches&&!db.paused&&!document.hidden)play()
}


