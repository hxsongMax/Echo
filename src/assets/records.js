const nextId=a=>a.reduce((n,r)=>Math.max(n,r.id+1),Date.now())
const findRow=id=>rows.find(r=>r.id===id)
function subjects(){
 render(header('学科管理',btn('新建','subjectForm()'),true)+card(db.subjects.map((s,i)=>line(tag({subject:s.id})+(s.archived?'<small>已归档</small>':''),'<div class="row">'+(i?btn('↑','moveSubject('+i+',-1)'):'')+(i<db.subjects.length-1?btn('↓','moveSubject('+i+',1)'):'')+btn('编辑','subjectForm('+s.id+')')+'</div>')).join(''))+'<small>归档学科会暂停该学科的提醒，并保留历史。恢复后沿用原日期。</small>','subjects')
}
function moveSubject(i,step){
 let a=db.subjects
 ;[a[i],a[i+step]]=[a[i+step],a[i]];save();subjects()
}
function subjectForm(id=0){
 let s=db.subjects.find(s=>s.id===id)||{name:'',color:'#ef7837'}
 sheet(id?'编辑学科':'新建学科',line('名称','<input id="subName" maxlength="20" value="'+esc(s.name)+'">')+line('颜色','<input type="color" id="subColor" value="'+s.color+'">')+(id?line('归档并暂停提醒','<input id="archived" type="checkbox" '+(s.archived?'checked':'')+'>'):'')+(id===1?'<small>保留英语单词计数方式</small>':''),'saveSubject('+id+')','保存')
}
function saveSubject(id){
 let name=$('#subName').value.trim()
 if(!name||db.subjects.some(s=>s.id!==id&&s.name===name))return toast('名称不能为空或重复')
 let s=db.subjects.find(s=>s.id===id)
 if(!s){s={id:nextId(db.subjects)};db.subjects.push(s)}
 Object.assign(s,{name,color:$('#subColor').value,archived:!!$('#archived')?.checked})
 save();closeSheet();subjects()
}
function plans(){
 render(header('复习方案',btn('新建','schemeForm(0)'),true)+card(db.templates.map(p=>line('<b>'+esc(friendly(p))+'</b><small>'+ruleText(p)+'</small>',btn('编辑','schemeForm('+p.id+')'))).join('')||'暂无保存方案')+btn('恢复默认方案','defaults()','wide')+'<small>只影响今后新建的任务。</small>','plans')
}
function defaults(){
 for(let t of builtins())if(!db.templates.some(p=>p.id===t.id||p.name===t.name))db.templates.push(t)
 save();plans()
}
function removeScheme(id){
 sheet('删除这个方案？','已记录的任务日期不变。','deleteScheme('+id+')','删除')
}
function deleteScheme(id){
 db.templates=db.templates.filter(t=>t.id!==id)
 for(let s of db.subjects)if(s.last?.id===id)delete s.last.id
 save();closeSheet();plans()
}
function parseDays(text){
 if(!/^\s*\d+(?:(?:\s*[,，、]\s*|\s+)\d+)*\s*$/.test(text))return []
 return text.trim().split(/[,，、\s]+/).map(Number)
}
let draftRule,batch=false,batchText='',batchItems=[],editing=false,captureMode=0
function ruleFor(id){
 return clone(db.subjects.find(s=>s.id===id).last||db.templates.find(t=>t.id===2)||builtins()[1])
}
function edit(r,packIndex=null){
 packEdit=packIndex
 editing=!!r;batch=false;batchText=''
 let s=db.subjects.find(x=>!x.archived&&x.id===((tab===1?filterId:tab===0?homeSubject:statFilter)||db.lastSubject))||db.subjects.find(x=>!x.archived)
 if(!s&&!r){toast('请先恢复或创建学科');return subjects()}
 draft=r?clone(r):{id:nextId(rows),subject:s.id,title:'',date:tab===1&&selected<=date()?selected:date(),count:30,pages:'',note:'',pics:[],done:0,log:[],pending:[],events:[]}
 draftRule=r?{name:r.scheme||'',plan:r.plan.slice(),every:r.every,limit:r.limit}:ruleFor(s.id)
 editor()
}
function editor(){
 let d=draft,locked=!!d.log.length,sending=packEdit!==null
 let multi=editing?'':seg([[0,'单条记录'],[1,'批量录入']],+batch,n=>'sync();batch=!!'+n+';editor()')
 let fieldsHtml=batch?'<textarea id="batch" rows="4" oninput="batchCount()" placeholder="每行写一项，例如&#10;平行线的性质&#10;三角形内角和">'+esc(batchText)+'</textarea><small id="batchCount"></small><small>'+(english(d)?'每行可写「名称 | 词数」，也可统一设词数。':sending?'页码和备注会应用到每一项。':'页码、照片和备注对本批都生效。')+'</small>':
 '<input id="title" class="full" aria-label="学习内容" placeholder="'+(english(d)?'单元或标题（选填）':'今天学了什么？')+'" value="'+esc(d.title)+'">'
 render(header(sending?(editing?'编辑任务':'添加任务'):editing?'编辑记录':'记录学习','',true)+multi+
 '<h3>选择学科</h3><input id="subject" hidden value="'+d.subject+'">'+(locked?tag(d):subjectBar(d.subject,id=>"chooseSubject("+id+")"))+
 card(line(icon('cal',17)+'学习日期',`<input id="date" type="date" min="1900-01-01" max="${sending?'2199-12-31':date()}" value="${d.date}" onchange="updateCard()">`)+fieldsHtml+
 (d.subject===1&&!locked?line('只记标题','<input type="checkbox" '+(d.topic?'checked':'')+' onchange="sync();draft.topic=this.checked;editor()">'):'')+
 (english(d)?line(batch?'每项词数':'新背单词','<div class="stepper">'+btn('−','step(-1)')+'<input id="count" type="number" value="'+d.count+'">'+btn('＋','step(1)')+'</div>'):'')+
 '<details '+(d.pages||d.note?'open':'')+'><summary>页码和备注</summary>'+line('教材页码','<input id="pages" placeholder="选填" value="'+esc(d.pages)+'">')+'<textarea id="note" placeholder="备注">'+esc(d.note)+'</textarea></details>')+
 '<h3>复习安排</h3><section class="card" id="ruleCard"></section>'+
 (sending?'':'<div class="tools attach"><b>添加照片</b><div>'+btn(icon('camera',19)+'拍照','capture(1)')+btn(icon('pic',19)+'相册','capture(2)')+'</div></div><div class="grid" id="pics"></div>')+'<div class="fixed">'+btn(sending?(editing?'更新任务':'加入任务包'):batch?'核对并保存':'保存记录','submitRow()','primary')+'</div>','edit')
 if(!sending)pictures();updateCard();if(batch)batchCount()
}
function chooseSubject(id){if(id===draft.subject)return;$('#subject').value=id;switchSubject()}
function batchCount(){
 let items=parseBatch(draft,$('#batch').value),n=items.filter(x=>x.duplicate).length
 $('#batchCount').textContent=items.length?'共 '+items.length+' 项'+(n?'，其中 '+n+' 项重复':''):'每行一项，自动跳过空行'
}
function step(n){$('#count').value=Math.max(1,+$('#count').value+n)}
function sync(){
 for(let k of ['date','pages','note','title'])if($('#'+k))draft[k]=$('#'+k).value.trim()
 if($('#count'))draft.count=+$('#count').value
 if($('#batch'))batchText=$('#batch').value
}
function switchSubject(){
 sync();draft.topic=false;draft.subject=+$('#subject').value;draftRule=ruleFor(draft.subject);editor()
}
function capture(m){sync();captureMode=m;Echo.pick(m)}
function imported(id){
 if(page==='edit'){draft.pics.push({id});pictures();if(captureMode===1)crop(draft.pics.length-1)}
}
function pictures(){
 $('#pics').innerHTML=draft.pics.map((p,i)=>`<div><img class="photo" src="${p.id}" onclick="preview(${i})"><div class="tools">${btn('旋转裁剪','crop('+i+')')}${btn('移除','draft.pics.splice('+i+',1);pictures()','red')}</div></div>`).join('')
}
function parseBatch(d,text){
 const key=v=>v.trim().toLowerCase().replace(/\s+/g,' ')
 let seen=new Set((packEdit===null?rows:outgoing.items).filter(r=>r.subject===d.subject).map(r=>key(r.title)))
 return text.split(/\r?\n|\r/).map(s=>s.trim()).filter(Boolean).map(s=>{
  let title=s,count=english(d)?d.count:1
  if(english(d)&&/[|｜]/.test(s)){
   let a=s.split(/[|｜]/);title=a[0].trim();count=a.length===2&&/^\d+$/.test(a[1].trim())?+a[1]:0
  }
  let duplicate=seen.has(key(title));seen.add(key(title))
  return {title,count,duplicate}
 })
}
function submitRow(){
 sync();let d=draft
 if(!english(d))d.count=1
 if(!validDay(d.date)||d.date>(packEdit===null?date():'2199-12-31')||d.date<'1900-01-01'||!Number.isInteger(d.count)||d.count<1||d.count>99999||d.log.some(h=>h.missed>d.count||h.day<d.date))return toast('请检查日期、数量及历史记录')
 if(!batch&&!english(d)&&!d.title)return toast('请填写知识点名称')
 if(!validRule(draftRule))return toast('请检查复习方案')
 if(batch){
  batchItems=parseBatch(d,batchText)
  if(!batchItems.length||batchItems.some(x=>!x.title||x.count<1||x.count>99999))return toast('请输入有效的名称与数量')
  if(packEdit!==null)return putPack(d,batchItems)
  let n=batchItems.filter(x=>x.duplicate).length
  sheet('确认 '+batchItems.length+' 项学习',tag(d)+' · '+ruleText(draftRule)+'<div class="batchlist">'+batchItems.map(x=>line(esc(x.title)+(english(d)?' · '+x.count+' 词':''),x.duplicate?'<b class="red">重复</b>':'')).join('')+'</div>'+(n?line('同时保存 '+n+' 条重复项','<input id="include" type="checkbox">'):'')+(n?'<small>重复的内容默认不保存。</small>':''),'persistRows()','确认保存')
 }else if(packEdit!==null)putPack(d,[d]);else persistRows()
}
function persistRows(){
 let d=draft,i=rows.findIndex(r=>r.id===d.id)
 let items=batch?batchItems.filter(x=>!x.duplicate||$('#include')?.checked):[{title:d.title,count:d.count}]
 if(!items.length)return toast('没有可保存的新任务')
 if(i<0||rows[i].date!==d.date)d.start=d.date===date()?Date.now():+local(d.date)
 stampRule(d,draftRule)
 let first=!rows.length
 if(i<0){
  let id=nextId(rows)
  let a=items.map(x=>({...clone(d),id:id++,title:x.title,count:x.count}))
  rows.splice(0,0,...a)
  db.subjects.find(s=>s.id===d.subject).last=clone(draftRule)
  db.lastSubject=d.subject
 }else{delete d.bundleId;rows[i]=d}
 if(save()){if(tab===1)selected=d.date;go()
  if(i<0&&d.date===date()&&tab===0)finishedFeedback(d,true)
  else{pulse(true);toast(i>=0?'记录已更新':'已保存 '+items.length+' 项')}
  if(first&&(db.notify||db.morning))Echo.ask()}
}
const verbs={skip:'跳过',defer:'延期',done:'完成'}
function menu(id){
 current=findRow(id)
 let a=activeRound(current)
 sheet(esc(label(current)),tag(current)+' · '+current.date+
 (a?'<small>'+span(current,a)+' · '+a.scheduled+' 到期</small>'+btn('开始复习','closeSheet();viewer(true)','wide')+
 '<div class="row">'+btn('延期','postpone()','wide')+btn('跳过','skipPrompt()','wide')+'</div>':'')+
 btn(current.mastered?'恢复安排':'完全掌握','masterPrompt()','wide')+btn('编辑记录','closeSheet();edit(current)','full'),'closeSheet();openRow(current.id)','记录详情')
}
function masterPrompt(){
 let m=current.mastered
 sheet(m?'恢复复习？':'确认完全掌握？',m?'继续原来的计划，之前没做的复习也会回来。':'后续提醒将停止，历史和图片保存在设置的「完全掌握」中。','toggleMaster()')
}
function toggleMaster(){setMastered(current,!current.mastered);save();go();toast(current.mastered?'已归档':'已恢复原计划')}
function singleHint(){
 let a=activeRound(current)
 return '仅影响原定 '+md(a.scheduled)+' 的复习，其他日期不变。'
}
function postpone(){sheet('延期复习',singleHint()+'<p><input type="date" id="until" min="'+add(date(),1)+'" value="'+add(date(),1)+'"></p>',"processOne('defer')")}
function skipPrompt(){sheet('跳过本次复习？',singleHint(),"processOne('skip')")}
function processOne(type){
 if(!act(current,type,null,$('#until')?.value||''))return toast('请填写今天之后的日期')
 save();go();toast('已'+verbs[type])
}
function task(r,labelText,action=false,color=''){
 const done=color==='green'||color==='learn'||r.mastered
 const stamp=[color!=='learn'?shortDate(r.date)+' 学习':'',pagesOf(r)].filter(Boolean).join(' · ')
 return `<button class="task compact ${done?'checked':''}" onclick="openRow(${r.id},${action})">${tag(r)}
  <span class="grow"><b>${esc(taskTitle(r))}</b><small>${esc(stamp)} <span class="${color}">${esc(labelText)}</span></small></span>
  ${done?'<span class="recorded">'+icon('tick',17)+'</span>':icon('next',17)}</button>`
}
function archive(){
 render(header('完全掌握','',true)+
 (rows.filter(r=>r.mastered).map(r=>task(r,'已归档 · 点按查看或恢复')).join('')||'<div class="empty">还没有完全掌握的记录</div>'),'archive')
}
function historyText(r,h){
 if(h.type==='skip')return '跳过 · '+span(r,h)
 if(h.type==='defer')return '延期至 '+h.until+' · '+span(r,h)
 return '完成 · '+span(r,h)+(h.missed==null?'':' · 正确率 '+percent(r.count-h.missed,r.count))
}
function eventText(e){return e.type==='undo'?'撤销第 '+(e.k+1)+' 轮的'+verbs[e.action]:e.type==='restore'?'恢复复习':'完全掌握'}
function openRow(id,actNow=false){
 current=findRow(id);let r=current,a=activeRound(r)
 if(actNow&&a)return viewer(true)
 let events=[...r.log.map(h=>[h.day,historyText(r,h)]),...r.events.map(e=>[e.day,eventText(e)])]
 let history=events.sort((a,b)=>b[0].localeCompare(a[0])).map(([day,text])=>line(day,'<div class="grow tiny">'+text+'</div>')).join('')
 let next=future(r).map((p,i)=>'<div class="timeline"><i></i><b>'+shortDate(p.day)+'</b><small>周'+'日一二三四五六'[local(p.day).getDay()]+' '+(p.clock??'已延期')+'</small><span class="grow"></span>'+(i===0&&a?'<b class="blue">待复习</b>':'<small>第 '+(p.k+1)+' 次</small>')+'</div>').join('')
 render(header('学习记录',btn('编辑','edit(current)'),true)+card('<div class="tools">'+tag(r)+'<small>'+shortDate(r.date)+' 学习</small></div><h2 class="note">'+esc(taskTitle(r))+'</h2><small>'+esc([pagesOf(r),ruleText(r)].filter(Boolean).join(' · '))+'</small>'+(r.note?'<p class="note">'+esc(r.note)+'</p>':'')+(r.pics.length?'<div class="gallery">'+r.pics.map((p,i)=>'<button onclick="viewer(false,'+i+')"><img src="'+p.id+'" alt="查看照片"></button>').join('')+'</div>':''))
 +(a?btn('开始复习','viewer(true)','primary')+'<div class="tools">'+btn('延期','postpone()')+btn('跳过本次','skipPrompt()')+'</div>':'')+
 btn(r.mastered?'恢复复习':'标记为已掌握','masterPrompt()','full')+
 (history?'<h3>学习足迹</h3>'+card((r.log.length?btn('撤销最近一次'+verbs[r.log[r.log.length-1].type||'done'],'undoPrompt()'):'')+history):'')+
 '<h3>复习安排</h3>'+card(next||(r.mastered?'完全掌握，已归档':paused(r)?'学科已归档':'已结束'))+
 btn('删除记录','delPrompt()','red full'),'detail')
}
function delPrompt(){sheet('删除这条记录？','关联的复习记录和未被其他任务使用的图片将一并删除。','removeRow()','删除')}
function removeRow(){rows.splice(rows.indexOf(current),1);save();go()}
function undoPrompt(){sheet('撤销最近一次操作？','将恢复之前的安排。','undo()')}
function undo(){rewind(current);save();closeSheet();openRow(current.id)}
function finish(chain=false){
 if(!english(current))return complete(chain)
 sheet('完成复习','这组有 '+current.count+' 个单词，还没记住多少个？<p class="row"><input type="number" min="0" id="miss" aria-label="未记住的单词数" placeholder="选填" oninput="accuracy()"> <b class="blue" id="acc"></b></p><small>留空就不统计本次正确率。</small>',chain?'complete(true)':'complete()',chain?'完成并继续':'确认完成')
}
function accuracy(){let n=+$('#miss').value;$('#acc').textContent=$('#miss').value&&Number.isInteger(n)&&n>=0&&n<=current.count?'正确率 '+percent(current.count-n,current.count):''}
function complete(chain=false){
 let r=current,v=$('#miss'),n=v?.value?+v.value:null
 if(v?.validity.badInput||n!==null&&(!Number.isInteger(n)||n<0||n>r.count))return toast('请填写 0 到 '+r.count+' 的整数')
 if(!act(r,'done',n))return go()
 if(!save())return
 let next=chain&&nextTask(),y=page?0:scrollY,origin=checkOrigin(r.id)
 closeSheet()
 if(next){pulse(true);current=next;viewer(true);return toast('上一组已完成')}
 go();scrollTo(0,y);finishedFeedback(r,false,origin)
}


