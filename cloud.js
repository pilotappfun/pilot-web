'use strict'
const cloudSite=location.origin==='https://pilotapp.fun'&&window.self===window.top
const serviceURL='https://bilqiioybtppukkwspev.supabase.co/functions/v1/pilot'
window.addEventListener('pagehide',()=>{if(sessionKey)endSession()})
let sessionKey='',userID=0,thread=null,streaming=null,chatSequence=0,saveChat=false,remember=false,share=false,loginFlow=null
const problems={limit:'The beta message limit was reached. Open Usage to check your allowance.',credits:'OpenAI is at its usage limit. Please try later.',invalid:'Check your message length and remove any secrets.',session_required:'Please sign in again.',gone:'This chat has been deleted.',conflict:'This chat changed or reached 40 replies. Reopen it or start a new chat.',memory_conflict:'Your memory changed. Reopen Memory to review it.',profile_conflict:'Your profile changed on another device.',capacity:'The beta is full.',auth_failed:'GitHub could not complete sign-in. Check the callback and app settings.',auth_setup:'GitHub sign-in is awaiting configuration.',ai_setup:'OpenAI is not connected yet.',provider:'OpenAI could not complete this request.',interrupted:'The response stopped early.',full:'Your 30 saved chats are full. Delete one or switch to temporary chat.',unsaved:'The reply was received but could not be saved. Reopen the chat before sending again.'}
function explain(e){return problems[e.message]||'Pilot couldn’t connect. Check your connection and try again.'}
async function cloud(op,data={},signal){
 const sk=sessionKey
 const r=await fetch(serviceURL,{method:'POST',headers:{'Content-Type':'application/json',...(sk?{'X-Pilot-Session':sk}:{})},body:JSON.stringify({...data,op,owner:userID}),credentials:'omit',cache:'no-store',redirect:'error',signal:signal||AbortSignal.timeout(17000)})
 if(sk!==sessionKey)throw Error('session_required')
 if(r.ok&&op==='chat')return r
 const result=await r.json()
 if(!r.ok){
  if(result.error==='session_required'&&sk)endSession()
  throw Error(result.error||'unavailable')
 }
 return result
}
function discardThread(){
 chatSequence++;streaming?.abort();streaming=null;thread=null
}
function endSession(){
 discardThread();sessionKey='';userID=0;saveChat=remember=share=false;chatDraft=''
 modal.close();$('#liveThread')?.remove();setAccount(null);nav();if(view==='Usage')usagePage()
}
function cloudError(e){toast(explain(e))}
function accountSheet(){
 if(identity){
  popup('Pilot account','<div class="row accountHeader">'+profileBadge()+'</div><p>Signed in for this tab · GitHub ID '+identity.id+'</p><div id="acctButtons"></div><small>Closing or refreshing the tab signs you out. Saved chats stay in your account. Your browser library stays separate.</small>')
  for(const [label,fn] of [['Edit profile',()=>showProfile(true)],['Saved chats',openHistory],['Memory',memorySheet],['Export my data',downloadAccount],['Sign out',async()=>{try{await cloud('logout')}finally{endSession()}}],['Delete account',eraseAccount]]){
   const b=document.createElement('button');b.className='nav';b.textContent=label;b.onclick=()=>{modal.close();Promise.resolve(fn()).catch(cloudError)};$('#acctButtons').append(b)
  }
  return
 }
 popup('Sign in to Pilot','<p>Continue with GitHub to open your private workspace. Pilot stores your GitHub ID, consent and profile. Chats are temporary unless you choose to save them. Memory is optional.</p><p>No wallet connection, trading or automatic sharing of notes.</p><button id="githubStart" disabled class="primary">'+github+' Continue with GitHub</button><p id="loginInfo" role="status">Checking sign-in…</p>')
 const b=$('#githubStart'),info=$('#loginInfo')
 cloud('status').then(status=>{
  if(!status.github){info.textContent=problems.auth_setup;return}
  info.textContent='Continuing creates your account if needed. Signing in does not send messages to OpenAI.'
  b.disabled=false
  b.onclick=()=>startLogin(b,info)
 }).catch(e=>info.textContent=explain(e))
}
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
function finishLoginFlow(){if(loginFlow){clearTimeout(loginFlow.timer);loginFlow.channel.close();loginFlow=null}}
async function startLogin(button,info){
 finishLoginFlow()
 const state=crypto.randomUUID(),verifier=base64url(crypto.getRandomValues(new Uint8Array(32)))
 const w=window.open('about:blank','_blank','popup,width=610,height=740')
 if(!w){info.textContent='Allow pop-ups for Pilot and try again.';return}
 w.opener=null;button.disabled=true
 const channel=new BroadcastChannel('pilot-'+state)
 const stop=()=>{if(loginFlow?.channel===channel){finishLoginFlow();button.disabled=false}}
 loginFlow={channel,timer:setTimeout(()=>{stop();info.textContent='Sign-in expired. Try again.'},300000)}
 modal.addEventListener('close',stop,{once:true})
 channel.onmessage=async({data})=>{
  if(loginFlow?.channel!==channel||!button.isConnected||!modal.open)return
  channel.close();clearTimeout(loginFlow.timer)
  try{
   if(!data.code)throw Error('auth_failed')
   info.textContent='Opening your account…'
   const a=await cloud('login',{code:data.code,verifier,agree:'pilot-chat-v1'})
   if(loginFlow?.channel!==channel||!modal.open||!button.isConnected)return
   sessionKey=a.token;userID=a.id
   const account=await cloud('account')
   if(loginFlow?.channel!==channel||!modal.open||!button.isConnected){endSession();return}
   stop();modal.close();const unsent=$('#aiDraft')?.value||'';discardThread();saveChat=remember=share=false;initialQuestion=unsent;$('#liveThread')?.remove();setAccount(account);if(view==='Usage')usagePage();toast('Signed in as @'+a.login)
  }catch(e){sessionKey='';userID=0;info.textContent=explain(e);stop()}
 }
 const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
 const args=new URLSearchParams({client_id:'Iv23liVuV5a5W4C3pGSB',redirect_uri:location.origin+'/',state,code_challenge:challenge,code_challenge_method:'S256'})
 info.textContent='Complete sign-in in the GitHub window.'
 w.location.href='https://github.com/login/oauth/authorize?'+args
}
function loginReturn(){
 const q=new URLSearchParams(location.search),state=q.get('state')
 if(!cloudSite||!state||!/^[a-f0-9-]{36}$/.test(state)||!(q.has('code')||q.has('error')))return false
 history.replaceState(null,'','/')
 const channel=new BroadcastChannel('pilot-'+state);channel.postMessage({code:q.get('code')});channel.close()
 body.textContent='Return to your Pilot tab to finish signing in.';window.close();return true
}
async function downloadAccount(){
 const data=await cloud('export')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='Pilot-account.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function eraseAccount(){
 const account=identity
 popup('Delete your Pilot account?','<p>Erase your profile, all saved chats and memory, and sign out all sessions. This cannot recall messages already shared with OpenAI. Abuse counters expire separately.</p><button id="eraseCloud" class="outline bad">Delete permanently</button>')
 $('#eraseCloud').onclick=async()=>{if(account!==identity)return;try{await cloud('erase',{confirm:account.login});endSession();toast('Account deleted')}catch(e){cloudError(e)}}
}
function memorySheet(){
 if(!identity)return accountSheet()
 const owner=identity
 popup('Memory','<p>Tell Pilot how you research or how you like replies. Only what you write here is remembered across chats. Never include wallet secrets.</p><textarea class="memoText" rows="6" maxlength="400" aria-label="Saved preferences" placeholder="Keep replies brief. When I ask about volume, show turnover too."></textarea><p>Choose “Use memory” in a chat to include this with your messages.</p><div class="row"><button class="outline" id="forget">Forget all</button><button class="primary end" id="storeMemo">Save memory</button></div>')
 const box=$('.memoText');box.value=owner.memory
 const save=async memory=>{
  if(owner!==identity)return
  try{const m=await cloud('memory',{memory,revision:owner.memoryRev});if(identity!==owner)return
   Object.assign(owner,{memory:m.memory,memoryRev:m.memoryRev});if(!m.memory)remember=false
   modal.close();memoryToggle();toast(m.memory?'Memory saved':'Memory cleared')
  }catch(e){if(e.message==='memory_conflict'){const a=await cloud('account');owner.memory=a.memory;owner.memoryRev=a.memoryRev}cloudError(e)}
 }
 $('#storeMemo').onclick=()=>save(box.value.trim());$('#forget').onclick=()=>{box.value='';save('')}
}
async function openHistory(){
 if(!identity)return accountSheet()
 popup('Saved chats','<div id="historyRows">Loading…</div>')
 const list=$('#historyRows')
 try{
  const rows=await cloud('list')
  if(!list.isConnected)return
  list.textContent=rows.length?'':'Choose Save chat before sending to keep a conversation here.'
  for(const t of rows){
   const row=document.createElement('div');row.className='row historyRow'
   row.innerHTML='<button class="grow cut"></button><button class="icon" aria-label="Delete chat">'+icon('trash')+'</button>'
   row.firstChild.textContent=t.title;row.firstChild.title=t.title
   row.firstChild.onclick=async()=>{try{const data=await cloud('read',{id:t.id});if(!list.isConnected||!modal.open)return;modal.close();discardThread();initialQuestion=poolQuestion='';thread=data;saveChat=true;go('Pilot AI')}catch(e){cloudError(e)}}
   row.lastChild.onclick=()=>confirmAction('Delete this saved chat?',async()=>{try{await cloud('delete',{id:t.id,rev:t.rev});if(thread?.id===t.id)go('New chat');openHistory()}catch(e){cloudError(e)}})
   list.append(row)
  }
 }catch(e){list.textContent=explain(e)}
}
function memoryToggle(){
 const toggle=$('#useMemo')
 if(toggle){toggle.textContent=remember?'Memory on':'Memory off';toggle.setAttribute('aria-pressed',String(remember));toggle.title=identity?.memory?'Include your saved preferences':'Set your preferences'}
}
function drawCloud(){
 if($('#liveThread'))return
 const box=$('#content'),ask=initialQuestion||poolQuestion
 box.innerHTML='<section id="aiRoom"><div id="liveThread"><div class="threadBar"><span class="threadLabel">'+logo+' Pilot</span><button id="historyBtn">Saved chats</button><button id="memoryBtn">Memory</button></div><div id="aiLog" role="log" aria-label="Conversation" aria-live="polite"></div><div class="chatDock"><div id="aiStatus" role="status"></div><div id="accessRow"></div><div class="composer"><textarea rows="1" id="aiDraft" aria-label="Message Pilot" maxlength="6000" placeholder="Message Pilot…"></textarea><div class="tools wrap"><button id="saveChat" class="mode"></button><button id="useMemo" class="mode"></button><button id="aiStop" hidden class="outline end">Stop</button><button class="end send" id="aiSend" aria-label="Send message">'+icon('up')+'</button></div></div><small id="scope"></small></div></div></section>'
 const draft=$('#aiDraft'),log=$('#aiLog'),access=$('#accessRow'),save=$('#saveChat'),send=$('#aiSend')
 const size=()=>{draft.style.height='auto';draft.style.height=Math.min(draft.scrollHeight,164)+'px'}
 const insert=v=>{draft.value=v;size();draft.focus()}
 $('#historyBtn').onclick=openHistory;$('#memoryBtn').onclick=memorySheet
 $('#useMemo').onclick=()=>{if(!identity?.memory)return memorySheet();remember=!remember;memoryToggle()}
 function mode(){
  save.textContent=saveChat?'Save chat':'Temporary'
  save.setAttribute('aria-pressed',String(saveChat))
  save.disabled=!!thread?.messages?.length
  $('#scope').textContent=saveChat?'Saves this conversation to your account.':'Temporary · Leaving clears this conversation.'
 }
 save.onclick=()=>{saveChat=!saveChat;mode()}
 mode();memoryToggle()
 if(thread?.messages?.length)for(const msg of thread.messages){const row=bubble(msg.role,msg.content);if(msg.role==='assistant')renderAnswer(row.querySelector('p'),msg.content)}
 else if(ask){
  insert(ask)
 }else{
  log.innerHTML='<div class="chatEmpty">'+logo+'<h2>What’s on your radar?</h2><p>Bring a pool from Research or start with a question.</p></div>'
  for(const prompt of ['What makes a Solana launch look organic?','How can volume be high but liquidity so thin?']){
   const chip=document.createElement('button');chip.className='outline';chip.textContent=prompt;chip.onclick=()=>insert(prompt);$('.chatEmpty').append(chip)
  }
 }
 if(!identity){
  save.hidden=$('#useMemo').hidden=true
  $('#scope').textContent='Temporary chat · Sign in for saved chats and memory.'
 }
 {
  initialQuestion=poolQuestion=''
  if(identity&&!identity.ai)aiStatus('OpenAI is not configured.')
  if(!share){
   access.innerHTML='<label class="chatAgreement"><input type="checkbox" id="chatConsent"><span>Share messages, up to five recent exchanges and enabled memory with Pilot and OpenAI for this tab. Never send secrets.</span></label>'
   $('#chatConsent').onchange=e=>{share=e.target.checked}
   if(ask){const allow=document.createElement('button');allow.textContent='Allow and send';allow.className='primary';allow.onclick=()=>{share=true;$('#chatConsent').checked=true;sendCloud()};access.append(allow)}
  }
  send.onclick=()=>{if(!share){aiStatus('Review sharing before you send.');$('#chatConsent')?.focus();return}sendCloud()}
  draft.oninput=size
 }
 draft.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click()}}
 $('#aiStop').onclick=()=>streaming?.abort()
 requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight;if(!mq.matches)draft.focus();if(ask&&share&&!ask.startsWith('What stands out in this pool?')&&draft.isConnected)sendCloud()})
}
function bubble(role,txt){
 const log=$('#aiLog'),row=document.createElement('div')
 row.className=role==='user'?'fromUser':'fromPilot'
 row.innerHTML=(role==='user'?'':'<strong>'+logo+' Pilot</strong>')+'<p></p><div class="turnTools"><button>Copy</button></div>'
 const p=row.querySelector('p');p.textContent=txt
 const tools=row.querySelector('.turnTools')
 tools.querySelector('button').onclick=async e=>{try{await navigator.clipboard.writeText(p.textContent);toast('Copied')}catch{toast('Select the text to copy it.')}}
 if(role==='user'){
  const b=document.createElement('button');b.textContent='Edit as draft';b.onclick=()=>{if(streaming)return;const d=$('#aiDraft');d.value=p.textContent;d.dispatchEvent(new Event('input'));d.focus()};tools.append(b)
 }
 log.append(row);return row
}
function renderAnswer(p,text){
 const frag=document.createDocumentFragment()
 for(const part of text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)){
  if(part.startsWith('**')&&part.endsWith('**')&&part.length>4){const b=document.createElement('b');b.textContent=part.slice(2,-2);frag.append(b)}
  else if(part.startsWith('`')&&part.endsWith('`')&&part.length>2){const c=document.createElement('code');c.textContent=part.slice(1,-1);frag.append(c)}
  else frag.append(document.createTextNode(part))
 }
 p.replaceChildren(frag)
}
async function sendCloud(){
 const d=$('#aiDraft'),text=d.value.trim(),log=$('#aiLog'),seq=chatSequence
 if(streaming||!text||!share)return
 if(new TextEncoder().encode(text).length>6000)return aiStatus('Please shorten the message.')
 if(/(?:sk-[\w-]{12,}|-----BEGIN .*PRIVATE KEY-----|(?:seed phrase|recovery phrase|password)\s*[:=])/i.test(text))return aiStatus('Remove any secrets before sending.')
 const abort=streaming=new AbortController(),timer=setTimeout(()=>abort.abort(),60000)
 const turns=thread?.messages||[]
 const old=thread
 $('.chatEmpty')?.remove();$('#accessRow').replaceChildren()
 const user=bubble('user',text),reply=bubble('assistant',''),p=reply.querySelector('p')
 d.value='';d.style.height='auto';reply.classList.add('generating')
 log.scrollTop=log.scrollHeight;aiStatus('');$('#aiSend').hidden=true;$('#aiStop').hidden=false
 $('#saveChat').disabled=true;$('#useMemo').disabled=true
 let output='',done=false,frame=0
 try{
  const r=await cloud('chat',{text,save:saveChat,id:old?.id,rev:old?.rev,allow:true,memory:remember,memoryRev:identity?.memoryRev,previous:saveChat?[]:turns.slice(-10)},abort.signal)
  const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
  let buf=''
  for(;;){
   const x=await reader.read();if(x.done)break
   if(seq!==chatSequence)return
   const lines=(buf+x.value).split('\n');buf=lines.pop()
   for(const line of lines){
    if(!line)continue
    const event=JSON.parse(line)
    if(event.error)throw Error(event.error)
    if(event.delta){
     output+=event.delta
     if(!frame)frame=requestAnimationFrame(()=>{frame=0;const stick=log.scrollHeight-log.scrollTop-log.clientHeight<110;p.textContent=output;if(stick)log.scrollTop=log.scrollHeight})
    }
    if(event.done&&output){
     thread={...event.saved,messages:[...turns,{role:'user',content:text},{role:'assistant',content:output}]};done=true
    }
   }
  }
  if(!done)throw Error('interrupted')
 }catch(e){
  if(seq!==chatSequence)return
  if(!output){if(!d.value){user.remove();d.value=text}else user.querySelector('.turnTools').prepend(document.createTextNode('Failed · '));reply.remove()}
  aiStatus(abort.signal.aborted?'Stopped. Check saved chats before retrying.':explain(e))
 }finally{
  clearTimeout(timer);cancelAnimationFrame(frame)
  if(seq===chatSequence&&streaming===abort){
   streaming=null;reply.classList.remove('generating')
   if(output)renderAnswer(p,output)
   if(!done&&output)reply.querySelector('.turnTools').prepend(document.createTextNode('Incomplete · '))
   $('#aiSend').hidden=false;$('#aiStop').hidden=true;$('#saveChat').disabled=!!thread?.messages.length;$('#useMemo').disabled=false
   if(!mq.matches&&!modal.open)d.focus()
  }
 }
}
