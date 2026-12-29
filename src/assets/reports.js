let filterId=0,statFilter=0,range=7,trend=[]
function calendarMap(first,after,filter=0){
 let map={},today=date()
 function mark(d,r,l,c,act=false){if(d>=first&&d<after)(map[d]??=[]).push([r,l,act,c])}
 for(let r of rows){
  if(filter&&r.subject!==filter)continue
  mark(r.date,r,'新学','learn')
  let history=r.log.filter(h=>h.to>h.from),i=0
  for(let h of r.log){
   mark(h.day,r,historyText(r,h),completed(h)?'green':'sub')
   for(let p of h.taken||[])if(p.day!==h.day)mark(p.day,r,'第 '+(p.k+1)+' 次 · '+h.day+' '+verbs[h.type],'sub')
  }
  for(let e of r.events)mark(e.day,r,eventText(e),'sub')
  let a=activeRound(r)
  function planned(k,d,moved){
   if(paused(r))return
   let late=d<today,prefix='第 '+(k+1)+' 次'+(moved?' · 已延期':'')
   if(a&&d===today)return
   mark(d,r,(late?'逾期'+delta(today,d)+'天':moved?'已延期':'待复习'),late?'red':'blue',late)
  }
  ranges(r,first,after,(k,d)=>{
   if(k>=r.done)return planned(k,d,false)
   while(i<history.length&&history[i].to<=k)i++
   let h=history[i]
   if(h&&h.day!==d)mark(d,r,'第 '+(k+1)+' 次 · '+h.day+' '+verbs[h.type||'done'],completed(h)?'red':'sub')
  })
  for(let p of r.pending)planned(p.k,p.day,true)
  if(a)mark(today,r,(a.scheduled<today?'逾期'+delta(today,a.scheduled)+'天':'今天复习'),a.scheduled<today?'red':'blue',true)
 }
 return map
}
function calendar(){
 let first=selected.slice(0,8)+'01',t=local(first),after=date(new Date(t.getFullYear(),t.getMonth()+1,1))
 let map=calendarMap(first,after,filterId),today=date()
 let days='日一二三四五六'.split('').map(x=>'<span>'+x+'</span>').join('')+'<span></span>'.repeat(t.getDay())
 for(let d=first;d<after;d=add(d,1)){
  let colors=[...new Set((map[d]||[]).map(x=>x[3]))]
  days+=`<button aria-label="${dayTitle(d)}" aria-pressed="${selected===d}" class="day ${d===today?'now':''} ${selected===d?'sel':''}" onclick="selected='${d}';calendar()">
  ${+d.slice(8)}<div class="dots">${colors.map(c=>'<i class="dot '+c+'"></i>').join('')}</div></button>`
 }
 const items=map[selected]||[]
 render(header('复习日历',btn('今天','selected=date();calendar()'))+
  subjectBar(filterId,id=>'filterId='+id+';calendar()',true)+
  `<section class="card calendarCard"><div class="tools">
   <button aria-label="上个月" onclick="month(-1)">${icon('back',19)}</button>
   <b><strong>${t.getMonth()+1}</strong> 月　<span class="sub">${t.getFullYear()}</span></b>
   <button aria-label="下个月" onclick="month(1)">${icon('next',19)}</button></div>
   <div class="week">${days}</div><div class="legend"><span class="learn">新学</span><span class="blue">计划</span><span class="green">完成</span><span class="red">逾期</span></div></section>
   <h3 class="sectionTitle">${selected===today?'今天':md(selected)}<span>星期${'日一二三四五六'[local(selected).getDay()]}</span></h3>
   ${items.length?'<div class="stack">'+items.map(x=>task(...x)).join('')+'</div>':
    '<div class="empty">'+icon('cal',30)+'<b>'+(selected>today?'这一天没有复习安排':'这一天没有学习记录')+'</b>'+(selected<=today?'<small>点「＋」可以补记当天的学习</small>':'')+'</div>'}`)
}
function month(n){let t=local(selected.slice(0,8)+'01');t.setMonth(t.getMonth()+n);if(t.getFullYear()>=1900&&t.getFullYear()<9999)selected=date(t);calendar()}
function totals(filter=0){
 let all=0,finished=0,review=0,correct=0,tested=0,done=0,total=0,days={},learned=0,mastered=0,skipped=0
 const at=d=>days[d]??={learn:0,review:0,words:0,reps:0}
 for(let r of rows){
  if(filter&&r.subject!==filter)continue
  let n=english(r)?r.count:0
  all+=n;at(r.date).learn++;at(r.date).words+=n;learned++
  if(r.mastered)mastered++
  let skips=r.log.filter(h=>h.type==='skip').length
  skipped+=skips
  if(!skips&&r.done===cap(r)&&!r.pending.length)finished+=n
  // A postponement only re-enters the denominator on its new due date.
  total+=r.done-r.pending.length
  let a=activeRound(r);if(a)total+=sizeOf(a)
  for(let h of r.log)if(completed(h)){
   at(h.day).review++;at(h.day).reps+=n;review+=n;done++
   if(n&&h.missed!=null){tested+=n;correct+=n-h.missed}
  }
 }
 let streak=0
 for(let d=days[date()]?date():add(date(),-1);days[d];d=add(d,-1))streak++
 return {all,finished,review,correct,tested,done,total,days,learned,mastered,skipped,streak}
}
function examCard(){
 if(!db.examOn)return ''
 const n=daysLeft(),text=n>0?`<strong>${n}</strong> 天`:n===0?'就是今天':'已结束'
 return `<section class="exam">${vista(true)}<div><b>${icon('flag',16)}${esc(db.examName)}倒计时</b><p>${text}</p><small>${examLabel()}</small></div></section>`
}
function stats(){
 const {all,finished,review,correct,tested,done,total,days,learned,mastered,skipped,streak}=totals(statFilter)
 const metrics=[['复习完成率',percent(done,total)],['完全掌握',mastered+' 项'],['跳过复习',skipped+' 次']]
 if(!statFilter||statFilter===1)metrics.push(['英语累计新背',all+' 词'],['英语累计复习',review+' 词次'],['全部复习完成',finished+' 词'],['英语正确率',percent(correct,tested)])
 trend=Array.from({length:range},(_,i)=>{let d=add(date(),i-range+1);return {d,...(days[d]||{learn:0,review:0,words:0,reps:0})}})
 const words=statFilter===1&&!rows.some(r=>r.subject===1&&r.topic)
 const max=Math.max(1,...trend.flatMap(x=>words?[x.words,x.reps]:[x.learn,x.review]))
 const name=profileName()||profileNickname(),initial=name?esc(Array.from(name)[0]):icon('person')
 const goal=!statFilter||statFilter===1?card(`<div class="tools"><b>英语词汇目标</b>${btn('调整','settings()')}</div>
  <div class="goalMeter"><strong>${all}</strong> / ${db.goal} 词<b>${percent(all,db.goal)}</b></div><div class="bar"><div style="width:${Math.min(100,100*all/db.goal)}%"></div></div>`):''
 const metricsTop=[['连续学习',streak,'天'],['累计学习',Object.keys(days).length,'天'],['新学任务',learned,'项'],['已复习',done,'次']]
 render(header('我的',btn(icon('set',20)+'设置','settings()'))+
  `<div class="profile card"><button class="grow" onclick="editName()" aria-label="编辑称呼"><span class="avatar">${initial}</span><span><b>${esc(name)||'填写姓名'} ${icon('pencil',15)}</b><small>${name?'我的学习空间':'设置你的专属问候'}</small></span></button>
   ${btn(icon('share',16)+'分享周报','shareReport(true)','pill')}</div>
  <section class="card dispatch">${prefRow('qr','分享任务包','packPage()','生成二维码')}${batchLink()}</section>
  ${examCard()}
  <h3>学习统计</h3>${subjectBar(statFilter,id=>'statFilter='+id+';stats()',true)}
  <section class="card metrics">${metricsTop.map(([l,v,unit])=>`<div><small>${l}</small><strong>${v}</strong> ${unit}</div>`).join('')}</section>
  <section class="card trend">
   <div class="tools"><b>学习趋势</b>${seg([[7,'7 天'],[30,'30 天']],range,n=>'range='+n+';stats()')}</div>
   <div class="legend"><span class="blue">新学</span><span class="green">复习</span><span>${words?'单位 · 词':'单位 · 项'}</span></div>
   <div class="chart" role="group" aria-label="滑动查看每日数据">${trend.map((x,i)=>`<button aria-label="${md(x.d)}" onclick="trendInfo(${i})"><i style="height:${100*(words?x.words:x.learn)/max}%"></i><i style="height:${100*(words?x.reps:x.review)/max}%"></i></button>`).join('')}</div>
   <div class="tools sub">${md(trend[0].d)}<span>今天</span></div><small id="trend"></small>
  </section>${goal}
  <details class="prefs"><summary>更多学习数据</summary>${metrics.map(([k,v])=>line(k,'<b>'+v+'</b>')).join('')}<small>跳过不算完成，延期按新日期统计。</small></details>`)
 const chart=main.querySelector('.chart')
 // A 30-day bar can be narrower than a fingertip. Scrub anywhere across its column.
 let cursor=-1
 function scrub(e){
  const rect=chart.getBoundingClientRect()
  const i=Math.max(0,Math.min(range-1,Math.floor((e.clientX-rect.left)*range/rect.width)))
  if(cursor!==i){cursor=i;trendInfo(i)}
 }
 chart.onpointerdown=e=>{cursor=-1;chart.setPointerCapture(e.pointerId);scrub(e)}
 chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))scrub(e)}
 trendInfo(range-1)
}
function trendInfo(i){
 let x=trend[i]
 main.querySelectorAll('.chart button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('#trend').textContent=md(x.d)+' · 新学 '+x.learn+' 项 · 复习 '+x.review+' 次'+(x.words+x.reps?'（英语新背 '+x.words+' 词，复习 '+x.reps+' 词次）':'')
}
