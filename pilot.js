'use strict'
const $=s=>document.querySelector(s), rail=$('aside'),main=$('main'),modal=$('dialog'),body=document.body
const paths={...workspaceIcons,
panel:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M9 3v18',
new:'M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M10 14l1-4 8-8 3 3-8 8z',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
Research:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5z',
Usage:'M3 20h18M5 16v-4m7 4V4m7 12V8',
Activity:'M2 12h5l3-9 4 18 3-9h5',
Library:'M4 4v16M9 4v16M14 5l5 15',
Connections:'M9 15l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3M10 7l3-3a5 5 0 0 1 7 7l-3 3',
plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6L6 18',down:'M6 9l6 6 6-6',up:'M12 20V4M5 11l7-7 7 7',
user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 1 1 16 0',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
moon:'M21 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
compare:'M3 7h17l-4-4M21 17H4l4 4',
note:'M5 3h14v13l-5 5H5zM14 21v-6h5M9 8h6M9 12h3',
trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4 0v-7',
save:'M6 3h12v18l-6-4-6 4z',
more:'M5 12h.5M12 12h.5M19 12h.5',
screen:'M3 4h18v13H3zM8 21h8m-4 0v-4',
chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
check:'M4 12l5 5L20 6',folder:'M3 6V4h7l2 3h9v13H3z'}
const icon=k=>k?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?3:1.7)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>':''
// Exact silhouette from ./Pilot-20-Banking.svg, shared by the shell and reveal.
const bankingPath='M80 18Q87 15 83 24L67 45 72 78 65 84 52 58 36 71 35 82 30 86 24 74 12 68 17 63 28 63 41 47 15 34 21 27 54 32Z'
const logo='<svg class="pilotMark" aria-hidden="true" viewBox="0 0 100 100" fill="currentColor"><path fill-rule="evenodd" d="'+bankingPath+'"/></svg>'
const starters=[['SOL','So11111111111111111111111111111111111111112','Solana'],['USDC','EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v','USD Coin'],['JUP','JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN','Jupiter']].map(([name,q,title])=>({name,q,title}))
function coin(w){
let i=starters.findIndex(x=>x.q===w.q)
return '<span class="coin">'+(['<svg viewBox="0 0 26 26"><defs><linearGradient id="sol" x2=".35" y2="1"><stop stop-color="#30ffc0"/><stop offset="1" stop-color="#9945ff"/></linearGradient></defs><circle cx="13" cy="13" r="13" fill="#06070a"/><path fill="url(#sol)" d="M5 10l3-3h13l-3 3zm0 1.5h13l3 3H8zM5 19l3-3h13l-3 3z"/></svg>','<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="13" fill="#2775ca"/><path stroke="white" fill="none" stroke-width="1.5" d="M16 10c0-4-7-3-6 0 0 3 6 2 6 5s-6 4-6 0m3-9v2m0 10v2M9 5Q0 13 9 21M17 5q9 8 0 16"/></svg>','<svg viewBox="0 0 26 26"><defs><linearGradient id="jup" x2="1" y2=".5"><stop stop-color="#61e2ca"/><stop offset="1" stop-color="#eed070"/></linearGradient><clipPath id="orb"><circle cx="13" cy="13" r="12"/></clipPath></defs><g clip-path="url(#orb)" stroke="url(#jup)" stroke-width="3.5" fill="none"><path d="M0 2Q23 2 25 22M0 7Q21 7 21 27M0 12Q15 12 16 28M0 17Q9 17 10 28M10 0Q22 0 27 13M1 22l6 5"/></g></svg>'][i]||icon('save'))+'</span>'
}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(a,k,t='',cl='icon',hint='')=>`<button data-a="${a}" class="${cl}" ${hint?'title="'+hint+'" aria-label="'+hint+'"':''}>${icon(k)}${t}</button>`
let db={watch:starters.slice(),notes:[],events:[],light:false,paused:false},persistent=true
try{Object.assign(db,JSON.parse(localStorage.pilotWeb1||'{}'))}catch{persistent=false}
let view='New chat',tab='Watchlist',filter='',mode='Token lookup',draft='',second='',allowed=false,timer,request,results=[],status='',last=[],stamp='',poolTime='',pending=null
const mq=matchMedia('(max-width:760px)'), reduced=matchMedia('(prefers-reduced-motion: reduce)')
const date=t=>new Date(t).toLocaleString([], {month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'})
function toast(s){clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',3000)}
function save(){try{localStorage.pilotWeb1=JSON.stringify(db);persistent=true}catch{persistent=false;toast('Browser storage unavailable · changes stay in this tab')}}
function log(type,msg,q){db.events.unshift({type,msg,q,t:Date.now()});db.events.length=Math.min(db.events.length,250);save()}
function nav(){
body.classList.toggle('light',db.light);body.classList.toggle('pauseFlight',!!db.paused)
rail.innerHTML='<div class="brand"><button type="button" class="brandHome" data-a="New chat" aria-label="Pilot · New chat">'+logo+'Pilot</button><a class="pilotSocial" href="https://x.com/_pilotapp" target="_blank" rel="noopener noreferrer" title="@_pilotapp on X" aria-label="Pilot on X, @_pilotapp (opens in a new tab)"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932zM17.61 20.644h2.039L6.486 3.24H4.298z"/></svg></a>'+btn('rail','close','','mobile icon end','Close navigation')+'</div>'+
['New chat','Research','Library','Activity','Usage'].map((x,i)=>btn(x,i?x:'new',x+(i?'':'<kbd>Alt J</kbd>'),'nav '+(view===x?'active':''))).join('')+
(cloudSite&&identity?btn('historyCloud','folder','Saved chats','nav'):'')+sidebarTools()+
btn('Download','download','Get Pilot for Windows','nav '+(view==='Download'?'active':''))+
btn('Extension','extension','Pilot Extension<small>Coming soon</small>','nav extLink '+(view==='Extension'?'active':''))+
btn('Connections','Connections','Connections','nav '+(view==='Connections'?'active':''))+
'<div class="profile row"><button class="grow accountBtn" data-a="account:profile">'+profileBadge()+'</button>'+btn('settings','more','','icon','Preferences')+'</div>'
$('header').innerHTML=btn('rail','panel','','icon','Toggle sidebar')+'<strong>'+view+'</strong>'+btn('Connections','','<span class="dot"></span>'+(allowed?'Public research':'Research off'),'local end','Research access')+bell()+btn('theme',db.light?'moon':'sun','','icon','Use '+(db.light?'dark':'light')+' mode')
if(view==='New chat'){
 const ca='97TFLEPfoBnFuUGPCUtjwiyLYJg6akMU4KMeiXmRPJNA'
 const chip=document.createElement('button')
 chip.type='button';chip.className='mintCopy';chip.title='Copy '+ca
 chip.setAttribute('aria-label','Copy $PILOT contract address '+ca)
 chip.innerHTML='<span>CA:</span><code>'+ca+'</code><code>'+ca.slice(0,9)+'…'+ca.slice(-8)+'</code><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="13" rx="3"/><path d="M5 15H4a1 1 0 0 1-1-1V6a3 3 0 0 1 3-3h8a1 1 0 0 1 1 1v1"/></svg>'
 chip.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(ca)
   if(!chip.isConnected)return
   toast('Contract address copied')
   const svg=chip.querySelector('svg'),original=svg.innerHTML
   if(!chip.classList.contains('copied')){
    chip.classList.add('copied');svg.innerHTML='<path d="m4 12 5 5L20 6"/>'
    setTimeout(()=>{chip.classList.remove('copied');svg.innerHTML=original},1600)
   }
  }catch{
   if(!chip.isConnected)return
   popup('Copy contract address','<input id="copyMintField" aria-label="Pilot contract address" readonly value="'+ca+'"><p>Select and copy the full address.</p>')
   $('#copyMintField').select()
  }
 }
 const slot=document.createElement('div');slot.className='mintSlot';slot.append(chip);$('header').append(slot)
}
rail.querySelector('.active')?.setAttribute('aria-current','page')
}
function sidebar(open){
body.classList.toggle('open',mq.matches&&open)
body.classList.toggle('closed',!mq.matches&&!open)
$('#shell').inert=mq.matches&&open
rail.inert=!open
if(mq.matches&&(open||document.activeElement!==main))(open?$('.brand .mobile'):$('header button')).focus()
}
mq.onchange=()=>sidebar(!mq.matches)
function wave(){
const c=$('.art canvas');if(!c)return
const W=c.clientWidth,H=c.clientHeight,r=devicePixelRatio
c.width=W*r;c.height=H*r
const g=c.getContext('2d');g.scale(r,r)
let grad=g.createLinearGradient(0,0,W,0),rgb=db.light?'104,104,101':'176,180,188'
for(let [x,a] of [[0,0],[.14,.12],[.28,.38],[.42,.14],[.49,0],[.51,0],[.62,.24],[.75,.39],[.9,.10],[1,0]])grad.addColorStop(x,'rgba('+rgb+','+a+')')
g.strokeStyle=grad;g.lineWidth=.8
for(let j=0;j<39;j++){
let f=j/38;g.beginPath()
for(let x=0;x<=W;x+=2){
let u=x/W,y=99+(H*.18)*Math.sin(u*14-1.9+f*2.1)+24*Math.cos(23*u+1.3-f*1.7)+(f-.5)*52
g.lineTo(x,94+(y-99)*(W<700?.43:.78))}
g.stroke()}
}
const verbs=['researching?','tracking?','comparing?','exploring?']
function sizeWord(){let w=$('#word');if(w){if(w.children.length===1)w.style.transition="none";w.style.width=parseFloat(getComputedStyle(w.lastElementChild).width)+"px";void w.offsetWidth;w.style.transition=""}}
function roll(){
let w=$('#word');if($('#entry')||document.querySelector('dialog[open]')||!w||db.paused||reduced.matches||document.hidden||modal.open)return
if(w.children.length>1)return
let old=w.lastElementChild,n=document.createElement('span')
n.textContent=verbs[(verbs.indexOf(old.textContent)+1)%4]
n.style.transform='translateY(100%)';n.style.opacity=0;w.append(n);sizeWord()
const from=old.getBoundingClientRect().width,to=n.getBoundingClientRect().width
// Keep both glyph runs inside the interpolated slot while moving vertically.
for(const [el,width] of [[old,from],[n,to]])el.animate([{scale:(from/width)+' 1'},{scale:(to/width)+' 1'}],{duration:550,easing:'cubic-bezier(.65,0,.35,1)'})
old.style.transform='translateY(-100%)';old.style.opacity=0;n.style.transform='none';n.style.opacity=1;setTimeout(()=>old.remove(),580)}
const cycleMs=3600
let rotation=setInterval(roll,cycleMs)
window.onresize=()=>{wave();sizeWord()}
let chatDraft=''
function home(){
main.innerHTML=`<div class="home"><a href="#download" class="flightNotice" data-a="Download"><span class="flightIcon" aria-hidden="true">${logo}</span><span>To let Pilot work in your apps, you’ll need <b>Pilot for Windows</b>.</span><strong>Coming soon ${icon('arrow')}</strong></a><div class="hero"><div class="art"><canvas aria-hidden="true"></canvas>${logo}</div>
<h1 aria-label="What are we researching?">What are we <span aria-hidden="true" id="word"><span>researching?</span></span></h1>
<form class="composer"><textarea aria-label="Message Pilot" placeholder="Ask Pilot anything…" maxlength="24000" rows="1">${esc(chatDraft)}</textarea>
<div class="tools">${btn('plus','plus','','plus','Add to workspace')}${btn('mode','chip','Pilot'+icon('down'),'mode')}${btn('submit','up','','end send','Send message')}</div></form>

<div class="chips"><span class="skyLine"><strong>SkyDive</strong> for the trenches</span>${btn('Research','Research','Explore tokens','')}${btn('compare','compare','Compare tokens','')}${btn('note','note','New note','')}</div></div>
</div>`
sizeWord();wave()
let t=$('.home textarea');t.form.onsubmit=e=>{e.preventDefault();act('submit')};t.oninput=()=>{chatDraft=t.value;t.style.height='auto';t.style.height=t.scrollHeight+'px'}
t.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();act('submit')}}
}
const routes={'#usage':'Usage','#terms':'Terms of Service','#privacy':'Privacy Notice','#help':'Help & Support','#extension':'Extension','#download':'Download'}
function go(v){
if(view==='Usage'&&typeof meterStop==='function')meterStop()
$('.extFilm video')?.release?.()
if(view==='Pilot AI'&&v!=='Pilot AI')leaveConversation()
const hash=Object.keys(routes).find(key=>routes[key]===v)
if(hash&&location.hash!==hash)history.pushState(null,'',hash)
if(!hash&&Object.hasOwn(routes,location.hash))history.replaceState(null,'',location.pathname+location.search)
view=v;filter='';nav();
document.querySelectorAll('.siteFoot a').forEach(a=>{a.target=v==='Pilot AI'?'_blank':'_self';a.rel='noopener noreferrer';if(routes[a.hash]===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});if(mq.matches&&body.classList.contains("open"))sidebar(false)
main.scrollTop=0;document.title='Pilot · '+v
if(v==='New chat')home()
else{main.innerHTML='<div class="page"><h1>'+v+'</h1><div id="content"></div></div>';content()}
main.focus({preventScroll:true})
}

const empty=(k,h,p)=>'<div class="empty">'+icon(k)+'<h3>'+h+'</h3><p>'+p+'</p></div>'
const tile=k=>'<span class="tile">'+icon(k)+'</span>'
const usd=n=>n==null?'—':Number(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumSignificantDigits:6})
const ext=(url,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+t+' ↗</a>'
const dex='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M2 2l11 5h6l11-5-4 8 2 9-5-3 2 10-6-4-3 8-3-8-6 4 2-10-5 3 2-9zm5 7q2 11 9 4 7 7 9-4l-9 4z"/><path fill="var(--side)" d="M7 9l8 4q-6 5-8-4m18 0-8 4q6 5 8-4M14 16l2 5 2-5-2-2z"/></svg>'
const service=(k,h,p,right,detail='')=>`<div class="service"><div class="row"><span class="tile">${k}</span><div class="grow"><h3>${h}</h3><small>${p}</small></div>${right}</div>${detail?'<details><summary>Access details</summary>'+detail+'</details>':''}</div>`
function content(){
if(view==='Usage'){usagePage();return}
if(Object.hasOwn(infoPages,view)){renderInfo(view);return}
if(view==='Pilot AI'){conversationPage();return}
if(view==='Extension'){extensionPage();return}
if(view==='Download'){renderDownload();return}
let el=$('#content');if(!el)return
if(view==='Connections')el.innerHTML=connectionPage()
if(view==='Library'||view==='Activity'){
let lib=view==='Library'
el.innerHTML='<p>'+(lib?'Your watchlist and research notes, saved in this browser.':'The latest 250 workspace events in your time zone.')+'</p><div class="row"><input id="find" type="search" aria-label="Search '+view+'" placeholder="Search '+view.toLowerCase()+'">'+(lib?btn(tab==='Watchlist'?'add':'note','plus',tab==='Watchlist'?'Token':'Note','primary'):btn('clear','trash','Clear','outline'))+'</div><div class="row tabs">'+(lib?['Watchlist','Notes']:['All','Research','Library','Access']).map(x=>btn('tab:'+x,'',x+(lib?'  '+(x==='Notes'?db.notes:db.watch).length:''),tab===x?'active':'')).join('')+'</div><div id="list"></div>'
if(lib&&!cloudSite)el.querySelector('p').insertAdjacentHTML('afterend',btn('account:profile','Connections','Shared library','outline accountLink'));$('#find').value=filter;$('#find').oninput=e=>{filter=e.target.value;list()};list()
}
if(view==='Research'){
el.innerHTML=`<p>Look up Solana pools by symbol or mint. Check the mint before relying on a match.</p>
<form id="lookup"><div class="row tabs">${['Token lookup','Compare'].map(x=>btn('type:'+x,'',x,x===mode?'active':'')).join('')}</div><div class="row queries"><input maxlength="44" aria-label="First token" placeholder="Symbol or mint address" value="${esc(draft)}" id="q">${mode==='Compare'?'<input maxlength="44" aria-label="Second token" placeholder="Second symbol or mint" value="'+esc(second)+'" id="q2">':''}<button class="primary" type="submit">${icon('search')}Search</button></div></form>
<div class="row source">${dex} DEX Screener · ${allowed?'Enabled for this tab':'Asks before connecting'}</div>
<div id="results" aria-live="polite"></div>`
$('#lookup').oninput=()=>{draft=$('#q').value;second=$('#q2')?.value||''}
$('#lookup').onsubmit=e=>{e.preventDefault();lookup()}
showResults()
}
}
function list(){
let act=view==='Activity',notes=tab==='Notes',data=act?db.events:notes?db.notes:db.watch
$('#list').innerHTML=data.map((w,i)=>{
if(act&&tab!=='All'&&tab!==w.type)return ''
if(![w.msg,w.type,w.text,w.name,w.q,w.title].join(' ').toLowerCase().includes(filter.toLowerCase()))return ''
return '<div class="line row">'+(act?tile(w.type==='Access'?'Connections':w.type)+'<div class="grow">'+esc(w.msg)+'<small>'+w.type+' · '+date(w.t)+'</small></div>'+(w.q?btn('repeat:'+i,'search','','icon','Reopen search'):''):notes?tile('note')+'<div class="grow"><h3 class="cut">'+esc(w.text.split('\n')[0])+'</h3><small class="cut">'+esc(w.text.split('\n').slice(1).join(' '))+'</small><small>'+date(w.t)+'</small></div>'+btn('edit:'+i,'new','','icon','Edit note'):coin(w)+'<div class="grow"><h3>'+esc(w.name)+'</h3><small class="cut">'+esc(w.q)+'</small></div>'+btn('watch:'+i,'search','','icon','Research token'))+(!act?btn('remove:'+i,'trash','','icon','Remove'):'')+'</div>'
}).join('')||empty(act?'Activity':notes?'note':'save',filter?'No matches':act?'No events here yet':notes?'Keep a research note':'Your watchlist is empty',filter?'Try a different search.':act?'Lookups, edits and permission changes appear here.':notes?'Save observations, mints and questions for later.':'Add a symbol or public mint to start.')
}
function pool(p,i,j){
let t=p.baseToken,change=p.priceChange?.h24,addr=t.address
return `<article class="card"><div class="row"><h2 class="grow">${esc(t.symbol)} <small>/ ${esc(p.quoteToken.symbol)} · ${esc(p.dexId)}</small></h2>${btn('pin:'+i+','+j,'save','','icon','Save token to watchlist')}</div>
<p>${esc(t.name)}<small>Mint · ${esc(addr)}</small></p>
<div class="metrics">${[['Price',usd(p.priceUsd)],['24h change',change==null?'—':esc(change)+'%'],['Liquidity',usd(p.liquidity?.usd)],['24h volume',usd(p.volume?.h24)]].map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('')}</div>
<div class="row wrap">${ext('https://dexscreener.com/solana/'+p.pairAddress,'Pool')}${ext('https://solscan.io/token/'+addr,'Solscan')}${btn('snapshot:'+i+','+j,'note','Note','outline')}${btn('askpool:'+i+','+j,'chip','Ask Pilot','outline')}</div></article>`
}
function showResults(){
let el=$('#results');if(!el)return
el.innerHTML=status?empty('Research',status,request?'Waiting for public data.':'Check your connection or try another mint.'):results.length?'<small>Fetched '+stamp+' · Up to six pools per token, highest returned liquidity first</small>'+comparison()+'<div class="grid">'+results.map((arr,i)=>'<div><h3 class="cut">'+esc(displayQuery(last[i]))+'</h3>'+ (arr.length?arr.map((p,j)=>pool(p,i,j)).join(''):empty('search','No matching pools','Try the full mint.'))+'</div>').join('')+'</div>':'<section><h3>From your watchlist</h3>'+db.watch.map((w,i)=>btn('watch:'+i,'',coin(w)+esc(w.name)+'<small class="cut">'+esc(w.q)+'</small>','nav')).join('')+btn('add','plus','Add token','outline')+'</section><details><summary>How matching works</summary><p>Only Solana base tokens matching the mint or symbol appear. SOL, JUP and USDC resolve to the starter mints. Other symbols can be duplicated. Data may be delayed or incomplete.</p></details>'
}
const valid=q=>/^(?:[\w.-]{1,16}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(q)
function cancel(){request?.abort();request=null;results=[];status=''}
async function lookup(){
let queries=(mode==='Compare'?[draft,second]:[draft]).map(q=>q.trim().replace(/^\$/,''))
if(!queries.every(valid)){popup('Enter a symbol or public mint','<p>Try SOL, or paste a public Solana token mint. For questions, choose Pilot AI from the composer menu.</p>'+btn('Research','search','Open Research','outline'));return}
queries=queries.map(q=>starters.find(w=>w.name===q.toUpperCase())?.q||q);if(!allowed){permission(queries);return}
cancel();last=queries;let ctrl=request=new AbortController();status='Searching Solana pools…';go('Research')
let timeout=setTimeout(()=>ctrl.abort(),12000)
try{
let rows=await Promise.all(queries.map(async q=>{
let res=await fetch('https://api.dexscreener.com/latest/dex/search?q='+encodeURIComponent(q),{credentials:'omit',signal:ctrl.signal})
if(!res.ok)throw Error()
return ((await res.json()).pairs||[]).filter(p=>p.chainId==='solana'&&valid(p.pairAddress)&&valid(p.baseToken.address)&&(q.length>16?p.baseToken.address===q:p.baseToken.symbol.toLowerCase()===q.toLowerCase())).sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0)).slice(0,6)
}))
if(request!==ctrl)return
results=rows;poolTime=new Date().toISOString();stamp=date(Date.now());status='';log('Research','Searched '+queries.map(displayQuery).join(' and '),queries)
}catch{if(request!==ctrl)return;ctrl.abort();status='Public data unavailable';log('Research','Lookup failed · '+queries.map(displayQuery).join(' and '),queries)}
finally{clearTimeout(timeout);if(request===ctrl){request=null;nav();showResults();if(view==='Activity')list()}}
}

