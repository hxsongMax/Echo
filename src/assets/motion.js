// Animate only the elements that change. Fixed controls and the photo stage stay put.
const easeOut='cubic-bezier(.2,.78,.2,1)'
const tabPages=['home','calendar','stats']
function pageMotion(prev,next){
 main.getAnimations?.().forEach(a=>a.cancel())
 if(!prev||prev===next||quietMotion.matches)return
 const a=tabPages.indexOf(prev),b=tabPages.indexOf(next),between=a>=0&&b>=0
 const distance=between?Math.min(17,innerWidth*.026)*Math.sign(b-a):b>=0?-9:11
 main.animate?.([{opacity:.58},{opacity:1}],{duration:155,easing:'ease-out'})
 for(let el of main.children){
  if(el.matches('.fixed,.stage,.cropStage,[hidden]'))continue
  if(el.offsetTop>innerHeight+110)break
  el.animate?.([{transform:'translate3d('+distance+'px,0,0)'},{transform:'none'}],
   {duration:between?255:290,easing:easeOut})
 }
}

function initDock(){
 nav.innerHTML='<div class="dock"><i class="lens" aria-hidden="true"></i>'+
  ['今日','日历','我的'].map((n,i)=>btn(icon(['today','cal','person'][i],23)+n,'go('+i+')')).join('')+
  '</div>'+btn(icon('plus',30),'edit()','fab')
 nav.lastChild.setAttribute('aria-label','记录学习')
 const dock=nav.firstChild,lens=dock.firstChild
 let touch=null
 dock.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  const rect=dock.getBoundingClientRect()
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,start:rect.left+6,unit:(rect.width-12)/3,index:tab}
 }
 dock.onpointermove=e=>{
  if(!touch||e.pointerId!==touch.id)return
  if(!touch.drag){
   const dx=Math.abs(e.clientX-touch.x)
   if(dx<6||dx<Math.abs(e.clientY-touch.y))return
   dock.setPointerCapture(e.pointerId)
   touch.drag=true
   lens.getAnimations?.().forEach(a=>a.cancel())
   dock.classList.add('dragging')
  }
  let x=Math.max(0,Math.min(2,(e.clientX-touch.start)/touch.unit-.5))
  const index=Math.round(x)
  if(index!==touch.index){
   touch.index=index;pulse()
   dock.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',index===i))
  }
  if(quietMotion.matches)x=index
  lens.style.transform='translateX('+x*100+'%) scale('+(quietMotion.matches?1:1+.36*Math.abs(x-index))+',.96)'
 }
 function end(e){
  if(e.type==='lostpointercapture'&&e.target!==dock)return
  if(!touch||e.pointerId!==touch.id)return
  let drag=touch
  touch=null
  if(!drag.drag)return
  dock.classList.remove('dragging')
  const to=e.type==='pointerup'?drag.index:tab
  if(to!==tab)go(to)
  else updateDock()
 }
 dock.onpointerup=dock.onpointercancel=dock.onlostpointercapture=end
}
function updateDock(){
 if(!nav.children.length)initDock()
 const lens=nav.querySelector('.lens'),from=Number(nav.dataset.tab)
 const active=Number.isFinite(from)&&!nav.hidden
 const snap=!!lens.style.transform
 if(active&&(snap||from!==tab)){
  const start=getComputedStyle(lens).transform
  lens.getAnimations?.().forEach(a=>a.cancel())
  if(!quietMotion.matches){
   const sign=Math.sign(tab-from)
   lens.animate?.([
    {transform:start},
    {offset:.43,transform:'translateX('+(tab*100-sign*12)+'%) scale(1.14,.91)'},
    {offset:.72,transform:'translateX('+(tab*100+sign*2)+'%) scale(.957,1.035)'},
    {transform:'translateX('+tab*100+'%) scale(1)'}
   ],{duration:snap?260:390,easing:'cubic-bezier(.32,.64,.38,1)'})
  }
 }
 lens.style.transform=''
 nav.dataset.tab=tab
 nav.style.setProperty('--tab',tab)
 nav.querySelectorAll('.dock button').forEach((b,i)=>{
  b.classList.toggle('active',tab===i);b.setAttribute('aria-pressed',String(tab===i))
  if(active&&from!==tab&&tab===i&&!quietMotion.matches)b.querySelector('svg').animate?.(
   [{transform:'scale(.9)'},{transform:'translateY(-2px) scale(1.12)'},{transform:'none'}],
   {duration:300,easing:easeOut})
 })
}

