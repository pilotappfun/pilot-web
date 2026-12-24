'use strict'
// AudioContext supplies mono PCM at 16 kHz. The worklet never outputs audio.
class PilotCapture extends AudioWorkletProcessor {
 constructor(){
  super()
  this.samples=new Int16Array(320000)
  this.used=0
  this.port.onmessage=()=>this.finish()
 }
 finish(){
  if(!this.samples)return
  const data=this.samples.slice(0,this.used)
  this.samples=null
  this.port.postMessage(data,[data.buffer])
 }
 process(inputs){
  if(!this.samples)return false
  const input=inputs[0]?.[0]
  if(input)for(const value of input){
   this.samples[this.used++]=Math.round(Math.max(-1,Math.min(1,value))*(value<0?32768:32767))
   if(this.used===320000){this.finish();return false}
  }
  return true
 }
}
registerProcessor('pilot-capture',PilotCapture)

