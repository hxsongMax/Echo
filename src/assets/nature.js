// The lake is painted in a 360 × 180 space. Relief, shore and reflections
// are baked once; the small moving layer never reads pixels back from the GPU.
const valleyColors=[
 // zenith, mist, crags, evergreens, treetops, lake, bloom
 ['#90cdf7','#ffebdd','#718dc3','#326a7b','#88bb91','#89c9d8','#ffb4bc'],
 ['#66bdf1','#fff8dd','#518fbd','#126476','#47aaa3','#57bbcd','#bbd985'],
 ['#8cbcef','#ffe2b5','#887eaa','#675475','#c36e48','#79aacb','#ffaf4d'],
 ['#83b8f1','#fdf1e7','#7699ce','#274875','#618fc7','#71acdf','#e8f7ff']
]
const termMotif={
 立春:'buds',雨水:'rain',惊蛰:'rain',春分:'swifts',清明:'rain',谷雨:'rain',
 立夏:'swifts',小满:'green',芒种:'grain',夏至:'sun',小暑:'sun',大暑:'sun',
 立秋:'grain',处暑:'swifts',白露:'mist',秋分:'leaves',寒露:'mist',霜降:'frost',
 立冬:'frost',小雪:'snow',大雪:'snow',冬至:'gold',小寒:'snow',大寒:'frost'
}
function lakeLight(hour){
 return hour<5||hour>=19?'stars':hour<9?'rise':hour>=17?'sunset':'day'
}
function valleyState(day,hour,dark,complete){
 const term=solarTerm(day),festival=holiday(day),month=+day.slice(5,7)
 let season=term?Math.floor(Object.keys(termMotif).indexOf(term)/6):Math.floor((month+10)%12/3)
 const light=lakeLight(hour),night=light==='stars',dawn=light==='rise',twilight=light==='sunset'
 const motif=termMotif[term],moon=festival==='中秋节',yule=['圣诞节','平安夜'].includes(festival)
 const newYear=['跨年夜','元旦','除夕','春节'].includes(festival)
 const lantern=['春节','除夕','元宵节','小年','中秋节'].includes(festival)
 const sky=night?['#10204c','#34548e','#d597a9']:twilight?['#777eca','#f7a69b','#ffdb9a']:dawn?['#90b8ee','#fbe3d9','#ffcb96']:[valleyColors[season][0],'#cbeafa',valleyColors[season][1]]
 return {season,night,dawn,twilight,motif,moon,yule,newYear,lantern,dark,complete,sky,
  hours:hour,colors:valleyColors[season],sunX:moon?193:201,sunY:moon?69:twilight||dawn?100:night?67:motif==='sun'?48:motif==='gold'?97:81}
}
function lakeArt(ctx,v){
 const {season,night,dawn,twilight,motif,moon,yule,newYear,lantern,dark,complete,sky,colors,sunX:X,sunY:Y}=v
 const tau=2*Math.PI,sin=Math.sin,cos=Math.cos
 let seed=7019
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function fade(g,...colors){colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
 function grad(a,b,...cols){return fade(ctx.createLinearGradient(0,a,0,b),...cols)}
 function fill(p,color){ctx.fillStyle=color;ctx.fill(new Path2D(p))}
 function line(x,y,a,b,w,col){
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function ellipse(x,y,a,b,color,r=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,r,0,tau);ctx.fill()
 }
 function glow(x,y,r,col){
  ellipse(x,y,r,r,fade(ctx.createRadialGradient(x,y,0,x,y,r),col,col.slice(0,7)+'55',col.slice(0,7)+'00'))
 }
 const ink=night?'#122647':colors[3],gold=night?'#ffe1ab':'#fff8d0'
 const ice=season===3||motif==='frost',rain=motif==='rain'
 ctx.lineCap=ctx.lineJoin='round'
 ctx.fillStyle=grad(0,135,...sky);ctx.fillRect(0,0,360,180)
 if(night){
  fill('M0 5Q105 -19 162 27T360 17V0H255Q196 50 144 14T0 0Z',grad(0,51,'#68ffed02','#7af2e429','#64fcdb02'))
  for(let j=0;j<100;j++)ellipse(random()*360,random()*90,.21+random()*.44,.52,'#fcfaff8a')
 }else{
  for(let j=0;j<22;j++){
   let x=random()*360,y=random()*94
   ellipse(x,y,8+random()*41,.15+random()*.8,'#fffdf043',-.018)
  }
 }
 glow(X,Y,night?77:94,night?'#8acfff73':'#fff0aade')
 if(motif==='gold'||motif==='sun'){
  ctx.beginPath();ctx.arc(X,Y,27,0,tau);ctx.lineWidth=.7;ctx.strokeStyle='#fff7cc7c';ctx.stroke()
 }
 const radius=moon?19:motif==='sun'?15:night?10:13
 glow(X,Y,28,night?'#a7edffaf':'#ffecafa6')
 ellipse(X,Y,radius,radius,night||moon?'#fff9ec':'#fffef4')
 if(night&&!moon)ellipse(X+3,Y-2,8,8,'#9ad1eb68')
 if(moon)for(let i=0;i<11;i++)ellipse(X+sin(i)*12,Y+cos(i*3.1)*10,1+random()*3,1+random()*2,'#dbaf6f26')
 // Broken contours with warm illuminated snow and cold lee faces.
 function ridge(points,top,bottom,jitter,highlight){
  let path='M0 146',dots=[]
  for(let i=0;i<points.length-1;i++){
   let [a,b]=points[i],[x,y]=points[i+1],d=0
   for(let u=a;u<x;u+=1.2){
    d=.67*d+(random()-.5)*jitter
    let z=b+(y-b)*(u-a)/(x-a)+d
    path+='L'+u+' '+z;dots.push([u,z])
   }
  }
  const shape=new Path2D(path+'L361 146Z')
  ctx.fillStyle=grad(68,143,top,bottom);ctx.fill(shape)
  if(!highlight)return
  ctx.save();ctx.clip(shape)
  points.forEach(([x,y],i)=>{
   if(!i||!points[i+1]||points[i-1][1]<y||points[i+1][1]<y)return
   const l=x<X?-1:1,p=(a,b)=>(x+l*a)+' '+(y+b)
   fill('M'+p(1,-5)+'L'+p(-56,31)+' '+p(-43,29)+' '+p(-24,19)+' '+p(-27,28)+' '+p(-12,15)+' '+p(-15,23)+' '+p(-5,12)+' '+p(-6,8)+' '+p(-1,6)+'Z',
    grad(y,y+32,night?'#a5d0fa':dawn||twilight?'#fff0c8':'#ffffff',night?'#8cdfff00':'#effaff33'))
   fill('M'+p(0,0)+'L'+p(4,11)+' '+p(10,18)+' '+p(9,14)+' '+p(22,26)+' '+p(19,19)+' '+p(38,24)+'Z',night?'#a1b8ff46':'#f8fdff60')
  })
  for(let [x,y] of dots)if(random()<.46)line(x,y,x+(x<X?1:-1)*random()*11,y+random()*13,.3,night?'#e5ffff33':'#ffffff4e')
  ctx.restore()
 }
 ridge([[0,81],[49,68],[72,92],[94,78],[158,110],[182,96],[213,118],[240,84],[248,89],[268,66],[298,91],[347,52],[362,65]],night?'#3c5786':'#769ace',night?'#cfbec9':'#fff3df',1.7,true)
 ridge([[0,75],[35,89],[50,81],[64,98],[90,85],[123,115],[143,107],[163,121],[180,112],[207,129],[228,113],[238,115],[255,95],[261,98],[286,76],[296,88],[310,96],[338,74],[362,65]],night?'#213a70':colors[2],night?'#86a2c6':'#d6ecfa',2.35,true)
 ridge([[0,91],[49,111],[71,109],[107,125],[136,126],[162,137],[186,135],[219,139],[251,128],[280,113],[294,114],[312,104],[324,107],[362,81]],ink,night?'#5a87ab':'#a5c8d8',1.6)
 ctx.fillStyle=grad(114,145,'#ffffff00',night?'#ceeaff66':motif==='mist'?'#fffdfdf7':'#fffdfdc0')
 ctx.fillRect(0,114,360,31)
 // A vertically compressed reflection of this landscape, with a graded water wash.
 const b=document.createElement('canvas')
 b.width=ctx.canvas.width;b.height=ctx.canvas.height
 b.getContext('2d').drawImage(ctx.canvas,0,0)
 ctx.save();ctx.translate(0,145);ctx.scale(1,.51)
 // Reflect the ridges in thin rippled bands so the moon does not repeat as a second disc.
 for(let j=0;j<70;j+=2){
  ctx.drawImage(b,0,b.height*(143-j)/180,b.width,b.height*2/180,-3+2.8*sin(j*17),j,366,2.2)
 }
 ctx.restore()
 ctx.fillStyle=grad(145,180,night?'#547aaa93':'#c6e8ff9a',night?'#15305bdb':colors[5]+'d9')
 ctx.fillRect(0,145,360,35)
 ctx.fillStyle=fade(ctx.createLinearGradient(X-38,0,X+38,0),'#ffdeb400',night?'#fcdeb282':'#fff3bdad','#ffdeb400')
 ctx.fillRect(X-38,145,76,35)
 function fir(x,y,k,lit=false){
  line(x,y,x,y-k,k*.04,ink)
  for(let j=1;j<=6;j++){
   const u=y-k+k*j*.137,a=k*(.019+.032*j)
   fill('M'+(x-a)+' '+u+'l'+a+' '+(-k*.29)+' '+a+' '+(k*.29)+'q'+(-a)+' '+(-k*.03)+' '+(-2*a)+' 0',ink)
   if(ice||lit)line(x-a,u-.45,x-.17*a,u-k*.23,Math.max(.35,k*.044),night?'#abcded':'#effaff')
   if(lit){ellipse(x+(random()-.5)*a*1.5,u-.9,1,1,gold);glow(x,y-k,3,'#ffcc63')}
  }
 }
 function copse(x,y,h){
  line(x,y,x-1,y-h,.88,ink)
  for(let i=0;i<21;i++){
   let u=x+(random()-.5)*h*.93,z=y-h+random()*h*.56,r=h*(.06+.12*random())
   ellipse(u,z,r,r*.89,night?(i%2?'#294068':'#3b567c'):i%4===0?colors[6]:colors[4],random())
   ellipse(u-r*.15,z-r*.64,r*.8,r*.32,'#fff0bf49',-.4)
  }
 }
 ;[1,-1].forEach(side=>{
  ctx.save();if(side<0){ctx.translate(360,0);ctx.scale(-1,1)}
  const end=side>0?131:100
  fill('M0 105Q55 142 '+end+' 151L0 152Z',grad(106,152,ink,night?'#32547f':colors[4]))
  for(let j=0;j<98;j++){
   let x=random()*end,f=x/end,y=115+36*(1-(1-f)**1.6)
   fir(x,y,(1-f)*random()*10+2)
  }
  fill('M0 124Q28 149 58 154T105 164L0 169Z',grad(130,168,ink,night?'#0c2041':colors[3]))
  for(let i=0;i<21;i++){
   let x=random()*77,y=140+x*.27,h=(.4+random()*.7)*(39-x*.38)
   if(i%3===0&&!ice)copse(x,y,h)
   else fir(x,y,h)
  }
  if(yule&&side<0)fir(36,155,41,true)
  if(ice)fill('M0 163L37 162 66 164 81 163 95 164 0 169Z',night?'#86b4dc':'#eefaff')
  fill('M0 168L101 164 43 168 72 170 0 173Z',ink+'6f')
  ctx.restore()
 })
 if(motif==='grain'||motif==='green'||motif==='buds')for(let i=0;i<18;i++){
  const x=300+random()*60,h=4+random()*15
  line(x,165,x-3,165-h,.62,ink)
  ellipse(x-3,165-h,1.2,2.6,motif==='grain'?'#f4b344':colors[6],-.5)
 }
 if(motif==='mist'||rain){
  ctx.fillStyle=grad(90,158,'#e3f5ff00',night?'#a6d2ff26':'#f3fbff6e','#e9f7ff00');ctx.fillRect(0,90,360,68)
 }
 if(dark&&!night){ctx.fillStyle='#101e484c';ctx.fillRect(0,0,360,180)}
 if(complete){
  glow(209,133,74,'#ffdea674')
  fill('M120 130Q177 46 252 104Q177 50 120 130Z',night?'#4df3dd55':'#fff8dd8f')
 }
 const wash=fade(ctx.createLinearGradient(0,29,232,82),...(dark?['#081831ef','#132a4bc9','#15234700']:night?['#101e41ee','#14224aba','#15234700']:['#f6fbfff2','#ecf6ffad','#f5fcff00']))
 ctx.fillStyle=wash;ctx.fillRect(0,0,360,91)
 for(let i=0;i<64;i++){
  ctx.globalAlpha=(1-i/64)**1.4
  ctx.fillRect(0,91+i,360,1)
 }
 ctx.globalAlpha=1
 // Soften the reading veil at the edge of the shore.
 ctx.fillStyle=grad(151,161,'#ffffff00',night?'#92c5dc2d':'#e3f4ff46','#ffffff00')
 ctx.fillRect(0,151,360,10)
 return function moving(c,t){
  ctx=c;ctx.lineCap=ctx.lineJoin='round'
  if(night)for(let i=1;i<23;i++){
   let a=(1+sin(t*(.49+i%5*.24)+i*6.2))*.42
   ctx.globalAlpha=a
   const x=(i*157)%360,y=(i*i*53)%79
   line(x-1.1,y,x+1.1,y,.51,'#fff');line(x,y-1.3,x,y+1.3,.51,'#fff')
  }
  ctx.globalAlpha=1
  for(let i=0;i<6;i++){
   let a=t*(.047+i*.004)+i*2.4,x=(i*87+13)%355+20*sin(a),y=23+(i*35)%96+2.1*cos(a)
   let w=33+9*cos(a*1.3)
   if(motif==='mist'||rain)ellipse(x+16*sin(a),133+i*2,w*1.7,2.5,'#e5f5ff3c')
   ellipse(x,y,w,1.3+.62*sin(a*2),night?'#f9ffff17':'#fff9f447',-.025)
   ellipse(x+w*.3,y-2,w*.64,.86,night?'#f9ffff11':'#fff9f431',-.018)
  }
  for(let i=0;i<71;i++){
   const hot=i<24,z=sin(i*67.23+t*(1.2+i%3*.24)),y=146+(i*17.85)%33+z*.52
   let x=hot?X+sin(i*37)*(y-137)*.47+z*3:(i*71.7)%360+z*4
   ctx.globalAlpha=(hot?.62:.29)+.23*sin(i+t*.88)
   line(x,y,x+(hot?11:18)*(.66+.32*z),y,.4+(hot?.6:.19),hot?gold:'#edffff')
  }
  ctx.globalAlpha=1
  // A little skiff unfolds a golden sail once all reviews have been completed.
  ctx.save();ctx.translate(149+8*sin(t*.064),163+.64*sin(t*1.9));ctx.rotate(.035*sin(t*1.5))
  fill('M-11 -2Q0 0 12 -2L7 1H-7Z',ink)
  line(0,-1,0,-17,.65,ink)
  fill('M-1 -16Q-8 -10 -8 -3L-1 -3Z',complete?'#ffb548':'#fff7e6')
  if(complete)fill('M1 -14L9 -3H1Z','#fff2cd')
  fill('M-6 3L7 3 2 4 5 5 -2 10 -1 6Z',ink+'4c')
  ctx.restore()
  if(!night&&!rain)for(let i=0;i<(motif==='swifts'?6:3);i++){
   const a=t*.16+i*.17,x=158+sin(a)*24+i*5,y=90+4*sin(a*2)+cos(i*23)*5
   const k=.5+i%3*.18,flap=sin(t*4+i*1.4+sin(a))
   ctx.beginPath();ctx.moveTo(x-5*k,y-flap*3*k);ctx.quadraticCurveTo(x-3*k,y-k,x,y+k);ctx.quadraticCurveTo(x+3*k,y-k,x+5*k,y-flap*3*k)
   ctx.strokeStyle=dark?'#d9edff':'#395c83';ctx.lineWidth=.9;ctx.stroke()
  }
  const snow=ice||yule||motif==='snow',petal=season===0,leaf=motif==='leaves'||season===2
  if(rain||snow||petal||leaf){
   const count=rain?30:snow?(motif==='snow'?32:18):8
   for(let i=1;i<=count;i++){
    const y=((t*(rain?69:5.3+i%6)+i*73.2)%192)-6,a=t*(.53+i%3*.17)+i*2.7
    const x=((i*91.5+sin(a)*8+(rain?-1:1)*y*.23+376)%376)-8
    if(rain)line(x,y,x-1.8,y+7,.52,'#d7eeff97')
    else if(snow)ellipse(x,y,.48+i%3*.35,.49+i%3*.33,'#ffffffe0')
    else ellipse(x,y,1.92,.4+Math.abs(cos(a)),leaf?'#f78f4ccb':'#ffa8b6c2',a*.87)
   }
  }
  if(lantern)for(let i=0;i<3;i++){
   const x=150+i*24,y=15+cos(i*8)*4
   ctx.save();ctx.translate(x,0);ctx.rotate(sin(i*1.8+t*.8)*.072)
   line(0,0,0,y+12,.72,'#dea049');glow(0,y,13,'#ffb32677')
   ellipse(0,y,5.1,6.1,'#de4540');ellipse(0,y,2.5,5.8,'#ff8048')
   line(-2,y+5.8,2,y+5.8,1.22,'#ffd372');ctx.restore()
  }
  if(newYear||complete&&night){
   for(let k=0;k<2;k++){
    let f=(t*.19+k*.66+.13)%1
    if(f>.52)continue
    f/=.52
    const r=20*(1-(1-f)**3),x=167+k*56,y=35-k*13+12*f*f
    ctx.globalAlpha=(1-f)**1.4
    for(let j=0;j<16;j++){
     let a=tau*j/16+k
     line(x+r*cos(a),y+r*sin(a),x+.73*r*cos(a),y+.73*r*sin(a),.92,k?'#83fcec':'#ffdf9c')
    }
   }
   ctx.globalAlpha=1
  }
 }
}
let lake=null,pausedScene=false
function sceneryPause(v){pausedScene=v;syncLake()}
function syncLake(){
 if(!lake)return
 const l=lake
 clearTimeout(l.timer);cancelAnimationFrame(l.frame)
 if(!l.visible||pausedScene||document.hidden||!modal.hidden||db.live===false||quietMotion.matches||!l.el.isConnected)return
 l.timer=setTimeout(()=>{l.frame=requestAnimationFrame(time=>{
  if(l!==lake)return
  l.paint(time/1000);syncLake()
 })},52)
}
function resetLake(){
 if(!lake)return
 clearTimeout(lake.timer);cancelAnimationFrame(lake.frame);lake.observer?.disconnect();lake=null
}
function mountLake(el,dark){
 const state=valleyState(date(),new Date().getHours(),dark,!!el.closest('.complete'))
 el.closest('.glacier').dataset.light=lakeLight(state.hours)
 el.parentElement.classList.toggle('lowLight',state.night||dark)
 const base=document.createElement('canvas')
 const w=base.width=el.width=720,h=base.height=el.height=360
 const c=base.getContext('2d'),ctx=el.getContext('2d')
 c.scale(w/360,h/180)
 const draw=lakeArt(c,state)
 const l=lake={el,visible:true,paint(t){
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(base,0,0)
  ctx.setTransform(2,0,0,2,0,0);draw(ctx,t)
 }}
 l.paint(db.live===false||quietMotion.matches?0:performance.now()/1000)
 if(window.IntersectionObserver){
  l.observer=new IntersectionObserver(entries=>{
   if(lake!==l)return
   l.visible=entries[0].isIntersecting;syncLake()
  });l.observer.observe(el)
 }
 syncLake()
}
document.addEventListener('visibilitychange',syncLake)
quietMotion.addListener(syncLake)
new MutationObserver(syncLake).observe(modal,{attributes:true,attributeFilter:['hidden']})

