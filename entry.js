'use strict'

const airplane=new Path2D(bankingPath)
// Mask only the two wing roots, keeping the nose, fuselage and tail together.
const leftWing=new Path2D('M41 47L54 32 54 0 0 0 0 47Z')
const rightWing=new Path2D('M52 58L67 45 100 45 100 100 52 100Z')
const fuselage=new Path2D()
fuselage.rect(0,0,100,100)
fuselage.addPath(leftWing)
fuselage.addPath(rightWing)
const sections=[leftWing,fuselage,rightWing]
const clamp01 = x => Math.min(1,Math.max(0,x))
function ease(x){
  x=clamp01(x)
  return x*x*(3-2*x)
}
function drawPilot(ctx,cx,cy,unit,time,dial){
  const dark=!db.light
  const color=dark?'176,180,188':'104,104,101'
  ctx.save()
  ctx.translate(cx,cy)
  ctx.scale(unit,unit)
  ctx.globalAlpha=(1-ease((time-80)/680))*.92
  ctx.strokeStyle='rgba('+color+',0.25)'
  ctx.lineWidth=.85/unit
  const radius=dial/(2.12*unit)
  ctx.beginPath()
  ctx.arc(0,0,radius,0,Math.PI*2)
  ctx.stroke()
  for(let i=0;i<120;i++){
    ctx.rotate(Math.PI/60)
    const major=i%10===0
    ctx.strokeStyle='rgba('+color+','+(major?.72:.28)+')'
    ctx.beginPath()
    ctx.moveTo(radius-4/unit,0)
    ctx.lineTo(radius-(major?14:7)/unit,0)
    ctx.stroke()
  }
  ctx.globalAlpha=1
  // Split along the flight axis. Clip each moving slice to the source path,
  // then paint the entire path once at rest to eliminate seams.
  const ink=dark?'#f3f4f5':'#212220'
  ctx.translate(-50,-50)
  if(time<980){

    for(const i of [0,2,1]){
      const side=i-1
      const p=ease((time-[185,60,270][i])/710),loose=1-p
      ctx.save()
      ctx.globalAlpha=ease((time-[185,60,270][i])/240)
      ctx.translate(50+loose*(side*12-5),50+loose*(side*12+5))
      ctx.rotate(loose*(side*.19-.10))
      ctx.transform(1-.14*loose,.08*loose,.08*loose,1-.14*loose,0,0)
      ctx.translate(-50,-50)
      for(let z=5;z>=0;z--){
        ctx.save()
        ctx.translate(0,z*loose)
        ctx.clip(sections[i],'evenodd')
        ctx.fillStyle=z?(dark?'#71747a':'#989897'):ink
        ctx.fill(airplane,'evenodd')
        ctx.restore()
      }
      ctx.restore()
    }
  }else{
    ctx.fillStyle=ink
    ctx.fill(airplane,'evenodd')
  }
  ctx.restore()
}

