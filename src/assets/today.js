paths.share='M12 15V2M7 7L12 2L17 7M6 10H4V21H20V10H18'
const dayTitle=d=>md(d)+' 星期'+'日一二三四五六'[local(d).getDay()]
function pagesOf(r){
 let p=r.pages.trim()
 return p&&(/^\d+([~～—-]\d+)?$/.test(p)?'第'+p+'页':p)
}
function summary(){
 let today=date(),learn=rows.filter(r=>r.date===today)
 let actual=sum(learn.filter(english),r=>r.count),review=[],late=[],checked=[]
 for(let r of rows){
  for(let h of r.log)if(h.day===today&&completed(h))checked.push({r,h})
  let h=activeRound(r)
  if(h)(h.scheduled<today?late:review).push({r,h})
 }
 for(let a of [review,late,checked])a.sort((a,b)=>b.r.date.localeCompare(a.r.date)||b.r.id-a.r.id)
 let tasks=review.concat(late),left=tasks.length
 // Group actual new words into one completed task per day.
 let done=checked.length+learn.filter(r=>!english(r)).length+Number(actual>0)
 let words=sum([...tasks,...checked],x=>english(x.r)?x.r.count:0)
 let completedWords=sum(checked,x=>english(x.r)?x.r.count:0)
 return {today,learn,actual,review,late,tasks,checked,total:done+left,done,left,words,completedWords}
}
function nextTask(){return summary().tasks.find(x=>x.r!==current)?.r}
function markTask(id,done){
 current=rows.find(r=>r.id===id)
 if(!done)return finish()
 let h=current.log[current.log.length-1]
 if(!h||!completed(h)||h.day!==date())return toast('请先在详情撤销后续操作')
 rewind(current);let y=scrollY;if(!save())return;go();scrollTo(0,y);pulse()
}
let homeSubject=0
function taskTitle(r){
 return english(r)?[r.title,r.count+' 个单词'].filter(Boolean).join(' · '):r.title
}
function studyLine({r,h},done=false){
 const days=h?delta(date(),scheduled(r,h)):0
 const info=[h?shortDate(r.date)+' 学习':'',pagesOf(r)].filter(Boolean)
 const overdue=!done&&days>0?'<em>逾期'+days+'天</em>':''
 const label=done?'撤销完成':'完成复习'
 const check=h?`<button class="circle" aria-label="${label}" onclick="markTask(${r.id},${done})"><span>${done?icon('tick',17):''}</span></button>`:
  '<span class="recorded" aria-label="已记录">'+icon('tick',17)+'</span>'
 return `<div class="study ${done?'checked':''}" data-review="${h?r.id:''}">
  <button class="openTask grow" onclick="openRow(${r.id},${!!h&&!done})">${tag(r)}<span class="grow"><b>${esc(taskTitle(r))}</b>
  ${info.length?'<small>'+esc(info.join(' · '))+overdue+'</small>':''}</span></button>
  ${check}<button class="more" aria-label="更多操作" onclick="menu(${r.id})">${icon('more',19)}</button></div>`
}
function examLabel(){return db.exam.replace('-','年').replace('-','月')+'日'}
function daysLeft(){return delta(db.exam,date())}
function examText(){
 let d=daysLeft()
 if(!db.examOn)return ''
 return d<0?db.examName+'已结束':d===0?db.examName+'当天':'距'+db.examName+' '+d+' 天'
}
function progressRing(done,total){
 const ratio=total?done/total:0
 const body=total?`<strong data-percent>${Math.floor(100*ratio)}%</strong><small>${done} / ${total} 项</small>`:icon('today',34)
 return `<div class="halo" role="img" aria-label="${total?'今日进度，已完成 '+done+' / '+total+' 项':'今日暂无任务'}">
  <svg class="arc" viewBox="0 0 120 120" aria-hidden="true">
   <defs><linearGradient id="daylight" x1=".1" y1="0" x2=".85" y2="1">
    <stop style="stop-color:var(--ray)"/><stop offset=".48" style="stop-color:var(--arc)"/><stop offset="1" style="stop-color:var(--depth)"/>
   </linearGradient></defs>
   <circle cx="60" cy="60" r="51" stroke="var(--track)"/>
   <circle class="ink" cx="60" cy="60" r="51" pathLength="100" stroke="url(#daylight)" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="${100*(1-ratio)}" opacity="${ratio?1:0}" transform="rotate(-90 60 60)"/>
  </svg><div>${body}</div></div>`
}
function greetingPanel(d,done,total){
 const h=new Date().getHours(),text=hello(d,h),left=total-done,message=progressMessage(d,done,total,h)
 const status=message||(total?`还剩 <b data-left>${left}</b> 项`:'今日暂无任务')
 const compact=Array.from(text).length>9?' long':''
 // Give longer greetings a natural break without splitting a phrase on narrow screens.
 const split=text.indexOf('，')+1||text.indexOf('白昼')
 const title=compact&&split>0?[text.slice(0,split),text.slice(split)].map(part=>'<span>'+esc(part)+'</span>').join(''):esc(text)
 return `<div class="greeting grow">
   <h2 class="salute${compact}">${title}</h2>
   <div class="status${total&&!left?' achieved':''}">${icon(total&&!left?'check':total?'clock':'cal',16)}<span>${status}</span></div>
  </div>`
}
function home(){
 const {today,learn,actual,review,late,checked,total,done,left,words,completedWords}=summary()
 const visible=r=>!homeSubject||homeSubject===r.subject
 const group=(name,list,ok=false,cls='')=>{
  let items=list.filter(x=>visible(x.r))
  return items.length?`<h3 class="sectionTitle ${cls}">${name}<span>${items.length}</span></h3><div class="stack">${items.map(x=>studyLine(x,ok)).join('')}</div>`:''
 }
 const content=group('今日复习',review)+group('逾期复习',late,false,'red')+
  group('今日新学',learn.map(r=>({r})),true)+group('已完成复习',checked,true)
 const tomorrow=add(today,1),expected=left?0:rows.filter(r=>future(r,1)[0]?.day===tomorrow).length
 const wordsText=[actual?'新背 '+actual+' 词':'',words?'复习 '+completedWords+'/'+words+' 词':''].filter(Boolean).join(' · ')
 const extra=wordsText||(expected?'明天预计复习 '+expected+' 项':'')
 render(`<header class="mast">
  <div class="brand">${logo()}<div><h1>Echo</h1><button class="stamp" onclick="selected=date();go(1)">${dayTitle(today)}</button></div></div>
  <button class="share scan" aria-label="扫码接收任务" onclick="scanSheet()">${icon('scan',22)}</button>
  <button class="share" aria-label="分享今日清单" onclick="shareReport(false)">${icon('share',21)}</button></header>
  <section class="glacier${total&&!left?' complete':''}">
   <div class="scene">${vista()}${greetingPanel(today,done,total)}${progressRing(done,total)}</div>
   ${db.examOn||extra?`<div class="underIce">${db.examOn?'<span>'+icon('flag',15)+esc(examText())+'</span>':''}<span>${extra}</span></div>`:''}
  </section>
  ${subjectBar(homeSubject,id=>'homeSubject='+id+';home()',true)}
  ${content||card(`<div class="empty">${icon(homeSubject?'layers':'book',30)}<b>${homeSubject?'这门学科今天没有任务':'今天还没有学习记录'}</b><small>点右下角的「＋」记录学习</small></div>`)}`)
 animateProgress(today,done,total)
}
function validGoals(d){
 return (d.daily===undefined||Number.isInteger(d.daily)&&d.daily>0&&d.daily<=99999)&&
 (d.overrides===undefined||d.overrides&&typeof d.overrides==='object'&&!Array.isArray(d.overrides)&&Object.entries(d.overrides).every(([k,n])=>/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isInteger(n)&&n>=0&&n<=99999))
}