function popup(title,html){
modal.innerHTML='<div class="row"><h2 id="dt" class="grow">'+title+'</h2>'+btn('close','close','','icon','Close')+'</div>'+html
if(!modal.open)modal.showModal()
modal.querySelector('input,textarea')?.focus()
}
function permission(q){
pending=q
popup('Allow public research?', '<p>'+(q?'Send <b style="overflow-wrap:anywhere">'+esc(q.join(' and '))+'</b> to DEX Screener? ':'')+'For this tab, searches send symbols or public mints to api.dexscreener.com. The provider sees your IP address. Notes stay here. Revoke access in Connections.</p><div class="row">'+btn('close','','Cancel','outline')+btn('yes','','Allow for this tab','primary end')+'</div>')
}
function edit(i,text=''){
popup(i==null?'New note':'Edit note','<form id="editor"><textarea required aria-label="Note" maxlength="12000" placeholder="Write a private observation…">'+esc(i==null?text:db.notes[i].text)+'</textarea><small>Stored in this browser in plain text. Never include secrets.</small><p></p><button class="primary">Save note</button></form>')
$('#editor').onsubmit=e=>{e.preventDefault();let v=modal.querySelector('textarea').value.trim();if(!v)return
if(i!=null)db.notes.splice(i,1)
db.notes.unshift({text:v,t:Date.now()});log('Library',i==null?'Saved a note':'Updated a note');modal.close();tab='Notes';go('Library')}
}
function pin(name,q,title=''){
if(db.watch.some(w=>w.q===q)){toast('Already on your watchlist');return}
db.watch.push({name,q,title});log('Library','Added '+name+' to watchlist');nav();content();toast('Added to watchlist')
}
function settings(){
popup('Preferences','<p>'+profileInfo()+' '+(persistent?'Your notes and watchlist stay in this browser.':'Storage unavailable. Changes last for this tab.')+'</p>' +btn('profile','user','Edit profile','nav')+btn('account:profile','Connections',identity?'Pilot account':'Sign in or sign up','nav')+btn('theme',db.light?'moon':'sun','Use '+(db.light?'dark':'light')+' mode','nav')+btn('motion','Activity',reduced.matches?'Reduced motion · System':db.paused?'Resume intro and heading rotation':'Pause intro and heading rotation','nav')+(reduced.matches||db.paused?'':btn('replay','up','Replay Pilot intro','nav'))+btn('export','folder','Export browser data','nav')+btn('erase','trash','Clear browser data','nav bad')+'<p>Alt J · New chat<br>Alt K · Search workspace<br>Esc · Close panel</p><small>Pilot AI requires a configured account. No browser control.</small>')
}
function confirmAction(title,fn){
popup(title,'<p>This action cannot be undone.</p><div class="row">'+btn('close','','Cancel','outline')+'<button id="confirm" class="end outline bad">Confirm</button></div>')
$('#confirm').onclick=()=>{modal.close();fn();nav();content()}
}
function act(action){
let [a,id]=action.split(':'),i=Number(id)
if(recording&&a!=='theme'){discardAudio();syncAssistant();aiStatus('Recording discarded.')}
if(a==='rail'){sidebar(mq.matches?!body.classList.contains('open'):body.classList.contains('closed'));return}
if(a==='close'){modal.close();return}
if(a==='theme'||a==='motion'){
if(a==='theme')db.light=!db.light;else db.paused=!db.paused
if(db.paused)$('.extFilm video')?.pause();save();nav();wave();updateShot();if(modal.open)settings();else $('header button:last-child').focus();return}
if(modal.open)modal.close()
if(mq.matches&&body.classList.contains('open'))sidebar(false)
switch(a){
case 'historyCloud':openHistory();break
case 'assistant':if(chatDraft.trim()){initialQuestion=chatDraft.trim();chatDraft=''}go('Pilot AI');break
case 'updates':openUpdates();break
case 'finder':findWorkspace();break
case 'resume':restoreQuery(db.events[i].q);break
case 'saved':restoreQuery([db.watch[i].q]);break
case 'settings':settings();break
case 'profile':identity?showProfile(true):showProfile();break
case 'editLocal':showProfile();break
case 'account':case 'access':accountAction(id);break
case 'replay':go('New chat');startEntry();break
case 'New chat':chatDraft='';assistantClient?.clear();cancel();mode='Token lookup';draft=second='';go(a);$('.composer textarea').focus();break
case 'Library':case 'Activity':tab=a==='Library'?'Watchlist':'All';go(a);break
case 'Usage':case 'Extension':case 'Download':case 'Connections':case 'Research':go(a);break
case 'allow':permission(null);break
case 'yes':allowed=true;log('Access','Allowed public research for this tab');nav();if(pending)lookup();else content();break
case 'disable':cancel();allowed=false;log('Access','Disconnected DEX Screener');nav();content();break
case 'submit':{
 const input=$('.home textarea')
 if(!input?.value.trim()){input?.focus();break}
 initialQuestion=input.value.trim();chatDraft='';go('Pilot AI');break}
case 'mode':popup('Choose a tool',btn('type:Token lookup','search','Token lookup','nav')+btn('compare','compare','Compare two tokens','nav')+btn('assistant','chip','Pilot chat','nav')+(cloudSite||hosted?'':'<small>Service not connected.</small>'));break
case 'type':case 'compare':cancel();mode=id||'Compare';second='';go('Research');$(draft&&mode==='Compare'?'#q2':'#q').focus();break
case 'plus':popup('Add to workspace',btn('note','note','New note','nav')+btn('add','save','Watch a token','nav'));break
case 'tab':tab=id;content();$('.tabs .active').focus();break
case 'watch':case 'repeat':{
if(a==='watch'&&mode==='Compare'&&view==='Research'){let token=db.watch[i].q;if(!draft)draft=token;else second=token;content();$('#q2').focus();break}let q=a==='watch'?[db.watch[i].q]:db.events[i].q
cancel();draft=q[0];second=q[1]||'';mode=second?'Compare':'Token lookup';go('Research');lookup();break}
case 'askpool':case 'pin':case 'snapshot':{
let [x,y]=id.split(','),p=results[x][y],t=p.baseToken
if(a==='askpool'){poolQuestion=describePool(p,poolTime);go('Pilot AI')}
else if(a==='pin')pin(String(t.symbol).slice(0,16),t.address)
else edit(null,t.symbol+' / '+p.quoteToken.symbol+' · '+stamp+'\nMint '+t.address+'\nPrice '+usd(p.priceUsd)+' · Liquidity '+usd(p.liquidity?.usd)+' · Volume (24h) '+usd(p.volume?.h24)+'\nhttps://dexscreener.com/solana/'+p.pairAddress+'\n\n')
break}
case 'add':popup('Watch a token','<form id="add"><input required maxlength="44" aria-label="Symbol or mint" placeholder="Symbol or public mint"><small>Use a mint to avoid duplicate symbols.</small><p></p><button class="primary">Add to watchlist</button></form>')
$('#add').onsubmit=e=>{e.preventDefault();let inp=$('#add input'),q=inp.value.trim().replace(/^\$/,'')
if(!valid(q)){$('#add small').textContent='Enter one symbol or a valid public mint format.';return}
modal.close();pin(q.length>16?q.slice(0,5)+'…'+q.slice(-4):q.toUpperCase(),q.length>16?q:q.toUpperCase())};break
case 'edit':edit(i);break
case 'note':edit();break
case 'remove':confirmAction(tab==='Notes'?'Delete note?':'Remove watched token?',()=>{(tab==='Notes'?db.notes:db.watch).splice(i,1);log('Library',tab==='Notes'?'Deleted a note':'Removed watched token')});break
case 'clear':confirmAction('Clear all activity?',()=>{db.events=[];save()});break
case 'erase':confirmAction('Clear your guest profile, notes, watchlist and history from this browser?',()=>{cancel();allowed=false;try{localStorage.removeItem(profileKey)}catch{toast('Could not remove the stored profile')}localProfile=readLocalProfile();db.notes=[];db.events=[];db.watch=[];chatDraft=draft=second='';save();go('New chat')});break
case 'export':{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...db,localProfile},null,2)],{type:'application/json'}));a.download='Pilot-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);break}
}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(b){e.preventDefault();act(b.dataset.a)}})
document.addEventListener('keydown',e=>{
if(modal.open||document.querySelector('dialog[open]'))return
if(e.key==='Escape'&&body.classList.contains('open'))sidebar(false)
if(e.altKey&&!e.ctrlKey&&!e.metaKey){
if(e.key.toLowerCase()==='j'){e.preventDefault();act('New chat')}
if(e.key.toLowerCase()==='k'){e.preventDefault();act('finder')}
}})
go(routes[location.hash]||view);sidebar(!mq.matches)
window.addEventListener('hashchange',()=>{if(routes[location.hash]||Object.values(routes).includes(view))go(routes[location.hash]||'New chat')})


function comparison(){
if(results.length!==2||results.some(a=>!a.length))return ''
const best=results.map(arr=>arr[0])
return '<div class="comparison"><h3>Most liquid matches</h3><table><thead><tr><th>Pool</th>'+best.map(p=>'<th>'+esc(p.baseToken.symbol)+'<small>'+esc(p.dexId)+'</small></th>').join('')+'</tr></thead><tbody>'+
[['Price',p=>usd(p.priceUsd)],['24h change',p=>p.priceChange?.h24==null?'—':p.priceChange.h24+'%'],['Liquidity',p=>usd(p.liquidity?.usd)],['24h volume',p=>usd(p.volume?.h24)],['24h buys',p=>p.txns?.h24?.buys??'—'],['24h sells',p=>p.txns?.h24?.sells??'—']].map(([label,value])=>'<tr><th>'+label+'</th>'+best.map(p=>'<td>'+esc(value(p))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function displayQuery(q){return starters.find(w=>w.q===q)?.name||q}