function startEntry(afterReveal){
  if($('#entry'))return
  if(reduced.matches||db.paused){afterReveal?.();return}
  const stage=document.createElement('div')
  stage.id='entry'
  stage.className='running'
  stage.setAttribute('role','region')
  stage.setAttribute('aria-label','Open Pilot')
  stage.innerHTML=`<div class="backdrop"></div><div class="lockup"><div id="dial"></div>
    <h1>Pilot</h1></div>
    <canvas aria-hidden="true"></canvas>
    <button class="skip">Skip intro <kbd>Esc</kbd></button>`
  body.append(stage)
  const get=s=>stage.querySelector(s)
  const canvas=get('canvas'),ctx=canvas.getContext('2d')
  const shell=$('#shell'),heading=$('.hero h1'),mark=$('.art svg')
  shell.inert=rail.inert=true
  let frame,begin=null,ended=false,unlocked=false,layout
  const animations=[]
  const failsafe=setTimeout(()=>finish(),3300)
  function animate(el,frames,delay,duration){
    if(!el?.animate)return
    animations.push(el.animate(frames,{delay,duration,easing:'cubic-bezier(.22,.72,.21,1)',fill:'both'}))
  }
  function paint(){
    const r=get('#dial').getBoundingClientRect()
    const dest=mark.getBoundingClientRect()
    const ratio=Math.min(devicePixelRatio,2)
    canvas.width=innerWidth*ratio
    canvas.height=innerHeight*ratio
    ctx.setTransform(ratio,0,0,ratio,0,0)
    layout={x:r.x+r.width/2,y:r.y+r.height/2,unit:r.width/135,dial:r.width,
      endX:dest.x+dest.width/2,endY:dest.y+dest.height/2,endUnit:Math.min(dest.width,dest.height)/100}
    drawPilot(ctx,layout.x,layout.y,layout.unit,0,layout.dial)
  }
  function unlock(){
    shell.inert=false
    rail.inert=mq.matches?!body.classList.contains('open'):body.classList.contains('closed')
    unlocked=true
  }
  function finish(focus=true){
    if(ended)return
    ended=true
    clearTimeout(failsafe)
    cancelAnimationFrame(frame)
    for(const animation of animations)animation.cancel()
    if(heading)heading.style.clipPath=''
    get('.caret')?.remove()
    stage.remove()
    if(!unlocked)unlock()
    window.removeEventListener('resize',resize)
    reduced.removeEventListener('change',motion)
    document.removeEventListener('keydown',key,true)
    document.removeEventListener('pointerdown',interact,true)
    document.removeEventListener('focusin',interact,true)
    clearInterval(rotation)
    rotation=setInterval(roll,cycleMs)
    if(focus){main.focus({preventScroll:true});afterReveal?.()}
  }
  function resize(){finish()}
  function motion(){if(reduced.matches)finish()}
  function key(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish()}
    else if(e.key==='Tab'&&document.activeElement!==get('.skip')&&!unlocked){e.preventDefault();get('.skip').focus()}
    else if(e.key==='Tab'&&document.activeElement===get('.skip'))finish()
    else if(e.altKey&&['j','k'].includes(e.key.toLowerCase()))finish(false)
  }
  function interact(e){if(unlocked&&!stage.contains(e.target))finish(false)}
  function play(){
    begin=performance.now()
    animate(get('.lockup'),[{opacity:1},{opacity:0}],350,320)
    animate(get('.backdrop'),[{opacity:1},{opacity:0}],720,630)
    animate(rail,[{opacity:0,translate:'-25px'},{opacity:1,translate:'0'}],820,630)
    animate($('header'),[{opacity:0},{opacity:1}],930,490)
    animate($('.art canvas'),[{opacity:0,scale:'.6 1'},{opacity:1,scale:'1 1'}],1030,950)
    animate(mark,[{opacity:0},{opacity:1}],1420,100)
    animate(canvas,[{opacity:1},{opacity:0}],1430,100)
    for(const [i,s] of ['.composer','.flightNotice','.chips'].entries()){
      animate($(s),[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0'}],1480+i*125,510)
    }
    animate($('footer'),[{opacity:0},{opacity:1}],2250,240)
    // Measure actual glyph boundaries once, including the mobile two-line layout.
    const range=document.createRange(),glyphs=[]
    for(const node of [heading.firstChild,$('#word span').firstChild]){
      for(let i=0;i<node.length;i++){
        range.setStart(node,i);range.setEnd(node,i+1)
        glyphs.push(range.getBoundingClientRect())
      }
    }
    const box=heading.getBoundingClientRect()
    const caret=document.createElement('div')
    caret.className='caret'
    caret.style.cssText='position:fixed;width:2px;background:var(--ink);border-radius:2px'
    stage.append(caret)
    let count=-1
    function tick(now){
      if(ended)return
      const time=now-begin
      const travel=ease((time-710)/730)
      const {x,y,unit,dial,endX,endY,endUnit}=layout
      if(time<1540)ctx.clearRect(0,0,innerWidth,innerHeight)
      if(time<1540)drawPilot(ctx,x+(endX-x)*travel,y+(endY-y)*travel,unit+(endUnit-unit)*travel,time,dial)
      const n=Math.min(glyphs.length,Math.max(0,Math.floor((time-1130)/42)))
      if(n!==count){
        count=n
        const g=glyphs[Math.max(0,n-1)]
        const right=g.right-box.left+1
        const top=g.top-box.top
        const line=top>box.height*.4?box.height/2:0
        const bottom=line||glyphs.at(-1).top-g.top<g.height*.6?box.height:box.height/2
        heading.style.clipPath=n===0?'inset(100%)':n===glyphs.length?'none':
          `polygon(0 0,100% 0,100% ${line}px,${right}px ${line}px,${right}px ${bottom}px,0 ${bottom}px)`
        caret.style.left=(n?g.right+2:g.left)+'px'
        caret.style.top=(g.top+g.height*.12)+'px'
        caret.style.height=g.height*.76+'px'
      }
      caret.style.opacity=ease((time-1020)/120)*(1-ease((time-2210)/200))
      if(time>=990&&!unlocked)unlock()
      if(time>=2510)finish()
      else frame=requestAnimationFrame(now=>{try{tick(now)}catch{finish()}})
    }
    tick(begin)
  }
  get('.skip').onclick=()=>finish()
  try{paint()}catch{finish();return}
  window.addEventListener('resize',resize)
  reduced.addEventListener('change',motion)
  document.addEventListener('keydown',key,true)
  document.addEventListener('focusin',interact,true)
  document.addEventListener('pointerdown',interact,true)
  try{play()}catch{finish()}
}

if(loginReturn()){}else if(returnStatus){
 history.replaceState(null,'',location.pathname)
 openAccount(['complete','invalid','denied','failed','not_allowed'].includes(returnStatus)?returnStatus:'invalid')
}else if(view==='New chat')startEntry(showStartupUpdates)
else if(!Object.hasOwn(infoPages,view))showStartupUpdates()

if(hosted&&!returnStatus)window.addEventListener('pageshow',()=>setTimeout(refreshProfile,2800),{once:true})

