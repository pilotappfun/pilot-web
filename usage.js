'use strict'
let meterStop=()=>{}
function usagePage(){
 meterStop()
 const root=$('#content'),owner=userID,signed=!!sessionKey
 root.parentElement.classList.add('usagePage')
 let live=true,busy=false,refreshing=false,clock,linked=false
 const valid=()=>live&&root.isConnected&&owner===userID&&view==='Usage'
 meterStop=()=>{live=false;clearInterval(clock);document.removeEventListener('visibilitychange',wake)}
 const pick=s=>root.querySelector(s)
 const days=Array.from({length:7},(_,i)=>{
   const d=new Date();d.setDate(d.getDate()+i-6)
   return {name:d.toLocaleDateString(undefined,{weekday:'short'}),count:db.events.filter(e=>new Date(e.t).toDateString()===d.toDateString()).length}
 })
 const max=Math.max(...days.map(d=>d.count),1)
 root.innerHTML=`<div class="meterIntro"><span>${signed?'GitHub · '+esc(identity?.login?'@'+identity.login:'Signed in'):cloudSite?'Guest · Shared allowance':'Browser workspace'}</span>
 <button id="uRefresh" class="outline" ${cloudSite?'':'hidden'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-15-3m-1 5a8 8 0 0 0 15 3"/></svg>Refresh</button></div>
 <section class="uMeter" aria-label="AI usage today"><div id="uRead" role="status">${cloudSite?'Checking today’s allowance…':'AI usage is available on pilotapp.fun.'}</div></section>
 <section class="uBenefit"><div class="uTop"><h2>${logo} $PILOT holder access</h2><span id="uStatus">Coming soon</span></div>
 <p>Hold <strong>3,000,000 or more $PILOT</strong> in one Solana wallet to unlock unlimited personal usage after launch. Pilot’s shared beta budget and provider limits still apply.</p>
 <div id="uWallet"></div>
 <div id="uTools"></div><div id="uHint" role="status"></div>
 <details><summary>How verification works</summary><p>Sign in with GitHub and choose a supported Solana wallet. Only approve the plain-text message from pilotapp.fun. It expires in three minutes and works once. There’s no transaction, network fee or permission to move funds.</p>
 <p>Pilot checks finalized holdings before each request. If your balance falls below the threshold or Solana can’t be reached, the standard allowance applies. Verification lasts for this sign-in session. You can unlink at any time.</p></details></section>
 <section class="uLocal"><div class="uTop"><h2>This browser</h2><span>Last 7 days</span></div>
 <div class="uGrid"><div><strong>${days.reduce((s,d)=>s+d.count,0)}</strong> recorded events<p>From your last 250 activity entries. These are separate from AI requests.</p></div>
 <div class="uBars">${days.map(d=>'<div><small>'+d.count+'</small><i style="height:'+Math.max(2,Math.round(56*d.count/max))+'px"></i><span>'+esc(d.name)+'</span></div>').join('')}</div></div>
 <div class="uCounts"><span>Notes <b>${db.notes.length}</b></span><span>Watchlist <b>${db.watch.length}</b></span>${btn('Activity','Activity','Activity','outline')}</div></section>
 <details class="uLimits"><summary>What counts as a request?</summary><p>One request is counted when Pilot admits a chat message for processing. Stopping it or a provider error can still use that request. Looking up a token, reading a chat and checking Usage don’t count.</p><p>Guests share 10 requests per UTC day. Signed-in accounts get 10 each. All plans share a service limit of 30 requests per UTC day and 100 for the beta. The beta total doesn’t reset daily.</p></details>`
 function label(v){pick('#uHint').textContent=v}
 function wake(){if(!document.hidden&&!busy)refresh()}
 function walletUI(r){
  linked=!!r.wallet
  const state=r.state
  pick('#uStatus').textContent=({holder:'Unlimited',below:'Below threshold',offline:'Check unavailable',pending:'Awaiting launch',unlinked:'Not verified'})[state]||'Unverified'
  pick('#uWallet').textContent=linked?r.wallet.slice(0,5)+'…'+r.wallet.slice(-5)+' · '+(state==='pending'?'Ownership verified. Balance checks start automatically when the mint is active.':state==='offline'?'Couldn’t check the balance. Standard limits apply.':Number(r.whole).toLocaleString()+' whole $PILOT'):''
  const tools=pick('#uTools')
  if(tools.dataset.mode===String(linked))return
  tools.dataset.mode=String(linked)
  if(!signed){
   tools.innerHTML='<button class="outline">Sign in to verify</button>'
   tools.firstChild.onclick=accountSheet
  }else if(linked){
   tools.innerHTML='<button class="outline">Unlink wallet</button>'
   tools.firstChild.onclick=async()=>{if(busy)return;busy=true;try{await cloud('unlink');if(valid())label('Wallet unlinked for this session.')}catch{if(valid())label('Couldn’t confirm removal. Refresh to check.')}finally{busy=false;if(valid())refresh()}}
  }else{
   tools.innerHTML='<button class="outline">Verify wallet</button>'
   tools.firstChild.onclick=()=>{if(busy)return
    const wallets=[['Phantom',window.phantom?.solana],['Solflare',window.solflare],['Backpack',window.backpack?.solana||window.backpack],['Solana wallet',window.solana]].filter(([,p],i,a)=>p?.signMessage&&p?.connect&&a.findIndex(x=>x[1]===p)===i)
    if(!wallets.length){label('No supported wallet found. Open Pilot in a browser with Phantom, Solflare or Backpack enabled.');return}
    popup('Verify wallet','<p>Choose a wallet to connect, then sign a one-time message for your GitHub account. Pilot keeps your public address with this session and sends it to a Solana RPC service to check your balance. No transactions or token approvals.</p><div id="uProviders"></div>')
    for(const [name,wallet] of wallets){const b=document.createElement('button');b.className='outline';b.textContent=name;$('#uProviders').append(b);b.onclick=()=>{modal.close();verify(wallet)}}
   }
  }
 }
 async function verify(w){
  if(!valid()||busy)return
  busy=true
  try{
   label('Waiting for wallet connection…')
   const response=await w.connect()
   if(!valid())return
   const wallet=(response?.publicKey||w.publicKey).toString()
   const {message}=await cloud('challenge',{wallet})
   if(!valid())return
   if(!message.startsWith('pilotapp.fun requests proof of your Solana wallet for Pilot usage.\nAccount: GitHub '+owner+'\nWallet: '+wallet+'\n')||message.length>600)throw Error('invalid')
   label('Review the one-time message in your wallet.')
   const proof=await w.signMessage(new TextEncoder().encode(message),'utf8')
   if(!valid())return
   const raw=proof.signature||proof
   if(raw.length!==64)throw Error('signature')
   const signature=Array.from(raw,x=>x.toString(16).padStart(2,'0')).join('')
   await cloud('verify',{wallet,signature})
   if(valid())label('Wallet ownership verified.')
  }catch(e){if(valid())label(({slow:'Wait a few seconds before trying again.',expired:'Message expired. Please start again.',signature:'The signature didn’t match. Check the selected wallet.'})[e.message]||'Verification didn’t finish. You can try again.')}
  finally{busy=false;if(valid())refresh()}
 }
 async function refresh(){
  if(!valid()||!cloudSite||refreshing||busy)return
  refreshing=true;pick('#uRefresh').disabled=true
  try{
   const r=await cloud('usage')
   if(!valid()||busy||r.github!==signed)return
   const full=r.betaFull?'Beta budget reached':r.dailyFull?'Service daily limit reached':''
   const holder=r.state==='holder',left=Math.max(0,r.cap-r.used)
   const reset=new Date(r.reset).toLocaleTimeString([],{hour:'numeric',minute:'2-digit',timeZoneName:'short'})
   pick('#uRead').innerHTML=`<div class="uTop"><h2>AI requests today</h2><span>${esc(full||(holder?'Unlimited':left+' remaining'))}</span></div>
   <div class="uNumber">${r.used}<span>${holder?' / ∞':' / '+r.cap}</span></div>
   ${holder?'':'<div class="uTrack" aria-hidden="true">'+Array.from({length:r.cap},(_,i)=>'<i class="'+(i<r.used?'taken':'')+'"></i>').join('')+'</div>'}
   <div class="uReset"><span>${signed?'Your account':'Shared by all guests'}</span><span>Daily reset · ${esc(reset)}</span></div>`
   walletUI(r)
  }catch{if(valid()){pick('#uRead').textContent='Usage unavailable. Refresh to try again.';pick('#uStatus').textContent='Not checked';pick('#uWallet').textContent=''}}
  finally{refreshing=false;if(valid())pick('#uRefresh').disabled=false}
 }
 pick('#uRefresh').onclick=refresh
 if(cloudSite){refresh();clock=setInterval(wake,60000);document.addEventListener('visibilitychange',wake)}
}