let previousProgress,progressFrame
function animateProgress(d,done,total){
 cancelAnimationFrame(progressFrame)
 let last=previousProgress
 const ratio=total?done/total:0,now={d,done,total,ratio}
 previousProgress=now
 if(!total||quietMotion.matches||!last||last.d!==d)return
 if(last.total===total&&last.done===done&&last.ratio===ratio)return
 const arc=$('.arc .ink'),num=$('[data-percent]'),label=$('.status')
 const from=last.ratio,to=Math.floor(100*ratio),time=performance.now()
 label.animate?.([{opacity:.44,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260,easing:easeOut})
 if(from===ratio)return
 const write=x=>{
  const offset=100*(1-x)
  arc.setAttribute('stroke-dashoffset',offset)
  arc.setAttribute('opacity',x?1:0)
  num.textContent=(x===ratio?to:Math.min(99,Math.floor(x*100)))+'%'
  now.ratio=x
 }
 write(from)
 function paint(t){
  if(!arc.isConnected)return
  const f=Math.max(0,Math.min(1,(t-time)/560))
  write(f===1?ratio:ratio+(from-ratio)*(1-f)**3)
  if(f<1)progressFrame=requestAnimationFrame(paint)
 }
 progressFrame=requestAnimationFrame(paint)
}
function checkOrigin(id){
 if(quietMotion.matches||page||tab)return null
 const el=main.querySelector('.study:not(.checked)[data-review="'+id+'"]')
 if(!el)return null
 const rect=el.getBoundingClientRect()
 if(rect.bottom<0||rect.top>=innerHeight-86)return null
 return {rect,copy:el.cloneNode(true)}
}
function checkFeedback(id,origin){
 if(quietMotion.matches)return
 const tick=main.querySelector('.checked[data-review="'+id+'"] .circle span')
 if(tick)tick.classList.add('bounce')
 if(!origin)return
 const {rect,copy}=origin
 copy.classList.add('leaving','checked')
 copy.setAttribute('aria-hidden','true')
 copy.inert=true
 copy.querySelector('.circle span').innerHTML=icon('tick',17)
 Object.assign(copy.style,{left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px'})
 document.body.appendChild(copy)
 setTimeout(()=>copy.remove(),460)
}
let partyTimer,celebrated=''
function clearFeedback(){
 clearTimeout(partyTimer);$('#celebration')?.remove()
}
function celebrate(d){
 clearFeedback()
 celebrated=d
 const ring=$('.halo'),rect=ring?.getBoundingClientRect()
 const visible=rect&&rect.top>=0&&rect.bottom<=innerHeight-72
 const seal=document.createElement('div')
 seal.id='celebration'
 seal.setAttribute('role','status')
 const line=completionMessage(d,new Date().getHours())
 if(visible&&!quietMotion.matches){
  seal.className='ringSeal'
  const water=$('.scene')
  if(water){
   const beam=document.createElement('div');beam.className='firstLight'
   water.append(beam);setTimeout(()=>beam.remove(),2100)
  }
  seal.innerHTML='<span>'+icon('tick',38)+'</span><i></i><i></i><i></i><i></i>'
  seal.setAttribute('aria-label',line)
  ring.appendChild(seal)
 }else{
  seal.className='doneBanner'
  seal.innerHTML=icon('check',21)+line
  if(visible)seal.classList.add('srOnly')
  document.body.appendChild(seal)
 }
 partyTimer=setTimeout(clearFeedback,visible?1950:2220)
}


// Keep the photo stage, form controls and horizontal lists in charge of their gestures.
let swipeEdge
main.addEventListener('touchstart',e=>{
 const p=e.touches[0]
 swipeEdge=page&&page!=='welcome'&&page!=='viewer'&&page!=='crop'&&modal.hidden&&!picker&&
  p.clientX<30&&e.touches.length===1&&!e.target.closest('input,textarea,.subjects,.stage,.gallery,.dates')?
  {x:p.clientX,y:p.clientY,page,time:performance.now()}:null
},{passive:true})
main.addEventListener('touchmove',e=>{
 if(!swipeEdge)return
 const p=e.touches[0],dx=p.clientX-swipeEdge.x
 if(e.touches.length!==1||Math.abs(p.clientY-swipeEdge.y)>36||dx< -6)swipeEdge=null
 main.style.setProperty('--pull',(swipeEdge?Math.min(1,Math.max(0,dx/88)):0))
},{passive:true})
function endSwipe(e){
 const s=swipeEdge
 swipeEdge=null;main.style.removeProperty('--pull')
 if(s&&s.page===page&&e.type==='touchend'&&performance.now()-s.time<930&&
  e.changedTouches[0].clientX-s.x>74&&modal.hidden&&!picker){
  pulse();back()
 }
}
main.addEventListener('touchend',endSwipe)
main.addEventListener('touchcancel',endSwipe)
