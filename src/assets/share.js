// Lay out the report once. Replay just the commands crossing each PNG strip,
// so even a very long checklist doesn't need a full-size bitmap in memory.
function reportLayout(weekly){
 const {today,learn,actual,review,late,checked,completedWords,words,total,done,left}=summary()
 const weekData=weekly?totals(statFilter).days:null
 const ink='#112743',blue='#1265e4',muted='#526d8e',green='#07806c',red='#c44051'
 const ops=[],measure=document.createElement('canvas').getContext('2d')
 const font=(px,bold)=>(bold?'bold ':'')+px+'px sans-serif'
 let y=0
 function put(top,bottom,draw){ops.push({top,bottom,draw})}
 function text(value,x,baseline,px,color=ink,bold=false,align='left',width=960){
  put(baseline-px*1.25,baseline+px*.5,c=>{
   c.fillStyle=color;c.font=font(px,bold);c.textAlign=align;c.fillText(value,x,baseline,width)
  })
 }
 function box(x,top,w,h,r,bg,stroke=''){
  put(top-3,top+h+3,c=>{
   c.beginPath()
   if(c.roundRect)c.roundRect(x,top,w,h,r)
   else{
    c.moveTo(x+r,top);c.arcTo(x+w,top,x+w,top+h,r);c.arcTo(x+w,top+h,x,top+h,r)
    c.arcTo(x,top+h,x,top,r);c.arcTo(x,top,x+w,top,r)
   }
   c.closePath();c.fillStyle=bg;c.fill()
   if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
  })
 }
 function lines(value,width,px,bold=false){
  measure.font=font(px,bold)
  let a=[],line=''
  for(let ch of value){
   if(ch==='\n'||(line&&measure.measureText(line+ch).width>width)){a.push(line);line=''}
   if(ch!=='\n')line+=ch
  }
  if(line)a.push(line)
  return a
 }
 function rule(){box(86,y,908,2,1,'#4464911e')}
 function group(title,count,color,draw){
  y+=85
  text(title,68,y,42,color,true)
  if(count)text(count,996,y,32,muted,false,'right')
  y+=31
  const start=y,at=ops.length
  draw()
  box(44,start,992,y-start,46,'#ffffffce','#ffffff')
  ops.splice(at,0,ops.pop())
 }
 const tick=(cy,ok)=>put(cy-35,cy+35,c=>{
  c.beginPath();c.arc(957,cy,28,0,2*Math.PI);c.strokeStyle=ok?green:'#89a5c2';c.lineWidth=4;c.stroke()
  if(!ok)return
  c.fillStyle=green;c.fill()
  c.strokeStyle='#fff';c.lineWidth=6;c.lineCap=c.lineJoin='round'
  c.beginPath();c.moveTo(943,cy);c.lineTo(953,cy+10);c.lineTo(972,cy-10);c.stroke()
 })
 function entry({r,h},ok){
  let s=subject(r)
  const title=lines(taskTitle(r),615,40,true)
  const age=h&&!ok?delta(today,scheduled(r,h)):0
  const details=[h?shortDate(r.date)+' 学习':'',pagesOf(r),h&&age<=0?span(r,h):'',age>0?'逾期'+age+'天':''].filter(Boolean)
  let meta=[]
  measure.font=font(31,false)
  for(let part of details){
   let last=meta[meta.length-1]
   if(last&&measure.measureText(last+' · '+part).width<=623)meta[meta.length-1]+=' · '+part
   else meta.push(...lines(part,623,31))
  }
  const height=68+title.length*53+meta.length*44,mid=y+height/2
  box(86,mid-32,147,64,21,s.color+'36')
  text(s.name,159,mid+12,33,ink,true,'center',126)
  tick(mid,ok)
  let base=y+73
  for(let line of title){text(line,266,base,40,ink,true);base+=53}
  for(let line of meta){text(line,266,base-4,31,age>0&&line.includes('逾期')?red:muted);base+=44}
  y+=height
 }
 // Always export a light, high-contrast print even if the phone is in night mode.
 put(0,607,c=>{
  const header=document.createElement('canvas');header.width=1080;header.height=606
  const paint=header.getContext('2d');paint.scale(3,606/180)
  const state=valleyState(today,10,false,total>0&&!left)
  lakeArt(paint,state)(paint,0);c.drawImage(header,0,0)
  const frost=c.createLinearGradient(0,0,0,515)
  frost.addColorStop(0,'#f2faff96');frost.addColorStop(.71,'#edf7ff7d');frost.addColorStop(1,'#f6faff00')
  c.fillStyle=frost;c.fillRect(0,0,1080,515)
  c.save();c.translate(63,54);c.scale(1.04,1.04)
  let g=c.createLinearGradient(0,0,10,64);g.addColorStop(0,'#0ebcff');g.addColorStop(1,'#1058f4')
  c.fillStyle=g;c.fill(new Path2D(markFace));c.strokeStyle='white';c.lineWidth=6.5
  c.lineJoin=c.lineCap='round';c.stroke(new Path2D(markTick));c.restore()
 })
 text('Echo',148,110,60,ink,true)
 const period=weekly?md(add(today,-6))+' — '+md(today):dayTitle(today)
 text(period,1012,106,36,ink,false,'right')
 const name=profileName()
 text((name?name+'的':'')+(weekly?'学习周报':'每日学习清单'),65,229,48,ink,true,'left',706)
 let major,caption,bottom
 if(weekly){
  const days=weekData
  const week=Array.from({length:7},(_,i)=>add(today,i-6))
  const active=week.filter(d=>days[d]).length
  const count=k=>sum(week,d=>days[d]?.[k]||0)
  const filter=db.subjects.find(s=>s.id===statFilter)?.name
  major='学习 '+active+' 天'
  caption=`新学 ${count('learn')} 项   ·   复习 ${count('review')} 次`
  bottom=filter?'学科 · '+filter:'近 7 天学习记录'
  if(count('words')+count('reps'))bottom+='　英语新背 '+count('words')+' 词，复习 '+count('reps')+' 词次'
 }else{
  major=!total?'今日无任务':left?'还剩 '+left+' 项':'全部完成'
  caption=total?`已完成 ${done} 项   ·   共 ${total} 项`:'今天还没有学习记录'
  bottom=[actual?'英语新背 '+actual+' 词':'',words?'英语复习 '+completedWords+' / '+words+' 词':''].filter(Boolean).join('　·　')||examText()
 }
 text(major,62,354,88,blue,true,'left',675)
 text(caption,68,435,39,ink,false,'left',660)
 if(total||weekly){
  put(144,462,c=>{
   c.save();c.translate(871,304)
   const arc=(r,width,color,f=1)=>{
    if(!f)return
    c.beginPath();c.arc(0,0,r,-Math.PI/2,Math.PI*2*f-Math.PI/2);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()
   }
   arc(73,145,'#fffffff0');arc(119,27,'#d8e9fb')
   const g=c.createLinearGradient(-95,-75,102,75)
   g.addColorStop(0,'#33d7d2');g.addColorStop(.55,'#189efa');g.addColorStop(1,'#115eef')
   arc(119,27,g,weekly?1:done/total)
   if(weekly){c.scale(2.4,2.4);c.translate(-32,-40);c.lineJoin='round';c.strokeStyle=g;c.lineWidth=8;c.stroke(new Path2D(markTick))}
   c.restore()
  })
  if(!weekly){text(Math.floor(100*done/total)+'%',871,313,63,ink,true,'center',194);text('今日进度',871,361,30,muted,false,'center')}
 }
 y=606
 if(bottom){
 box(0,y,1080,100,0,'#ffffffc7')
 text(bottom,68,y+63,35,muted,true,'left',944)
 y+=100
 }
 if(weekly){
  const days=weekData
  group('每天的学习','新学  /  复习',ink,()=>{
   for(let i=-6;i<=0;i++){
    let d=add(today,i),x=days[d],detail=[]
    if(i!==-6)rule()
    y+=70;text(md(d),88,y,39,ink,true)
    text(x?'新学 '+x.learn+' 项    复习 '+x.review+' 次':'暂无记录',989,y,37,x?blue:muted,false,'right')
    if(x)for(let s of db.subjects){
     if(statFilter&&s.id!==statFilter)continue
     let a=0,b=0
     for(let r of rows)if(r.subject===s.id){
      if(r.date===d)a++
      b+=r.log.filter(h=>completed(h)&&h.day===d).length
     }
     if(a+b)detail.push(s.name+' '+a+' 项 / '+b+' 次'+(s.id===1&&x.words+x.reps?'（'+x.words+' 词 / '+x.reps+' 词次）':''))
    }
    for(let line of lines(detail.join('　'),896,32)){y+=49;text(line,88,y,32,muted)}
    y+=43
   }
  })
 }else{
  for(let [title,list,ok,color] of [['今日复习',review,false,ink],['逾期复习',late,false,red],['今日新学',learn.map(r=>({r})),true,ink],['已完成复习',checked,true,green]]){
   if(!list.length)continue
   group(title,list.length+(list===checked||!ok?' 项':' 条记录'),color,()=>list.forEach((x,i)=>{if(i)rule();entry(x,ok)}))
  }
  if(!total){
   text('今天没有待复习的内容',540,958,51,ink,true,'center')
   text('记录新学内容后，Echo 会自动安排复习。',540,1038,35,muted,false,'center')
   y=1120
  }
 }
 y=Math.max(1170,y+89)
 text(weekly?'Echo  ·  学习周报':'Echo  ·  每日学习清单',68,y,33,muted,true)
 if(db.examOn)text(examLabel()+' '+db.examName,1010,y,32,muted,false,'right',500)
 return {height:y+70,ops}
}
function shareReport(weekly){
 busy(true)
 setTimeout(()=>{
  try{
   const {height,ops}=reportLayout(weekly),c=document.createElement('canvas')
   c.width=1080
   if(!Echo.beginImage(height))throw Error()
   for(let top=0;top<height;top+=1536){
    c.height=Math.min(1536,height-top)
    const ctx=c.getContext('2d'),wash=ctx.createLinearGradient(0,-top,1050,height-top)
    wash.addColorStop(0,'#d7ebff');wash.addColorStop(.53,'#e9f4ff');wash.addColorStop(1,'#d9e7ff')
    ctx.fillStyle=wash;ctx.fillRect(0,0,c.width,c.height);ctx.translate(0,-top)
    for(let op of ops)if(op.bottom>=top&&op.top<=top+c.height)op.draw(ctx)
    if(!Echo.appendImage(c.toDataURL('image/png').split(',')[1]))throw Error()
   }
   if(!Echo.sendImage())throw Error()
   sheet(weekly?'学习周报':'今日清单','也可以把这张图片保存在手机相册中。','closeSheet();Echo.album()','保存到相册')
  }catch(e){toast('图片生成失败，请检查可用空间')}
  finally{busy(false)}
 },40)
}

