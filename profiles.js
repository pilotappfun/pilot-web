'use strict'
// Browser preferences and the authenticated profile have different owners.
const profileKey='pilotLocalProfile1'
const profileIcons={initials:'Initials',plane:'Pilot',user:'Person',compass:'Compass'}
function validProfile(p){
 return p&&Number.isSafeInteger(p.revision)&&p.revision>=0&&p.revision<Number.MAX_SAFE_INTEGER&&
  typeof p.displayName==='string'&&p.displayName===p.displayName.trim()&&p.displayName.length<=40&&
  !/[\p{Cc}\p{Zl}\p{Zp}\p{Cs}\u202a-\u202e\u2066-\u2069\u200b\u200e\u200f]/u.test(p.displayName)&&
  typeof p.avatar==='string'&&Object.hasOwn(profileIcons,p.avatar)
}
function readLocalProfile(){
 try{const p=JSON.parse(localStorage.getItem(profileKey));if(validProfile(p))return p}catch{}
 return {revision:0,displayName:'',avatar:'user'}
}
let localProfile=readLocalProfile(),profilePersistent=true
function activeProfile(){
 return identity?identity.profile||{displayName:'',avatar:'initials'}:localProfile
}
function profileLabel(){
 return identity?(identity.consentRequired?'Enrollment pending':'@'+identity.login):profilePersistent&&persistent?'This browser':'Session only'
}
function avatar(p=activeProfile(),login=identity?.login){
 if(p.avatar==='plane')return logo
 if(p.avatar==='compass')return icon('Research')
 if(p.avatar==='user')return icon('user')
 const parts=(p.displayName||login||'P').trim().split(/\s+/u)
 return esc([parts[0],...(parts.length>1?[parts.at(-1)]:[])].map(s=>Array.from(s)[0]).join('').toUpperCase())
}
function profileBadge(){
 if(!identity)return '<span class="avatar" aria-hidden="true">'+icon('user')+'</span><span class="cut"><bdi>'+accountName()+'</bdi></span>'
 return '<span class="avatar" aria-hidden="true">'+avatar()+'</span><span class="cut"><bdi>'+esc(accountName())+'</bdi><small>'+esc(profileLabel())+'</small></span>'
}
function showProfile(shared=false){
 const owner=shared?identity:null
 if(shared&&(!owner?.profile||owner.consentRequired))return
 const base=shared?owner.profile:localProfile
 let revision=base.revision,choice=base.avatar,waiting=false
 const fallback=shared?'@'+owner.login:'Guest profile'
 const dialog=document.createElement('dialog')
 dialog.className='editProfile'
 dialog.setAttribute('aria-labelledby','profileTitle')
 dialog.innerHTML=`<div class="row"><h2 class="grow" id="profileTitle">${shared?'Pilot profile':'Guest profile'}</h2><button type="button" class="icon cancelProfile" aria-label="Close profile">${icon('close')}</button></div>
 <form id="profileForm">
 <div class="profilePreview"><span class="avatar" aria-hidden="true"></span><bdi></bdi><small></small></div>
 <label for="profileName">Display name</label>
 <input type="text" id="profileName" maxlength="40" autocomplete="off" dir="auto" placeholder="${esc(fallback)}">
 <fieldset><legend>Avatar</legend><div class="profileOptions"></div></fieldset>
 <p class="profileDetail">${shared?'Save to your private Pilot account for use on this website and compatible Windows builds. Your GitHub username stays the same.':'Saved in this browser only. No sign-in required. Your name and avatar won’t be uploaded automatically.'}</p>
 <div id="profileNotice" role="status"></div>
 <div class="row wrap"><button type="button" class="outline" id="profileReset">Reset</button><button class="primary end" id="saveProfile">${shared?'Save to Pilot':'Save profile'}</button></div>
 </form>`
 body.append(dialog)
 const find=s=>dialog.querySelector(s)
 const field=find('input'),notice=find('#profileNotice'),saveBtn=find('#saveProfile')
 field.value=base.displayName
 find('.profilePreview small').textContent=shared?'@'+owner.login+' · GitHub ID '+owner.id:'This browser'
 find('.profileOptions').innerHTML=Object.entries(profileIcons).map(([value,label])=>`<label><input type="radio" name="avatar" value="${value}" ${choice===value?'checked':''}><span class="avatar" aria-hidden="true"></span><small>${label}</small></label>`).join('')
 function paint(){
  const displayName=field.value.trim()
  choice=find('input:checked').value
  find('.profilePreview bdi').textContent=displayName||fallback
  find('.profilePreview .avatar').innerHTML=avatar({displayName,avatar:choice},owner?.login||'P')
  for(const radio of dialog.querySelectorAll('input[type=radio]'))radio.nextElementSibling.innerHTML=avatar({displayName,avatar:radio.value},owner?.login||'P')
 }
 function fill(p){
  field.value=p.displayName
  find('input[value="'+p.avatar+'"]').checked=true
  paint()
 }
 if(shared&&localProfile.revision>0){
  const copy=document.createElement('button')
  copy.type='button';copy.className='outline';copy.textContent='Use guest profile'
  copy.onclick=()=>{fill(localProfile);field.focus()}
  find('fieldset').after(copy)
 }
 dialog.oninput=paint
 find('#profileReset').onclick=()=>{fill({displayName:'',avatar:shared?'initials':'user'});field.focus()}
 find('.cancelProfile').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 const live=()=>dialog.open&&(!shared||identity===owner)
 function lock(on){
  waiting=on
  for(const input of dialog.querySelectorAll('form input,form button'))input.disabled=on
 }
 function conflict(latest){
  revision=latest.revision
  notice.textContent='Profile changed elsewhere. Latest name: '+(latest.displayName||fallback)+' · '+profileIcons[latest.avatar]+'. '
  const use=document.createElement('button')
  use.type='button';use.textContent='Use latest';use.className='outline'
  use.onclick=()=>{fill(latest);notice.replaceChildren();saveBtn.textContent=shared?'Save to Pilot':'Save profile'}
  notice.append(use);saveBtn.textContent='Replace latest'
 }
 find('form').onsubmit=async e=>{
  e.preventDefault()
  if(waiting||!live())return
  const draft={revision,displayName:field.value.trim(),avatar:choice}
  if(!validProfile(draft)){notice.textContent='Use a name up to 40 characters without control characters.';return}
  if(!shared){
   const latest=readLocalProfile()
   if(profilePersistent&&latest.revision!==revision){conflict(latest);return}
   localProfile={...draft,revision:revision+1}
   try{localStorage.setItem(profileKey,JSON.stringify(localProfile));profilePersistent=true}catch{profilePersistent=false}
   dialog.close();nav();toast(profilePersistent?'Profile saved in this browser':'Storage unavailable · profile saved for this tab')
   return
  }
  lock(true);notice.textContent='Saving profile…'
  try{
   const result=await webAPI('account/profile',draft,'account-profile')
   if(identity!==owner)return
   if(result.id!==owner.id||!validProfile(result.profile)||result.profile.revision!==revision+1)throw Error('bad_response')
   owner.profile=result.profile
   nav();sessions?.postMessage('profile-changed')
   if(dialog.open){dialog.close();$('#accountPanel')?.close()}
   toast('Profile saved to Pilot')
  }catch(error){
   if(!live())return
   if(['session_required','account_changed','account_consent_required'].includes(error.message)){
    setAccount(null);$('#accountPanel')?.close();toast('Account changed. Reopen your profile.');return
   }
   if(error.message==='profile_conflict'){
    try{
     const latest=verified(await webAPI('account'))
     if(!live())return
     if(latest.id!==owner.id||!latest.profile)throw Error()
     owner.profile=latest.profile;nav();conflict(latest.profile);lock(false)
    }catch{notice.textContent='Could not verify this account. Close and reopen your profile.';return}
   }else if(error.message==='rate_limited'){notice.textContent=apiMessage(error);lock(false)}
   else{notice.textContent='Save unconfirmed. Reopen your account to check the current profile before retrying.';return}
  }
 }
 paint();dialog.showModal();field.focus()
}
window.addEventListener('storage',e=>{
 if(e.key===profileKey||e.key===null){localProfile=readLocalProfile();if(!identity)nav()}
})
let restoringProfile=false
async function refreshProfile(){
 if(!hosted||restoringProfile||document.hidden||document.querySelector('dialog[open]')||$('#entry'))return
 const prior=identity
 if(!prior){try{if(sessionStorage.getItem('pilotCheckSession')!=='1')return}catch{return}}
 restoringProfile=true
 try{
  const a=verified(await webAPI('account'))
  if(identity!==prior||document.querySelector('dialog[open]'))return
  if(prior&&a.id!==prior.id){setAccount(null);return}
  if(!prior||prior.profile?.revision!==a.profile?.revision||prior.consentRequired!==a.consentRequired||a.login!==prior.login)setAccount(a)
 }catch(e){if(identity===prior&&e.message==='session_required'){setAccount(null);$('#accountPanel')?.close()}}
 finally{restoringProfile=false}
}
window.addEventListener('focus',refreshProfile)
document.addEventListener('visibilitychange',refreshProfile)

