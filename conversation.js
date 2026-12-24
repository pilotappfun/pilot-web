'use strict'
// All private state is scoped to this tab and discarded on exit.
let assistantClient=null,assistantModule=null,assistantEpoch=0,recording=null,reviewClip=null
let poolQuestion='',initialQuestion='',pendingBubble=null
function describePool(p,time){
 const num=v=>['number','string'].includes(typeof v)&&String(v).trim()&&Number.isFinite(Number(v))?Number(v):'unknown'
 const symbol=v=>String(v??'').replace(/[^a-zA-Z0-9.$_-]/g,'').slice(0,18)||'?'
 const data={
  pair:symbol(p.baseToken.symbol)+'/'+symbol(p.quoteToken.symbol),mint:p.baseToken.address,
  pool:'https://dexscreener.com/solana/'+p.pairAddress,
  priceUSD:num(p.priceUsd),liquidityUSD:num(p.liquidity?.usd),volume24hUSD:num(p.volume?.h24),
  change24hPercent:num(p.priceChange?.h24),buys24h:num(p.txns?.h24?.buys),sells24h:num(p.txns?.h24?.sells)
 }
 return 'What stands out in this pool? Check turnover against liquidity, flag risks and tell me what to verify next.\nDEX Screener · Solana · '+time+'\n'+JSON.stringify(data,null,2)
}
function discardAudio(){
 const r=recording
 recording=null
 if(r){
  clearInterval(r.tick);clearTimeout(r.cutoff);clearTimeout(r.failSafe)
  r.stream?.getTracks().forEach(t=>t.stop())
  r.node?.port.close()
  if(r.context&&r.context.state!=='closed')r.context.close().catch(()=>{})
 }
 if(reviewClip)URL.revokeObjectURL(reviewClip.url)
 reviewClip=null
 const player=$('#aiPlayer')
 if(player){player.pause();player.removeAttribute('src');player.load()}
 $('#voiceReview')?.replaceChildren()
}
function resetAssistant(){
 initialQuestion='';pendingBubble=null
 poolQuestion=''
 assistantEpoch++
 assistantClient?.disconnect()
 assistantClient=null
 discardAudio()
 const input=$('#aiDraft')
 if(input)input.value=''
 $('#aiRoom')?.replaceChildren()
}
function leaveConversation(){discardThread();resetAssistant()}
window.addEventListener('pagehide',()=>{if(view==='Pilot AI')resetAssistant()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&(recording||reviewClip)){
  discardAudio();aiStatus('Recording discarded when the tab was hidden.');syncAssistant()
 }
})
function aiStatus(text){
 const status=$('#aiStatus')
 if(status)status.textContent=text
}
function conversationPage(){
 if(cloudSite)return drawCloud()
 const el=$('#content')
 if(!el)return
 if($('#aiRoom')&&(assistantClient?.enabled||assistantClient?.pending))return
 el.innerHTML='<section id="aiRoom"><div class="aiIntro">'+logo+'<h2>Ask Pilot</h2><p>Bring a Solana pool from Research or ask about a memecoin launch. I can break down liquidity, volume and what to check next. I can also help with other questions.</p></div><div id="aiActions" class="row wrap"></div><p role="status" id="aiStatus"></p></section>'
 if(initialQuestion){
  const intro=$('.aiIntro')
  intro.innerHTML='<div id="aiLog" role="log" aria-label="Conversation"></div>'
  addTurn('You',initialQuestion)
 }
 if(poolQuestion){
  const preview=document.createElement('details'),label=document.createElement('summary'),copy=document.createElement('pre')
  label.textContent='Review draft before sending'
  copy.textContent=poolQuestion;copy.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:inherit'
  preview.append(label,copy);$('.aiIntro').append(preview)
 }
 if(!hosted){aiStatus('Chat is offline. Nothing was sent. You can still explore Solana pools in Research.');return}
 if(!identity||identity.consentRequired){
  aiStatus(identity?'Review account privacy before enabling AI.':'Sign in to send your message. Nothing has been shared.')
  $('#aiActions').innerHTML=btn('account:profile','user',identity?'Review privacy':'Sign in or sign up','outline')
  return
 }
 const epoch=++assistantEpoch
 aiStatus('Loading sharing options…')
 import('./pilot-ai.mjs').then(mod=>{
  if(epoch!==assistantEpoch||view!=='Pilot AI')return
  assistantModule=mod
  assistantClient=mod.pilotAI({origin:deploymentOrigin,activeId:()=>identity?.consentRequired?null:identity?.id})
  const notice=document.createElement('p')
  notice.textContent=mod.aiNotice+' Leaving this page clears this conversation. Provider requests can incur charges, even if stopped. Account deletion cannot recall content already sent to OpenAI.'
  $('.aiIntro').append(notice)
  $('#aiActions').innerHTML='<button class="primary" id="enableAI">'+(initialQuestion?'Allow and send':'Enable chat')+'</button>'+btn('New chat','','Cancel','outline')
  $('#enableAI').onclick=()=>requestAssistant('enable')
  aiStatus('Sharing off. No message or recording has been sent.')
 }).catch(()=>{if(epoch===assistantEpoch)aiStatus('Unable to load Pilot AI. Check this website build.')})
}
function openConversation(){
 if(!assistantClient?.enabled)return
 $('#aiRoom').innerHTML=`<div class="row wrap aiTop"><strong>Pilot</strong><button id="aiClear" class="outline">Clear chat</button><button id="aiOff" class="outline">Disconnect</button></div>
 <small>Last five exchanges included · Leaving clears this chat</small>
 <div role="log" aria-label="Conversation" id="aiLog"></div>
 <div class="composer"><textarea id="aiDraft" aria-label="Message Pilot" placeholder="Message Pilot…" maxlength="24000" rows="3" autocomplete="off" spellcheck="false"></textarea>
 <div id="voiceReview"></div>
 <div class="tools wrap"><button id="aiRecord">${icon('mic')} Record</button>
 <button class="outline end" id="aiStop" hidden>Stop</button>
 <button class="primary end" id="aiSend">Send ${icon('up')}</button></div></div>
 <p id="aiStatus" role="status"></p>`
 $('#aiOff').onclick=()=>{resetAssistant();conversationPage()}
 $('#aiClear').onclick=()=>{
  assistantEpoch++;assistantClient.clear();discardAudio()
  pendingBubble=null;$('#aiLog').replaceChildren();$('#aiDraft').value='';syncAssistant();aiStatus('Conversation cleared.')
 }
 $('#aiStop').onclick=()=>{
  assistantEpoch++;assistantClient.stop();discardAudio();pendingBubble?.remove();pendingBubble=null;syncAssistant()
  aiStatus(assistantModule.messages.cancelled)
 }
 $('#aiRecord').onclick=()=>recording?finishRecording():startRecording()
 $('#aiSend').onclick=()=>requestAssistant('send')
 $('#aiDraft').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#aiSend').click()}
 }
 if(poolQuestion){$('#aiDraft').value=poolQuestion;poolQuestion=''}
 $('#aiDraft').focus()
 syncAssistant()
}
function syncAssistant(){
 if(!$('#aiSend'))return
 const busy=!!assistantClient?.pending
 $('#aiSend').hidden=busy
 $('#aiSend').disabled=busy||!!recording||!!reviewClip
 $('#aiStop').hidden=!busy
 $('#aiDraft').readOnly=busy
 $('#aiRecord').disabled=busy||!!reviewClip
 $('#aiRecord').textContent=recording?(recording.node?'Stop recording':'Cancel microphone'):'Record voice'
 for(const b of document.querySelectorAll('#voiceReview button'))b.disabled=busy
}
function addTurn(who,text){
 const row=document.createElement('div'),name=document.createElement('strong'),copy=document.createElement('p')
 name.textContent=who;copy.textContent=text;row.append(name,copy)
 const log=$('#aiLog')
 row.className=who==='You'?'fromUser':'fromPilot';log.append(row)
 while(log.childElementCount>100)log.firstElementChild.remove()
 log.scrollTop=log.scrollHeight
 if($('#aiDraft'))requestAnimationFrame(()=>{if(row.isConnected)$('#aiDraft')?.scrollIntoView({block:'nearest'})})
 return row
}
async function requestAssistant(kind){
 const client=assistantClient,epoch=assistantEpoch
 if(!client||client.pending||recording)return
 const input=$('#aiDraft'),text=input?.value.trim()
 if(kind==='send'&&(!text||reviewClip)){aiStatus('Write a message first.');return}
 if(kind==='transcribe'&&!reviewClip)return
 try{
  if(kind==='enable')$('#enableAI').disabled=true
  aiStatus(kind==='enable'?'Checking configuration…':kind==='send'?'Waiting for Pilot…':'Transcribing the reviewed clip…')
  const task=kind==='enable'?client.enable(true):kind==='send'?client.send(text,true):client.transcribe(reviewClip.blob,true)
  if(kind==='send')pendingBubble=addTurn('You',text)
  syncAssistant()
  const result=await task
  if(epoch!==assistantEpoch||client!==assistantClient)return
  if(kind==='enable'){
   openConversation()
   if(initialQuestion){
    $('#aiDraft').value=initialQuestion;initialQuestion=''
    return requestAssistant('send')
   }
   aiStatus('')
  }else if(kind==='send'){
   pendingBubble=null;addTurn('Pilot',result)
   input.value='';aiStatus('');input.focus()
  }else{
   discardAudio()
   input.value=[input.value,result].filter(Boolean).join('\n')
   aiStatus('Transcript added to your draft. Review it before sending.');input.focus()
  }
 }catch(e){
  if(epoch!==assistantEpoch||client!==assistantClient)return
  pendingBubble?.remove();pendingBubble=null
  const message=Object.hasOwn(assistantModule.messages,e.message)?assistantModule.messages[e.message]:'Pilot AI is unavailable. No automatic retry.'
  if(['session_required','account_changed','account_consent_required','signed_out'].includes(e.message)){
   setAccount(null);toast(message)
   if(!$('#accountPanel'))openAccount()
   return
  }
  if(!client.enabled){
   const unsent=initialQuestion,review=kind==='send'?text:poolQuestion
   resetAssistant();initialQuestion=unsent;poolQuestion=review||''
   $('#aiRoom').innerHTML='<p role="alert" id="aiError"></p><button class="outline" id="aiReview">Review sharing</button>'
   $('#aiError').textContent=message
   $('#aiReview').onclick=conversationPage
  }else aiStatus(message)
 }finally{if(epoch===assistantEpoch)syncAssistant()}
}
function pcmWav(samples){
 if(!(samples instanceof Int16Array)||samples.length<3200||samples.length>320000)throw Error('duration')
 const data=new DataView(new ArrayBuffer(44+samples.byteLength))
 const tag=(at,text)=>{for(let i=0;i<text.length;i++)data.setUint8(at+i,text.charCodeAt(i))}
 tag(0,'RIFF');tag(8,'WAVE');tag(12,'fmt ');tag(36,'data')
 for(const [at,n] of [[4,36+samples.byteLength],[16,16],[24,16000],[28,32000],[40,samples.byteLength]])data.setUint32(at,n,true)
 for(const [at,n] of [[20,1],[22,1],[32,2],[34,16]])data.setUint16(at,n,true)
 samples.forEach((n,i)=>data.setInt16(44+2*i,n,true))
 return new Blob([data.buffer],{type:'audio/wav'})
}
function finishRecording(){
 const r=recording
 if(!r)return
 if(!r.node){discardAudio();syncAssistant();aiStatus('Recording cancelled.');return}
 if(r.failSafe)return
 r.node.port.postMessage('stop')
 r.stream.getTracks().forEach(t=>t.stop())
 r.failSafe=setTimeout(()=>{if(recording===r){discardAudio();syncAssistant();aiStatus('Recording unavailable.')}},900)
}
async function startRecording(){
 if(!assistantClient?.enabled||assistantClient.pending||recording||reviewClip||document.hidden)return
 if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode||!window.AudioContext){aiStatus('Recording unavailable in this browser.');return}
 const r=recording={}
 syncAssistant();aiStatus('Waiting for microphone permission. No upload until you approve the clip.')
 try{
  r.context=new AudioContext({sampleRate:16000})
  if(r.context.sampleRate!==16000)throw Error()
  await r.context.resume()
  if(recording!==r)return
  await r.context.audioWorklet.addModule('./voice-capture.js')
  if(recording!==r)return
  const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}})
  if(recording!==r||document.hidden){stream.getTracks().forEach(t=>t.stop());if(recording===r){discardAudio();syncAssistant()}return}
  r.stream=stream
  r.node=new AudioWorkletNode(r.context,'pilot-capture',{channelCount:1,channelCountMode:'explicit',numberOfOutputs:0})
  r.node.port.onmessage=event=>{
   if(recording!==r)return
   discardAudio()
   try{
    const blob=pcmWav(event.data)
    reviewClip={blob,url:URL.createObjectURL(blob)}
    $('#voiceReview').innerHTML='<audio controls id="aiPlayer" aria-label="Play recording"></audio><p></p><div class="row wrap"><button class="outline" id="aiDiscard">Discard</button><button class="primary" id="aiTranscribe">Share &amp; transcribe</button></div>'
    $('#aiPlayer').src=reviewClip.url
    $('#voiceReview p').textContent=assistantModule.clipNotice
    $('#aiDiscard').onclick=()=>{discardAudio();syncAssistant();aiStatus('Recording discarded.')}
    $('#aiTranscribe').onclick=()=>requestAssistant('transcribe')
    aiStatus('Microphone off. Review the clip before sharing.')
   }catch{discardAudio();aiStatus('Record at least 0.2 seconds.')}
   syncAssistant()
  }
  r.context.createMediaStreamSource(stream).connect(r.node)
  r.cutoff=setTimeout(finishRecording,20000)
  let remaining=20
  aiStatus('Recording on this device · 20 seconds left')
  r.tick=setInterval(()=>aiStatus('Recording on this device · '+Math.max(0,--remaining)+' seconds left'),1000)
  syncAssistant()
 }catch{
  if(recording===r){discardAudio();syncAssistant();aiStatus('Recording unavailable. Check microphone permission and browser support.')}
 }
}



