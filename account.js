'use strict'
let identity=null
function accountName(){return identity?(activeProfile().displayName||'@'+identity.login):'Sign in or sign up'}
const github='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .8A11.5 11.5 0 0 0 8.4 23.2c.6.1.8-.2.8-.6v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.6-1.3-1.6-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.2.7-1.5-2.5-.3-5.2-1.3-5.2-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.5.4.8 1.1.8 2.2v3c0 .4.2.7.8.6A11.5 11.5 0 0 0 12 .8"/></svg>'
const axiom='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1 20 12 2l11 18h-5l-6-10-6 10zm7 0 4-7 4 7z"/></svg>'
const profileInfo=()=>identity?(identity.consentRequired?'GitHub verified · Enrollment pending for @':'Shared account · @')+esc(identity.login):cloudSite?'Sign in with GitHub for chats and memory.':hosted?'Check your Pilot session or sign in.':'Sign-in is unavailable until the service is connected.'
function connectionPage(){
 const link=(a,t)=>btn('access:'+a,'',t,'outline')
 return `<p>Choose what Pilot can use and review what leaves this device.</p>
 <div class="groupTitle">Account and AI</div><div class="group">
 ${service(github,'GitHub',profileInfo(),link('profile','Account'))}
 ${service(icon('chip'),'Pilot AI',cloudSite?'Text chat requires sign-in. Voice is unavailable.':hosted?'Chat and transcription require separate sharing approval.':'Chat and transcription unavailable until the service is connected.',link('model',hosted?'Review':'Details'))}</div>
 <div class="groupTitle">Research</div><div class="group">
 ${service(dex,'DEX Screener',allowed?'Read-only · Enabled for this tab':'Solana pools · Asks before connecting',btn(allowed?'disable':'allow','',allowed?'Disconnect':'Enable','outline'),'<p>Only requested token symbols or public mints go to api.dexscreener.com. The provider sees your IP address. No background polling, wallet access, signing or trading.</p>')}
 ${service(axiom,'Axiom','Opens axiom.trade after review. No account access.',link('axiom','Review'))}
 ${service(coin(starters[0]),'Solscan','Explore public addresses in a separate tab.',link('solscan','Review'))}</div>
 <div class="groupTitle">Device and privacy</div><div class="group">
 ${service(icon('mic'),'Microphone','Off · Test input levels on this device for up to 10 seconds.',link('mic','Check'))}
 ${service(windowsLogo,'Window access','Computer control is unavailable on the web. Review desktop permissions in the Windows app.',btn('Download','','Get app','outline'))}
 ${service(icon('folder'),'Browser storage',persistent?'This profile · '+db.notes.length+' notes, '+db.watch.length+' watched tokens':'Session only',btn('settings','','Manage','outline'),'<p>Notes, watched tokens, preferences and the latest 250 activities stay in this browser. They are stored as plain text.</p>')}</div>`
}
function accountAction(action){
 switch(action){
 case 'profile':openAccount();break
 case 'model':go('Pilot AI');break
 case 'mic':checkInput();break
 case 'axiom':reviewLink('https://axiom.trade/');break
 case 'solscan':reviewLink('https://solscan.io/');break
 }
}
function reviewLink(url){
 const u=new URL(url)
 if(u.protocol!=='https:'||!['axiom.trade','solscan.io','dexscreener.com'].includes(u.hostname))return
 popup('Open '+esc(u.hostname)+'?','<p class="wrapURL">'+esc(u.href)+'</p><p>This opens an external tab. Pilot gets no access to your account or the page.</p><div class="row">'+btn('close','','Cancel','outline')+'<a class="primary end" href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">Open site ↗</a></div>')
 modal.querySelector('a').onclick=()=>modal.close()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('main a[target="_blank"]')
 if(a){e.preventDefault();reviewLink(a.href)}
})
function checkInput(){
 if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext){popup('Microphone unavailable','<p>This browser does not provide audio input here. Check site permissions and secure context support.</p>');return}
 popup('Check microphone','<p>Allow microphone input for up to 10 seconds. Pilot measures volume in this tab without recording or sending audio. Closing this dialog or leaving the tab stops the test.</p><div id="micStatus" role="status"></div><div class="row">'+btn('close','','Cancel','outline')+'<button class="primary end" id="testInput">Start check</button></div>')
 const start=$('#testInput'),out=$('#micStatus')
 let closed=false,stream,ctx,frame,stopTimer
 function stop(message){
  closed=true;cancelAnimationFrame(frame);clearTimeout(stopTimer)
  stream?.getTracks().forEach(t=>t.stop())
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
  if(message)out.textContent=message
  window.removeEventListener('blur',blur)
  window.removeEventListener('pagehide',blur)
  document.removeEventListener('visibilitychange',hidden)
 }
 function hidden(){if(document.hidden)blur()}
 function blur(){stop('Check stopped. Microphone off.')}
 modal.addEventListener('close',()=>stop(),{once:true})
 start.onclick=async()=>{
  start.remove()
  out.textContent='Waiting for browser permission…'
  document.addEventListener('visibilitychange',hidden)
  window.addEventListener('pagehide',blur)
  try{
   ctx=new AudioContext()
   stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(closed||!modal.open||document.hidden||!document.hasFocus()){stop('Check stopped. Microphone off.');return}
   window.addEventListener('blur',blur)
   stopTimer=setTimeout(()=>stop('Check complete. Microphone off.'),10000)
   const meter=ctx.createAnalyser()
   ctx.createMediaStreamSource(stream).connect(meter)
   if(ctx.state==='suspended')await ctx.resume()
   if(closed)return
   const samples=new Uint8Array(meter.fftSize)
   out.innerHTML='Microphone on · Input level<meter min="0" max="1" aria-label="Microphone level"></meter>'
   modal.querySelector('.row:last-child button').textContent='Stop check'
   const meterEl=out.querySelector('meter')
   function measure(){
    meter.getByteTimeDomainData(samples)
    meterEl.value=Math.min(1,Math.max(...samples.map(x=>Math.abs(x-128)))/128)
    frame=requestAnimationFrame(measure)
   }
   measure()
  }catch{stop('Input unavailable or permission declined. Microphone off.')}
 }
}


