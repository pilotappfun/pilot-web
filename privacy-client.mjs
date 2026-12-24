// Browser integration module. Import from the website origin. No session storage or credential management.
export function mountPrivacy(root,{account,api,activeId,signedOut,onAccepted}){
 const id=account.id;
 if(!Number.isSafeInteger(id)||id<=0||account.policy!=='pilot-library-v1'||typeof account.consentRequired!=='boolean')throw Error('Unsupported account service');
 const live=()=>root.isConnected&&id===activeId()&&!closed;
 let generation=0,closed=false;
 const clear=()=>{generation++;root.replaceChildren()};
 function element(tag,text){
   const el=document.createElement(tag);el.textContent=text;root.append(el);return el
 }
 function button(text,fn){
   const b=element('button',text);b.type='button';b.onclick=()=>{if(live()&&!b.disabled)fn()};return b
 }
 function dispose(){closed=true;clear()}
 async function run(op,data,next){
   if(!live())return;
   clear();const here=generation;
   const status=element('p','Checking your account…');status.setAttribute('role','status');
   try{
     const result=await api('account/'+op,data,'account-'+op);
     if(op==='delete'&&result.deleted===true&&result.allSessionsRevoked===true){
       if(activeId()===id)signedOut();dispose();return
     }
     if(!live()||generation!==here)return;
     clear();next(result);
   }catch(e){
     if(!live()||generation!==here)return;
     clear();
     const reason=({review_required:'Review expired. Start again.',recent_login_required:'Sign out and sign in again to continue.',
       revision_conflict:'The shared library changed. Review the new revision.',capacity_reached:'Registration is full.',
       registration_paused:'Registration is paused.',rate_limited:'Please wait before retrying.',session_required:'Your session expired.'})[e.message];
     element('p',reason||'Could not confirm the result. Reopen Account to check before retrying.').setAttribute('role','alert');
     if(op==='review'||op==='export')button('Back',home);
   }
 }
 function save(data){
   if(data.id!==id||data.format!=='pilot-account-v1'||!data.library)throw Error('invalid_export');
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
   try{
     const link=document.createElement('a');link.href=url;link.download='pilot-account.json';root.append(link);link.click();link.remove();
   }finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
   element('p','Download requested. Check your browser downloads and keep the file private.');button('Back',home)
 }
 function review(action){
   return run('review',{action},r=>{
     if(r.id!==id||r.action!==action||!r.challenge||!Number.isSafeInteger(r.revision)||!Number.isFinite(r.expiresAt))throw Error('invalid_review');
     element('h3',action==='delete'?'Delete shared account':'Export private data');
     element('p',r.summary);element('p','@'+r.login+' · Revision '+r.revision+' · '+r.pinCount+' pins · '+r.noteLength+' note characters');
     const required=action.toUpperCase()+' '+id;
     const label=element('label','Type '+required+' before '+new Date(r.expiresAt).toLocaleTimeString()+' to confirm.');
     const field=document.createElement('input');field.autocomplete='off';label.append(field);
     button('Cancel',home);
     const ok=button(action==='delete'?'Permanently delete shared account':'Download private JSON',()=>{
       if(Date.now()>=r.expiresAt){home();element('p','Review expired. Start again.');return}
       if(field.value===required)run(action,{revision:r.revision,challenge:r.challenge,confirm:field.value},action==='export'?save:()=>{throw Error('unconfirmed')});
     });
     ok.disabled=true;field.oninput=()=>{ok.disabled=field.value!==required};field.focus()
   })
 }
 function home(){
   clear();
   element('h3','Account privacy · @'+account.login+' · '+id);
   if(account.consentRequired){
     element('p',account.disclosure);
     if(account.creationPaused)element('p','Registration is paused.');
     else button('Agree and create account',()=>run('consent',{accept:true,policy:account.policy},result=>{
       if(result.consentRequired!==false)throw Error('consent_unconfirmed');
       onAccepted();
     }));
     element('p','You can decline by signing out.');return
   }
   element('p','Export and deletion require a sign-in within the last five minutes.');
   button('Review export',()=>review('export'));button('Review deletion',()=>review('delete'))
 }
 home();return dispose;
}