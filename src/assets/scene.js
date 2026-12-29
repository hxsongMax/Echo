// Local vector artwork. The same coordinate space is used for the UI and exported reports.
const markFace='M15 10V14a7 7 0 0 0 14 0v-4h6v4a7 7 0 0 0 14 0v-4c9 0 15 6 15 15v22q0 16-16 16H16Q0 63 0 47V25C0 16 6 10 15 10ZM18 5a4 4 0 0 1 8 0v9a4 4 0 0 1-8 0ZM38 5a4 4 0 0 1 8 0v9a4 4 0 0 1-8 0Z'
const markTick='M19 39l9 9 17-18'
let markId=0
function logo(){
 const id='ice'+(++markId)
 return `<svg class="echoMark" aria-hidden="true" viewBox="0 0 64 64">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2=".26" y2="1"><stop stop-color="#0ec1ff"/><stop offset=".55" stop-color="#0785ff"/><stop offset="1" stop-color="#0956ef"/></linearGradient></defs>
  <path d="${markFace}" fill="url(#${id})"/><path d="${markTick}" stroke="white" stroke-width="6.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
}
function landscape(c,w,h,dark=false,flight=false){
 c.save()
 c.scale(w/360,h/180)
 const tone=(l,d)=>dark?d:l
 const fill=(p,col)=>{c.fillStyle=col;c.fill(new Path2D(p))}
 const stroke=(p,col,width=.65)=>{c.strokeStyle=col;c.lineWidth=width;c.stroke(new Path2D(p))}
 const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function gradient(g,stops){stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g}
 const vertical=(a,b,...colors)=>gradient(c.createLinearGradient(0,a,0,b),colors)
 const mist=(x,y,r,col)=>disc(x,y,r,gradient(c.createRadialGradient(x,y,0,x,y,r),[col,'#ffffff00']))
 c.lineJoin=c.lineCap='round'
 c.fillStyle=vertical(0,157,...tone(['#c7e5ff','#dcf4ff','#fff9f1'],['#10264f','#275383','#7ca9cc']))
 c.fillRect(0,0,360,180)
 if(dark){
  fill('M51 0H287Q220 4 149 84Q200 15 51 0Z',vertical(0,78,'#6fafff03','#64eddf29','#38cdd200'))
  fill('M177 0H360V49Q310 6 210 87Q290 -4 177 0Z',vertical(0,80,'#2fabc000','#50ffe526','#24a9fc00'))
  for(let i=1;i<57;i++)disc((i*157)%359,(i*i*29)%89,.25+(i%6)*.08,i%2?'#edffffa6':'#afdbff66')
 }else{
  fill('M0 68Q45 62 66 68Q86 65 111 69T192 64Q154 76 0 71ZM243 45Q314 39 332 44L360 41V47Z','#ffffff50')
  fill('M33 51Q72 50 98 47Q129 44 140 46L108 48L100 50Z','#ffffff68')
 }
 const sun=flight?165:199,sy=flight?94:89
 mist(sun,sy,77,tone('#ffeac8','#85d6ff92'))
 mist(sun,sy,31,tone('#ffdfa5','#9ee6ff89'))
 disc(sun,sy,flight?14:10,tone('#fffef2','#effbff'))
 if(dark)for(let i=0;i<4;i++)disc(sun-4+i*2,sy-4+i**2*.8,1+i*.25,'#b0dffb6b')
 const vapor=tone('#ffffffb5','#c3dcff61')
 stroke('M133 90h31l8 -1h6m15 4h22l9 -1h6M160 102h22M290 66h22m-13 2h41',vapor)
 // Three ridgelines with distinct sunlit faces, drifting snow and haze.
 fill('M0 95L23 84 40 94 71 79 93 99 105 92 131 110 162 97 176 108 198 104 216 113 257 85 292 90 330 61 344 70 360 62V167H0Z',vertical(73,147,tone('#b6d6f8','#396393'),tone('#edf9ff','#9ac4df')))
 fill('M0 110L42 85 58 102 85 97 122 120 140 116 162 124 175 117 181 118 194 111 197 113 213 101 224 103 233 93 238 94 257 76 266 82 275 79 284 89 297 97 306 89 331 99 360 79V163H0Z',vertical(76,155,tone('#75ade7','#224b83'),tone('#e0f3ff','#7caccb')))
 fill('M132 140L176 117 181 118 194 111 197 113 213 101 224 103 233 93 238 94 257 76 251 89 247 91 243 100 232 109 230 106 215 120 218 112 193 128 204 116 186 124 164 137Z',vertical(80,139,tone('#fff9ef','#8edaff'),tone('#e5f4ffb0','#619cd35c')))
 fill('M257 76L266 82 275 79 284 89 296 97 280 90 274 85 270 90 261 85 258 90 251 95Z',tone('#e5f4ff','#6c9dd0'))
 fill('M260 92L275 111 282 112 301 132 278 120 259 104 250 114 227 126Z',tone('#a1caf49c','#27588fbb'))
 fill('M0 114L34 100 68 118 84 116 142 141 114 146 0 151Z',tone('#a1c5ef','#265384'))
 fill('M185 157L236 132 253 129 267 120 284 117 292 108 303 107 321 91 327 94 348 72 360 77V165Z',vertical(80,157,tone('#558edd','#1a3866'),tone('#afdcf6','#487caa')))
 fill('M348 72L336 95 326 98 313 115 304 115 288 126 270 128 292 108 303 107 321 91 327 94Z',tone('#e2faffbb','#689bdabb'))
 c.fillStyle=vertical(128,155,'#ffffff00',tone('#f4fbffd4','#9ee8ff55'));c.fillRect(0,128,360,27)
 c.fillStyle=vertical(154,180,tone('#b6e3ff','#5b93bb'),tone('#81bbea','#1c436c'));c.fillRect(0,154,360,26)
 fill('M199 154L233 154 269 170 296 163 260 161 318 154 180 154 135 170Z',tone('#7eb2ee7a','#13396784'))
 for(let i=0;i<26;i++){
  let x=(i*41)%360,y=155+(i*i*13)%25
  stroke('M'+x+' '+y+'h'+(6+i%13),vapor,.48)
 }
 for(let i=0;i<13;i++)stroke('M'+(sun-14+(i*7)%17)+' '+(155+i*1.8)+'h'+(21-i*1.45),vapor,.88)
 fill('M0 121Q20 125 45 137T130 155H0ZM360 113Q327 142 298 145T251 157H360Z',vertical(120,162,tone('#559cea','#132e5b'),tone('#91c9f5','#345787')))
 const near=tone('#508cd7','#132c50')
 fill('M0 137Q31 153 52 157T91 166H0ZM360 130Q320 157 296 159T255 164L360 166Z',near)
 for(let i=0;i<78;i++){
  let x=i*29%78,y=135+x*.39+(i%4),size=3+i%9*(1-x/95)
  c.save();c.translate(i%2?360-x:x,y);c.scale(.28*size,size)
  fill('M0 -1L-.85 -.31H-.43L-1 .07H1L.43 -.31H.85Z',near);c.restore()
 }
 fill('M0 164L50 167 13 169 0 171ZM360 164L285 166 337 170 292 172 360 177Z',tone('#3774bd52','#0e234cb5'))
 if(flight){
  c.save();c.translate(236,50)
  c.setLineDash([2,4]);stroke('M-10 2C-43 38-76-12-87 1S-57 14-84 27',tone('#337bcec4','#99eaff'),1.1);c.setLineDash([])
  fill('M-31 -4L32 -22 -12 6 -11 20Z','#407deb')
  fill('M-31 -4L32 -22 -9 1Z','#f7fdff')
  fill('M-11 20L-6 6 32 -22Z','#0f52cd')
  fill('M-6 6L32 -22 12 18Z',vertical(-17,17,'#43e3ff','#1482ff'))
  stroke('M-6 6L32 -22 12 18','#e3ffff',.9)
  c.restore()
 }else{
  c.fillStyle=gradient(c.createLinearGradient(0,10,242,104),dark?['#122544f7','#172f53e0','#22376000']:['#f8fcfffc','#edf9ffe6','#f6fcff00'])
  c.fillRect(0,0,360,180)
  stroke('M164 79q4 -1 6 2q1 -4 5 -5m-16 10q3 0 4 1q1 -2 3 -3',tone('#5986baad','#ffffffae'),.9)
 }
 c.restore()
}
function vista(flight=false){return '<canvas aria-hidden="true" class="vista" width="900" height="450" data-flight="'+Number(flight)+'"></canvas>'}
function drawViews(){
 document.body.dataset.light=lakeLight(new Date().getHours())
 resetLake()
 const dark=document.body.classList.contains('dark')
 for(let el of main.querySelectorAll('.vista'))if(el.dataset.flight==='0')mountLake(el,dark);else landscape(el.getContext('2d'),el.width,el.height,dark,el.dataset.flight==='1')
}

