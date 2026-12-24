'use strict'
// The server controls the exact HTTPS origin and sets HttpOnly flow and session cookies.
const deploymentOrigin=document.querySelector('meta[name=pilot-web-origin]')?.content
const hosted=location.protocol==='https:'&&deploymentOrigin===location.origin&&window.top===window
const sessions=hosted&&window.BroadcastChannel?new BroadcastChannel('pilot-session-v1'):null
let cooldown=0
// A cross-tab deadline only. The service alone owns the secret OAuth binding.
const loginMarker='pilotSignInUntil'
function clearLoginMarker(){try{localStorage.removeItem(loginMarker)}catch{}}

if(sessions)sessions.onmessage=e=>{if(e.data==='profile-changed'){refreshProfile();return}setAccount(null);$('#accountPanel')?.close()}
function isMint(s){
 if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s))return false
 let n=0n
 for(const c of s)n=n*58n+BigInt('123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(c))
 return s.match(/^1*/)[0].length+(n?Math.ceil(n.toString(2).length/8):0)===32
}
function goodSnapshot(s){
 return s&&Number.isSafeInteger(s.revision)&&s.revision>=0&&typeof s.notes==='string'&&s.notes.length<=12000&&
  s.pins&&typeof s.pins==='object'&&!Array.isArray(s.pins)&&Object.keys(s.pins).length<=150&&
  Object.entries(s.pins).every(([m,t])=>isMint(m)&&typeof t==='string'&&t.trim()&&t.length<=48&&!/[\x00-\x1f]/.test(t))&&new TextEncoder().encode(JSON.stringify(s)).length<=100000
}
function snapshot(title,s){
 return '<details open><summary>'+title+'</summary><div class="copy">'+esc(s.notes||'No notes')+'</div>'+
 (Object.entries(s.pins).map(([m,t])=>'<small>'+esc(t)+' · '+esc(m)+'</small>').join('')||'<small>No pins</small>')+'</details>'
}
const publicClient='Iv23liVuV5a5W4C3pGSB'
let accountExpiry,authBusy=false
const returnStatus=hosted?new URLSearchParams(location.search).get('pilot_auth'):null
if(returnStatus&&returnStatus!=='invalid')clearLoginMarker()
async function webAPI(path,data={},consent){
 if(cloudSite&&path==='account/profile'&&consent==='account-profile')return cloud('profile',data)
 if(cloudSite&&path==='account')return cloud('account')
 if(!hosted)throw Error('offline')
 if(Date.now()<cooldown&&path!=='logout'&&path!=='auth/cancel')throw Error('rate_limited')
 const headers={'Content-Type':'application/json','X-Pilot-Web':'1'}
 if(consent){headers['X-Pilot-Consent']=consent;headers['X-Pilot-Account']=String(identity.id)}
 const response=await fetch('/web/v1/'+path,{method:'POST',mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(18000)})
 if(response.status===429){cooldown=Date.now()+60000;throw Error('rate_limited')}
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('offline')
 const result=await response.json()
 if(!response.ok){
  if(response.status===401&&result.error==='session_required')throw Error('session_required')
  if(result.error==='web_login_unconfigured')throw Error('web_login_unconfigured')
  if(response.status===503&&result.error==='storage_unavailable')throw Error('storage_unavailable')
  if(response.status>=500||result.error==='session_required')throw Error('unavailable')
  if(result.error==='consent_version'||result.error==='invalid_action')throw Error('consent_version')
  if([400,413].includes(response.status))throw Error('invalid_request')
  throw Error(result.error||'unavailable')
 }
 return result
}
function setAccount(a){
 clearTimeout(accountExpiry)
 if(!a||a.id!==identity?.id||a.consentRequired)resetAssistant()
 if(a!==identity)document.querySelector('.editProfile')?.close()
 identity=a
 if(hosted)try{if(a)sessionStorage.setItem('pilotCheckSession','1');else sessionStorage.removeItem('pilotCheckSession')}catch{}
 if(a)accountExpiry=setTimeout(()=>{if(cloudSite){endSession();toast('Please sign in again');return}sessions?.postMessage('expired');setAccount(null);$('#accountPanel')?.close();toast('Pilot session expired')},Math.max(0,Math.min(a.expiresAt-Date.now(),3600000)))
 nav()
 if(view==='Connections'||view==='Library'||view==='Pilot AI')content()
}
function verified(a){
 if(!Number.isSafeInteger(a.id)||a.id<=0||!/^[a-zA-Z0-9-]{1,39}$/.test(a.login)||!Number.isFinite(a.expiresAt)||a.expiresAt<=Date.now())throw Error('session_required')
 if('consentRequired' in a){
  if(typeof a.consentRequired!=='boolean'||a.policy!=='pilot-library-v1'||!a.disclosure||typeof a.disclosure!=='string'||typeof a.creationPaused!=='boolean'||(a.consentRequired?a.consentedAt!==null:!Number.isFinite(a.consentedAt)))throw Error('consent_version')
  if(a.profile!=null&&!validProfile(a.profile))throw Error('consent_version')
  return {profile:a.consentRequired?null:a.profile||null,id:a.id,login:a.login,expiresAt:a.expiresAt,policy:a.policy,disclosure:a.disclosure,consentRequired:a.consentRequired,consentedAt:a.consentedAt,creationPaused:a.creationPaused}
 }
 throw Error('consent_version')
}
const apiMessage=e=>({
 consent_version:'Account policy changed. Reopen Account to review it.',registration_paused:'New account creation is paused.',capacity_reached:'The beta is full. No account was created.',account_consent_required:'Review the current account consent before accessing shared data.',
 recent_login_required:'Sign out and sign in again to review this request within five minutes.',review_required:'Review expired or no longer valid. Start a fresh review.',
 consent_required:'Sharing consent missing. Reopen Account.',app_mismatch:'GitHub app configuration mismatch.',account_changed:'The account changed. Reopen Account.',web_login_unconfigured:'GitHub sign-in is not configured on the server.',invalid:'This sign-in link is invalid or expired.',failed:'GitHub could not finish sign-in.',denied:'GitHub sign-in declined.',expired:'The sign-in code has expired.',not_allowed:'This account is not admitted. Access may be restricted, paused or full.',
 session_required:'Session expired. Reopen Account to sign in.',revision_conflict:'A newer library exists. Your edits were not saved. Copy your changes before reloading.',
 storage_unavailable:'Shared storage is unavailable.',origin_denied:'This origin is not configured for shared accounts.',
 invalid_request:'Check your notes, mint addresses and labels.',rate_limited:'Too many requests. Please wait and retry.'
}[e.message]||'Pilot service unavailable. Check the site configuration or try again.')
function openAccount(returned=null){
 if(cloudSite)return accountSheet()
 if(!hosted){
  popup('Sign in or sign up','<p>Sign-in and registration are unavailable until the service is connected. You can keep using Pilot as a guest.</p>'+btn('close','','Continue as guest','primary')+btn('profile','user','Edit guest profile','outline'))
  return
 }
 const d=document.createElement('dialog')
 d.id='accountPanel';d.setAttribute('aria-labelledby','acctTitle')
 d.innerHTML='<div class="row"><h2 id="acctTitle" class="grow">Pilot account</h2><button class="icon" aria-label="Close account">'+icon('close')+'</button></div><div class="accountBody"></div>'
 body.append(d)
 const box=d.lastElementChild
 let releasePrivacy=()=>{}
 const draw=html=>{releasePrivacy();releasePrivacy=()=>{};if(d.open){box.innerHTML=html;d.scrollTop=0}}
 const button=(id,text,kind='outline')=>'<button class="'+kind+'" data-cmd="'+id+'">'+text+'</button>'
 let waiting=false,leaving=false,activeRequest,library,owner,original,releaseLock,checking=false
 const unlock=()=>{releaseLock?.();releaseLock=null}
 async function signOut(){
  clearLoginMarker();setAccount(null);sessions?.postMessage('logout')
  draw('<p>Signing out…</p>')
  try{const result=await webAPI('logout');if(result.signedOut!==true)throw Error();close();toast('Signed out of Pilot')}
  catch{draw('<p>Sign-out unconfirmed. The server session may remain active.</p>'+button('logout','Retry sign-out'));if(!d.open)toast('Sign-out unconfirmed. Reopen Account to retry.')}
 }
 async function cancelFlow(){
  if(leaving)return
  if(!waiting){if(!checking&&!authBusy)unlock();return}
  waiting=false
  authBusy=true
  try{await activeRequest?.catch(()=>{});await webAPI('auth/cancel');clearLoginMarker()}
  catch{toast('Cancellation unconfirmed. Check the account before trying again.')}
  finally{authBusy=false;unlock()}
 }
 function close(){d.close()}
 d.querySelector('.icon').onclick=close
 d.onclose=()=>{releasePrivacy();library=original=null;cancelFlow();d.remove();window.removeEventListener('pagehide',close)}
 window.addEventListener('pagehide',close)
 d.showModal()
 let dirty=false
 function account(){
  if(!identity)return
  library=original=null;dirty=false
  clearLoginMarker();owner=identity.id
  const label='<div class="row accountHeader">'+profileBadge()+'</div><small>GitHub ID '+owner+' · Session expires '+esc(date(identity.expiresAt))+'</small>'+(identity.profile?button('editProfile','Edit profile'):identity.consentRequired?'':'<small>Profile editing needs a newer Pilot service.</small>')
  draw(label+'<div class="row wrap accountTools">'+(!identity.consentRequired?button('read','Load shared library','primary'):'')+button('logout','Sign out')+'</div><div id="privacy"></div><small>Browser notes and watched tokens stay in this browser. Signing out does not revoke GitHub access.</small>')
  attachPrivacy(d.querySelector('#privacy'),identity)
 }
 async function attachPrivacy(root,current){
  try{
   const {mountPrivacy}=await import('./privacy-client.mjs')
   if(!d.open||!root.isConnected||identity!==current)return
   async function privacyRequest(path,body,consent){
    if(!d.open||!root.isConnected||identity!==current)throw Error('account_changed')
    try{
     const result=await webAPI(path,body,consent)
     if(path==='account/export'&&(!goodSnapshot(result.library)||result.login!==current.login))throw Error('invalid_export')
     if(path==='account/review'&&result.login!==current.login)throw Error('account_changed')
     return result
    }catch(error){
     if(!d.open||identity!==current)throw error
     if(['session_required','account_changed'].includes(error.message)){
      setAccount(null);draw('<p role="alert">'+apiMessage(error)+'</p>'+button('check','Check account'))
     }else if(path==='account/delete'||path==='account/consent'){
      const message=path==='account/delete'&&['TypeError','TimeoutError','AbortError'].includes(error.name)?'Deletion unconfirmed. The request may have completed.':error.message==='revision_conflict'?'The profile or library changed. Start a new review.':apiMessage(error)
      draw('<p role="alert">'+message+'</p><p>Check the account before trying again.</p>'+button('check','Check account')+button('logout','Sign out'))
     }
     throw error
    }
   }
   releasePrivacy=mountPrivacy(root,{account:current,api:privacyRequest,
    activeId:()=>identity?.id,onAccepted:()=>check(),signedOut:()=>{
     library=original=null;setAccount(null);clearLoginMarker();sessions?.postMessage('deleted')
     d.close();toast('Shared account deleted. Files on this device and GitHub access remain.')
    }
   })
  }catch{
   if(root.isConnected)root.innerHTML='<p role="alert">Account privacy controls are unavailable. Check the website version.</p>'
  }
 }
 function discard(next){
  if(!dirty){next();return}
  if($('#sharedNotes'))library.notes=$('#sharedNotes').value
  draw('<p role="alert">Discard unsaved shared library changes?</p>'+button('keep','Keep editing')+button('discard','Discard changes','outline bad'))
  d.querySelector('[data-cmd=keep]').focus()
  d.querySelector('[data-cmd=discard]').onclick=()=>{dirty=false;next()}
 }
 function askClose(){discard(()=>d.close())}
 d.oncancel=e=>{e.preventDefault();askClose()}
 d.querySelector('.icon').onclick=askClose
 box.addEventListener('input',e=>{if(e.target.id==='sharedNotes')dirty=true})

 function signedOut(){
  draw('<p>Use the same GitHub identity as Pilot for Windows. Continue to GitHub in this tab, review the app permissions and return to <b>'+esc(location.origin)+'</b>. Pilot verifies your numeric GitHub ID. Registration may be paused or restricted. Beta account creation requires a separate review of storage and retention.</p><small>No notes, tokens or audio are sent by signing in.</small><p></p>'+button('start',github+' Continue with GitHub','primary')+button('editLocal','Edit guest profile'))
 }
 async function check(){
  draw('<p role="status">Checking Pilot session…</p>')
  try{
   const a=verified(await webAPI('account'))
   if(!d.open)return
   setAccount(a);if(returned==='complete')sessions?.postMessage('changed');account()
  }catch(e){
   if(!d.open)return
   setAccount(null)
   if(e.message==='session_required'){signedOut();if(returned){box.insertAdjacentHTML('afterbegin','<p role="status">'+(returned==='complete'?'No active Pilot session.':apiMessage(Error(returned)))+'</p>');returned=null}}
   else draw('<p role="alert">'+apiMessage(e)+'</p>'+button('check','Retry')+button('logout','Sign out'))
  }
 }
 async function begin(){
  if(!navigator.locks||!sessions){draw('<p>Sign-in requires a browser with Web Locks and BroadcastChannel.</p>');return}
  draw('<p>Checking sign-in status…</p>')
  await navigator.locks.request('pilot-device-flow',{ifAvailable:true},async lock=>{
   if(!lock||authBusy){draw('<p>Sign-in is already open. Finish that attempt first.</p>'+button('check','Retry'));return}
   if(!d.open)return
   const held=new Promise(resolve=>{releaseLock=resolve})
   checking=true
   try{
    const a=verified(await webAPI('account'))
    if(d.open){setAccount(a);account()}
    unlock()
   }catch(e){
    if(e.message==='session_required'&&d.open){
      let pending
      try{pending=Number(localStorage.getItem(loginMarker))>Date.now()}catch{unlock();draw('<p>Enable site storage before signing in.</p>');return}
      if(pending){
       unlock();draw('<p>There is a pending GitHub sign-in. Finish in the original tab or cancel that attempt.</p>'+button('abandon','Cancel pending sign-in'))
      }else await authorize()
    }
    else{unlock();draw('<p>'+apiMessage(e)+'</p>')}
   }finally{checking=false}
   await held
  })
 }
 async function authorize(){
  waiting=true
  draw('<p>Opening GitHub…</p>'+button('cancel','Cancel'))
  try{
   const response=await (activeRequest=webAPI('auth/redirect',{client_id:publicClient}))
   if(!waiting||!d.open)return
   const target=new URL(response.authorizeUrl)
   const params=target.searchParams
   const keys=['client_id','redirect_uri','state','code_challenge','code_challenge_method']
   if(target.origin!=='https://github.com'||target.pathname!=='/login/oauth/authorize'||
      target.hash||target.username||target.password||params.size!==keys.length||
      !keys.every(key=>params.getAll(key).length===1&&params.get(key))||
      params.get('redirect_uri')!==deploymentOrigin+'/web/v1/auth/callback'||
      params.get('client_id')!==publicClient||params.get('code_challenge_method')!=='S256'||
      !/^[a-zA-Z0-9_-]{43}$/.test(params.get('code_challenge'))||
      !/^[a-zA-Z0-9_-]{43}$/.test(params.get('state')))throw Error('invalid')
   localStorage.setItem(loginMarker,String(Date.now()+600000))
   leaving=true
   location.assign(target.href)
  }catch(e){
   leaving=false
   if(waiting&&d.open){await cancelFlow();if(e.message==='already_signed_in'){await check();return}draw('<p>'+apiMessage(e)+'</p>'+button('check','Return'))}
  }
 }
 function editLibrary(message=''){
  const pins=Object.entries(library.pins)
  draw('<p>Shared with @'+esc(identity.login)+' · Revision '+library.revision+'</p><label>Shared notes<textarea id="sharedNotes" maxlength="12000">'+esc(library.notes)+'</textarea></label><small>Pinned mints · '+pins.length+' / 150</small><div id="sharedPins">'+pins.map(([mint,label],i)=>'<div class="row"><div class="grow cut">'+esc(label)+'<small class="cut" title="'+esc(mint)+'">'+esc(mint)+'</small></div>'+button('remove-'+i,icon('trash')+' Remove','icon')+'</div>').join('')+'</div><input id="mint" aria-label="Public mint" maxlength="44" placeholder="Public Solana mint"><div class="row"><input id="pinLabel" aria-label="Mint label" maxlength="48" placeholder="Label">'+button('add','Add')+'</div><small role="status" id="feedback">'+esc(message)+'</small><div class="row wrap">'+button('review','Review changes','primary')+button('back','Discard and return')+'</div>')
 }
 function feedback(text){if($('#feedback'))$('#feedback').textContent=text}
 async function sameAccount(){
  const a=verified(await webAPI('account'))
  if(!d.open||owner!==a.id||identity?.id!==owner)throw Error('session_required')
 }
 async function command(cmd){
  if(cmd==='abandon'){
   draw('<p>Cancelling…</p>')
   await webAPI('auth/cancel');clearLoginMarker();return check()
  }
  if(cmd==='editProfile'){showProfile(true);return}
  if(cmd==='editLocal'){d.close();showProfile();return}
  if(cmd==='check')return check()
  if(cmd==='start')return begin()
  if(cmd==='cancel'){draw('<p>Cancelling sign-in…</p>');await cancelFlow();if(d.open)await check();return}
  if(cmd==='logout')return signOut()
  if(cmd==='keep')return editLibrary()
  if(cmd==='discard')return
  if(cmd==='back'){discard(account);return}
  if(cmd==='read'||cmd==='reread'){
   draw('<p>Loading shared library…</p>')
   await sameAccount()
   const data=await webAPI('library/read',{},'library-read')
   if(!d.open)return
   if(!goodSnapshot(data))throw Error('invalid_request');original=data
   if(cmd==='reread'){
    library.revision=data.revision
    draw(snapshot('Current shared copy',data)+snapshot('Your draft',library)+button('edit','Edit draft')+button('back','Discard draft'));return
   }
   library={revision:data.revision,pins:{...data.pins},notes:data.notes}
   editLibrary();return
  }
  if(!library)return
  if($('#sharedNotes'))library.notes=$('#sharedNotes').value
  if(cmd==='edit'){editLibrary();return}
  if(cmd==='add'){
   const address=$('#mint').value.trim(),label=$('#pinLabel').value.trim()
   if(!isMint(address)||!label||Object.keys(library.pins).length>=150){feedback('Enter a mint and label. Limit 150 pins.');return}
   if(Object.hasOwn(library.pins,address)){feedback('Already pinned.');return}
   dirty=true;library.pins[address]=label;editLibrary('Added to draft.');return
  }
  if(cmd.startsWith('remove-')){dirty=true;delete library.pins[Object.keys(library.pins)[Number(cmd.slice(7))]];editLibrary('Removed from draft.');return}
  if(cmd==='review'){
   if($('#mint').value||$('#pinLabel').value){feedback('Add or clear the unfinished pin first.');return}
   if(!goodSnapshot(library)){feedback('Invalid labels or library too large. Review the draft.');return}
   draw(snapshot('Current shared copy',original)+snapshot('Proposed replacement',library)+'<p>Replace the shared notes and pins for @'+esc(identity.login)+' on '+esc(location.origin)+'?</p><div class="notice">'+library.notes.length+' characters · '+Object.keys(library.pins).length+' pins · Revision '+library.revision+'</div><p>Nothing from your browser library is added automatically. Changes are visible to clients using this account.</p><div class="row">'+button('edit','Back')+button('write','Save to Pilot','primary')+'</div>');return
  }
  if(cmd==='write'){
   draw('<p>Saving shared library…</p>')
   await sameAccount()
   const response=await webAPI('library/write',library,'library-write')
   if(!d.open)return
   if(!goodSnapshot(response)||response.revision!==library.revision+1)throw Error('invalid_request')
   dirty=false;draw('<p role="status">Saved shared revision '+response.revision+'.</p>'+button('back','Account'))
  }
 }
 box.onclick=e=>{
  const cmd=e.target.closest('[data-cmd]')?.dataset.cmd
  if(!cmd)return
  command(cmd).catch(error=>{
   if(!d.open)return
   if(['session_required','account_changed','account_consent_required'].includes(error.message)){dirty=false;library=original=null;setAccount(null);draw('<p>'+apiMessage(error)+'</p>'+button('check','Check account'));return}
   if((cmd==='write'||cmd==='reread')&&library){
    draw(snapshot('Your unsaved draft',library)+'<p>'+apiMessage(error)+' Read the current server copy before making another change.</p>'+button('reread','Compare again'))
   }else if(library)editLibrary(apiMessage(error))
   else draw('<p>'+apiMessage(error)+'</p>'+button('check','Account'))
  })
 }
 check()
}



window.addEventListener('pageshow',event=>{
 if(event.persisted&&hosted){setAccount(null);$('#accountPanel')?.close()}
})



