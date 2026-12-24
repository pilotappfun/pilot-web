// Browser module for the reviewed website origin only. No provider credentials, storage or autonomous tools.
export const aiNotice='Send shares your message and up to five recent exchanges with Pilot and OpenAI. No automatic library or screen access. Never enter secrets. Provider retention may apply.';
export const clipNotice='Share this recording with Pilot and OpenAI for transcription? The returned text is an editable draft. Audio is not submitted to chat.';
export const messages={
 offline:'AI is unavailable in this preview.',signed_out:'Sign in to Pilot first.',account_changed:'Account changed. Reconnect.',
 session_required:'Session expired. Sign in again.',account_consent_required:'Review Account privacy first.',
 model_disabled:'The Pilot operator has turned AI off.',provider_unconfigured:'The server has no AI provider configured.',
 model_not_enabled:'AI is not enabled for this account.',provider_access:'The operator needs to check model access.',
 provider_limit:'The provider reached a usage or billing limit.',limit:'Pilot usage limit reached. Try later.',
 busy:'Another request is running.',consent_required:'Review sharing first.',invalid_request:'Check your message or audio format.',
 context_too_large:'Clear the conversation or shorten the message.',too_large:'The request is too large.',
 model_declined:'The model declined this request.',invalid_response:'The model returned an incomplete response.',
 provider_rejected:'The provider rejected this input.',timeout:'The request timed out. Check before retrying.',
 cancelled:'Stopped. An already submitted request may still count.',unavailable:'AI service unavailable. Reconnect later.',
 provider_unavailable:'OpenAI is unavailable.',not_enabled:'Enable AI before sending.',possible_secret:'Remove possible secrets before sending.'
};
const fail=code=>{throw Error(code)};
export function pilotAI({origin,activeId}){
 let bound=0,enabled=false,pending=null,history=[];
 function stop(){const old=pending;pending=null;old?.abort()}
 function disconnect(){stop();history=[];bound=0;enabled=false}
 function clear(){stop();history=[]}
 function check(){
   if(location.protocol!=='https:'||location.origin!==origin||window.top!==window)fail('offline');
   const id=activeId();
   if(!Number.isSafeInteger(id)||id<=0){disconnect();fail('signed_out')}
   if(bound&&bound!==id){disconnect();fail('account_changed')}
   if(pending)fail('busy');
   return id
 }
 async function call(route,data,consent){
   const id=check();
   if(route!=='ready'&&!enabled)fail('not_enabled');
   const controller=pending=new AbortController();
   let expired=false;
   const timer=setTimeout(()=>{expired=true;controller.abort()},32000);
   try{
     const headers={'Content-Type':route==='transcribe'?'audio/wav':'application/json','X-Pilot-Web':'1','X-Pilot-Account':String(id)};
     if(consent)headers['X-Pilot-Consent']=consent;
     const response=await fetch('/web/v1/'+route,{credentials:'same-origin',mode:'same-origin',cache:'no-store',
       redirect:'error',method:'POST',headers,body:route==='transcribe'?data:JSON.stringify(data),signal:controller.signal});
     const d=await response.json();
     if(controller.signal.aborted||controller!==pending)fail('cancelled');
     if(id!==activeId())fail('account_changed');
     if(!response.ok)fail(Object.hasOwn(messages,d.error)?d.error:'unavailable');
     if(route==='ready'){
       if(!d.ready||d.mode!=='answers'||d.model!=='gpt-5.4-mini'||d.voice!=='gpt-transcribe')fail('invalid_response');
       bound=id;enabled=true;return d
     }
     if(route==='transcribe'){if(typeof d.text!=='string'||!d.text.trim())fail('invalid_response');return d.text}
     if(d.action!=='answer'||typeof d.arg!=='string'||!d.arg.trim())fail('invalid_response');
     history=[...data.messages,{role:'assistant',content:d.arg}].slice(-10);
     return d.arg
   }catch(e){
     if(controller!==pending)fail('cancelled');
     disconnect();
     fail(expired?'timeout':Object.hasOwn(messages,e.message)?e.message:'unavailable')
   }finally{clearTimeout(timer);if(controller===pending)pending=null}
 }
 return {
   enable(approved){if(approved!==true)fail('consent_required');return call('ready',{})},
   send(text,approved){
     if(approved!==true)fail('consent_required');
     if(typeof text!=='string'||!text.trim())fail('invalid_request');
     if(/(?:sk-[a-zA-Z0-9_-]{12,}|-----BEGIN .*PRIVATE KEY-----|(?:seed phrase|recovery phrase|password)\s*[:=])/i.test(text))fail('possible_secret');
     return call('step',{messages:[...history,{role:'user',content:text.trim()}]},'chat')
   },
   transcribe(wav,approved){
     if(approved!==true)fail('consent_required');
     if(!(wav instanceof Blob)||wav.type!=='audio/wav'||wav.size<6444||wav.size>640044)fail('invalid_request');
     return call('transcribe',wav,'voice')
   },
   stop,clear,disconnect,get enabled(){return enabled&&bound===activeId()},get pending(){return !!pending}
 }
}