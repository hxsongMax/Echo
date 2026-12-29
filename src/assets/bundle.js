// Only the fields in the wire format cross devices. Never serialize the learner's record.
Object.assign(paths,{
 scan:'M3 9V5Q3 3 5 3H9M15 3H19Q21 3 21 5V9M21 15V19Q21 21 19 21H15M9 21H5Q3 21 3 19V15M3 12H21',
 qr:'M3 3H9V9H3ZM15 3H21V9H15ZM3 15H9V21H3ZM14 14H17V17H14ZM21 14V16M14 21H16M20 19V21H21',
 parcel:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 4.3L16.8 9.4',
 undo:'M4 4V10H10M4 10C8 2 21 4 21 13C21 21 11 23 6 17'
})
let outgoing={name:'',items:[]},packEdit=null,posters=[],inbox,selection
const formatFail=()=>{throw Error('格式不正确')}
function wireText(v,max,required=false){
 if(typeof v!=='string'||v.length>max||required&&!v.trim()||/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v.replace(/\r\n?/g,'\n')))formatFail()
 return v.trim()
}
function parseTask(v){
 if(!v||typeof v!=='object'||Array.isArray(v))formatFail()
 const s=wireText(v.s,20,true),d=v.d
 if(!validDay(d)||d<'1900-01-01'||d>'2199-12-31')formatFail()
 if(v.c!==undefined&&(typeof v.c!=='string'||!/^#[0-9a-f]{6}$/i.test(v.c)))formatFail()
 if(v.w!==undefined&&(!Number.isInteger(v.w)||v.w<1||v.w>99999||s!=='英语'))formatFail()
 let rule
 if(v.e!==undefined){
  if(v.p!==undefined||!Number.isInteger(v.e))formatFail()
  rule={every:v.e,limit:v.l===undefined?0:v.l,plan:[]}
 }else{
  if(v.l!==undefined||!Array.isArray(v.p)||v.p.length>64)formatFail()
  rule={plan:v.p}
 }
 if(!validRule(rule))formatFail()
 return {s,c:v.c||'#458de5',date:d,title:wireText(v.t===undefined?'':v.t,120,!v.w),count:v.w||1,
   words:!!v.w,pages:wireText(v.g===undefined?'':v.g,48),note:wireText(v.n===undefined?'':v.n,600),...rule}
}
function packTask(r){
 const subj=subject(r)
 const item={s:r.subject===1?'英语':subj.name,c:subj.color,d:r.date,t:r.title}
 if(english(r))item.w=r.count
 if(r.note)item.n=r.note
 if(r.pages)item.g=r.pages
 if(r.every){item.e=r.every;item.l=r.limit}else item.p=r.plan
 parseTask(item)
 return item
}
function packCopy(r){
 let d={subject:r.subject,title:r.title,count:r.count,topic:!!r.topic,date:r.date,note:r.note,pages:r.pages,
   log:[],done:0,events:[],pending:[],pics:[]}
 stampRule(d,{...r,name:r.scheme})
 return d
}
function packPage(){
 packEdit=null;closeSheet()
 let a=outgoing.items
 let list=a.map((r,i)=>`<div class="cargo">
  <button class="openTask grow" onclick="edit(outgoing.items[${i}],${i})">${tag(r)}<span class="grow"><b>${esc(taskTitle(r))}</b>
  <small>${shortDate(r.date)} · ${ruleText(r)}</small>${r.note||r.pages?'<small>'+esc([pagesOf(r),r.note].filter(Boolean).join(' · '))+'</small>':''}</span></button>
  <button class="remove" aria-label="移除任务" onclick="outgoing.items.splice(${i},1);packPage()">×</button></div>`).join('')
 render(header('分享任务包',a.length?btn('清空',"clearPackPrompt()"):'',true)+
 `<section class="card sender"><span class="parcel">${icon('parcel',27)}</span><div class="grow"><small>任务包名称</small><input id="packName" maxlength="32" placeholder="例如 本周重点" value="${esc(outgoing.name)}" oninput="outgoing.name=this.value"></div></section>
 <div class="addPair">${btn(icon('plus',19)+'新建或批量添加','edit(null,-1)')+btn(icon('layers',19)+'从记录选择','pickRows()')}</div>
 <h3 class="sectionTitle">待分享<span>${a.length} 项</span></h3>
 ${list?'<div class="stack">'+list+'</div>':'<div class="empty">'+icon('qr',35)+'<b>添加要分享的学习内容</b><small>每个任务可以有自己的复习安排</small></div>'}
 <small class="privacy">任务码包含页码和备注，分享前请检查个人信息。不会附带照片、个人资料或学习进度。</small>
 <div class="fixed"><button class="primary" onclick="makeCodes()" ${a.length?'':'disabled'}>${icon('qr',19)}生成任务码</button></div>`,'pack')
}
function clearPackPrompt(){
 sheet('清空任务包？','本机学习记录不会受影响。',"outgoing={name:'',items:[]};packPage()",'清空')
}
function putPack(d,items){
 if(packEdit<0&&outgoing.items.length+items.length>100)return toast('每个任务包最多放 100 项')
 const list=items.map(x=>{const row=packCopy({...d,plan:[],count:x.count,title:x.title});stampRule(row,draftRule);return row})
 try{list.forEach(packTask)}catch(e){return packLimit()}
 if(packEdit<0)outgoing.items.push(...list)
 else outgoing.items[packEdit]=list[0]
 packPage()
}
function packLimit(){
 sheet('请缩短内容','标题最多 120 字，备注 600 字，页码 48 字，复习日最多 64 个。可分成几项添加。','closeSheet()','知道了')
}
function pickRows(){
 if(!rows.length)return toast('还没有学习记录，可以直接新建')
 selection=new Set()
 render(header('选择已有任务','',true)+'<input class="full" id="searchPack" placeholder="搜索学科、标题或日期" oninput="showRows()"><div class="stack" id="candidates"></div><div class="fixed">'+btn('加入任务包','takeRows()','primary')+'</div>','packSelect')
 showRows()
}
function showRows(limit=40){
 const q=$('#searchPack').value.trim().toLowerCase()
 const a=rows.filter(r=>[subject(r).name,label(r),r.date].join(' ').toLowerCase().includes(q))
 $('#candidates').innerHTML=a.slice(0,limit).map(r=>`<label class="cargo">${tag(r)}<span class="grow">${esc(taskTitle(r))}<small>${shortDate(r.date)}${r.note?' · 含备注':''}</small></span>
 <input type="checkbox" class="choose" ${selection.has(r)?'checked':''} onchange="chooseRow(${r.id},this)"></label>`).join('')+(a.length>limit?btn('查看更多','showRows('+(limit+40)+')','full'):'')||'<div class="empty">没有匹配的记录</div>'
}
function chooseRow(id,el){
 const r=findRow(id)
 if(el.checked)selection.add(r);else selection.delete(r)
 $('.fixed .primary').textContent='加入任务包'+(selection.size?' · '+selection.size:'')
}
function takeRows(){
 if(!selection.size)return toast('请先选择任务')
 if(selection.size+outgoing.items.length>100)return toast('每个任务包最多放 100 项')
 try{selection.forEach(packTask)}catch(e){return packLimit()}
 outgoing.items.push(...Array.from(selection,packCopy));packPage()
}
function makeCodes(){
 if(!outgoing.items.length)return
 const name=outgoing.name.trim()||'学习任务'
 let items
 try{wireText(name,32,true);items=outgoing.items.map(packTask)}catch(e){return packLimit()}
 const encode=a=>Echo.wire(JSON.stringify({v:1,name,items:a}))
 // Probe in increasing chunks, then bisect only the last chunk. Each part can be read alone.
 posters=[]
 for(let start=0;start<items.length;){
  let end=start,high=items.length,wire=''
  while(end<high){
   let mid=Math.ceil((end+high)/2),candidate=encode(items.slice(start,mid))
   if(candidate){end=mid;wire=candidate}else high=mid-1
  }
  if(end===start)return toast('第 '+(start+1)+' 项太长，请缩短备注或拆分内容')
  posters.push({wire,name,items:items.slice(start,end)});start=end
 }
 showCode(0)
}
function showCode(i){
 const {wire,name,items}=posters[i]
 const bits=Echo.matrix(wire),n=Math.sqrt(bits.length)
 if(!n||!Number.isInteger(n))return toast('生成失败，请减少单项内容')
 render(header('任务二维码','',true)+
  (posters.length>1?`<div class="tools parts"><button onclick="showCode(${i-1})" ${i?'':'disabled'}>${icon('back',18)}上一张</button><b>${i+1} / ${posters.length}</b><button onclick="showCode(${i+1})" ${i+1===posters.length?'disabled':''}>下一张${icon('next',18)}</button></div>`:'')+
  '<canvas id="poster" width="1080" height="1512" aria-label="任务二维码海报"></canvas><small class="center">'+(posters.length>1?'内容较多，已分成 '+posters.length+' 张。请逐张保存或分享。':'打开 Echo 首页扫码，或从相册识别')+'</small>'+
  '<div class="fixed addPair">'+btn(icon('download',19)+'保存本张','sendCode(false)','wide')+btn(icon('share',19)+'分享本张','sendCode(true)','primary')+'</div>','poster')
 const ctx=$('#poster').getContext('2d')
 landscape(ctx,1080,540,false,false)
 ctx.fillStyle='#ecf5ff';ctx.fillRect(0,510,1080,1002)
 let g=ctx.createLinearGradient(0,250,0,520);g.addColorStop(0,'#ecf5ff00');g.addColorStop(1,'#ecf5ff')
 ctx.fillStyle=g;ctx.fillRect(0,250,1080,270)
 ctx.save();ctx.translate(80,84);ctx.fillStyle='#0b81fa';ctx.fill(new Path2D(markFace))
 ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.stroke(new Path2D(markTick));ctx.restore()
 function text(s,x,y,sz,col,w=920){
  ctx.font='600 '+sz+'px sans-serif';ctx.fillStyle=col;ctx.fillText(s,x,y,w)
 }
 text('Echo   /   学习任务',166,134,46,'#1e4870')
 text((i+1)+'  /  '+posters.length,855,134,39,'#17528d',150)
 let chars=Array.from(name)
 if(chars.length>16){text(chars.slice(0,16).join(''),80,235,54,'#112b50');text(chars.slice(16).join(''),80,304,54,'#112b50')}
 else text(name,80,276,68,'#112b50')
 ctx.fillStyle='white';ctx.fillRect(72,364,936,936)
 const unit=Math.floor(922/n),x0=Math.round(540-unit*n/2),y0=x0+292
 ctx.fillStyle='#07192d'
 for(let j=0;j<bits.length;j++)if(bits[j]==='1')ctx.fillRect(x0+j%n*unit,y0+Math.floor(j/n)*unit,unit,unit)
 ctx.textAlign='center'
 text(new Set(items.map(v=>v.s)).size+' 门学科    ·    '+items.length+' 项任务',540,1382,45,'#153859')
 text('使用 Echo 扫码接收',540,1450,35,'#527295')
}
function sendCode(share){
 const canvas=$('#poster')
 if(!canvas||!Echo.beginImage(canvas.height)||!Echo.appendImage(canvas.toDataURL().split(',')[1])||!(share?Echo.sendImage():Echo.savePoster()))toast('生成图片失败，请检查剩余空间')
}


function batchLink(){
 const set=undoable()
 return set.length?prefRow('undo','撤销上次导入','undoImportPrompt()',set.length+' 项'):''
}
function scanSheet(reason=''){
 closeSheet()
 sheet('接收任务',(reason?'<p class="red">'+esc(reason)+'</p>':'')+
  '<div class="scanIntro">'+icon('scan',40)+'<span>扫描 Echo 任务码<small>先预览内容，再选择要导入的任务</small></span></div>'+
  prefRow('pic','从相册识别','closeSheet();Echo.pick(6)')+batchLink(),
  'closeSheet();Echo.pick(5)','打开相机')
}
function scanError(reason){scanSheet(reason||'这不是可用的 Echo 任务码，请检查后重试')}
function receivePack(text){
 try{
  const v=JSON.parse(text)
  if(v?.v!==1||!Array.isArray(v.items)||v.items.length<1||v.items.length>100)formatFail()
  inbox={name:wireText(v.name,32,true),items:v.items.map(parseTask),override:'',ignore:new Set()}
 }catch(e){return scanError()}
 closeSheet();pulse(true)
 render(header('接收任务','',true)+
  `<section class="card delivery"><span class="parcel">${icon('parcel',29)}</span><div class="grow"><small>已识别 · ${inbox.items.length} 项</small><h2>${esc(inbox.name)}</h2></div>${icon('check',22)}</section>
  ${card(line('统一学习日期','<input type="checkbox" id="uniform" onchange="changeBase(this.checked)">')+
    '<div hidden id="newBase">'+line('学习日期','<input type="date" id="baseDate" max="'+date()+'" value="'+date()+'" onchange="changeBase(true)">')+'</div>')}
  <div class="tools"><b id="packSummary"></b>${btn('全选','toggleInbox()','selectAll')}</div>
  <div class="stack" id="inbox"></div><small class="privacy" id="caveat"></small>
  <div class="fixed">${btn('导入','commitPack()','primary')}</div>`,'receive')
 paintInbox()
}
function changeBase(yes){
 $('#newBase').hidden=!yes
 inbox.override=yes?$('#baseDate').value:''
 paintInbox()
}
function resolveSubject(item){
 return db.subjects.find(s=>item.s==='英语'?s.id===1:s.name===item.s)
}
function identity(r,s,day,words){
 return JSON.stringify([s,day,r.title.trim().toLowerCase().replace(/\s+/g,' '),words?r.count:0,r.pages.trim(),r.note.trim()])
}
function assess(){
 let known=new Set(),scanned=new Set()
 for(let r of rows){
  const s=subject(r).name
  known.add(identity(r,s,r.date,english(r)))
  if(r.qrDate)scanned.add(identity(r,s,r.qrDate,english(r)))
 }
 let futureItems=0,duplicates=0,archived=0
 inbox.items.forEach(item=>{
  let subj=resolveSubject(item),name=subj?.name||item.s
  const day=inbox.override||item.date,key=identity(item,name,day,item.words),original=identity(item,name,item.date,item.words)
  if(subj?.archived){item.reason='学科已归档';archived++}
  else if(day>date()){item.reason='请调整日期';futureItems++}
  else if(known.has(key)||scanned.has(original)){item.reason='重复';duplicates++}
  else{known.add(key);item.reason=''}
 })
 return {futureItems,duplicates,archived}
}
function paintInbox(){
 const {futureItems,duplicates,archived}=assess()
 $('#inbox').innerHTML=inbox.items.map((r,i)=>{
  const s=resolveSubject(r),title=[r.title,r.words?r.count+' 词':''].filter(Boolean).join(' · ')
  return `<label class="cargo ${r.reason?'blocked':''}"><span class="subjectTag" style="--tone:${s?.color||r.c}">${esc(s?.name||r.s)}</span>
    <span class="grow"><b>${esc(title)}</b><small>${shortDate(inbox.override||r.date)} 学习${r.pages?' · '+esc(pagesOf(r)):''}${s?'':' · 新学科'}</small><small>${ruleText(r)}</small>${r.note?'<small class="note">'+esc(r.note)+'</small>':''}</span>
    ${r.reason?'<small>'+r.reason+'</small>':'<input type="checkbox" class="choose" onchange="setImport('+i+',this.checked)" '+(inbox.ignore.has(i)?'':'checked')+'>'}</label>`
 }).join('')
 $('#caveat').textContent=[duplicates?'已跳过 '+duplicates+' 项重复内容。':'',futureItems?'包含未来任务，请将学习日期改为今天或更早。':'',archived?'可在设置中恢复已归档学科后重扫。':'','导入后按学习日期安排复习，可在「我的」撤销上次导入。'].join('')
 updateImport()
}
function setImport(i,yes){if(yes)inbox.ignore.delete(i);else inbox.ignore.add(i);updateImport()}
function selectedTasks(){return inbox.items.filter((r,i)=>!r.reason&&!inbox.ignore.has(i))}
function updateImport(){
 const n=selectedTasks().length,all=inbox.items.filter(x=>!x.reason).length
 $('#packSummary').textContent='已选 '+n+' 项'
 $('.selectAll').textContent=n===all?'取消全选':'全选'
 $('.selectAll').disabled=!all
 $('.fixed .primary').textContent=n?'导入 '+n+' 项':all?'请选择任务':'没有可导入的任务'
 $('.fixed .primary').disabled=!n
}
function toggleInbox(){
 inbox.ignore.clear()
 if($('.selectAll').textContent==='取消全选')inbox.items.forEach((r,i)=>{if(!r.reason)inbox.ignore.add(i)})
 paintInbox()
}
function commitPack(){
 if(page!=='receive')return
 assess()
 const list=selectedTasks(),first=!rows.length
 if(!list.length)return paintInbox()
 const stamp=Date.now(),id=nextId(rows),batch={id,subjects:[],count:list.length}
 const entries=list.map((item,i)=>{
  let s=resolveSubject(item)
  if(!s){
   s={id:nextId(db.subjects),name:item.s,color:item.c,archived:false}
   db.subjects.push(s);batch.subjects.push(clone(s))
  }
  const d=inbox.override||item.date
  const r={id:id+i,bundleId:id,qrDate:item.date,subject:s.id,topic:s.id===1&&!item.words,
   date:d,start:d===date()?stamp:+local(d),title:item.title,count:item.count,note:item.note,pages:item.pages,
   pics:[],log:[],pending:[],events:[],done:0}
  stampRule(r,item)
  return r
 })
 rows.unshift(...entries);db.lastImport=batch
 if(!save())return
 inbox=null;homeSubject=0;go(0);pulse(true)
 const badge=document.createElement('button')
 badge.id='received';badge.innerHTML=icon('check',20)+'已导入 '+entries.length+' 项 <b>撤销</b>'
 badge.onclick=()=>{badge.remove();undoImportPrompt()}
 document.body.append(badge)
 setTimeout(()=>badge.remove(),5200)
 if(first&&(db.notify||db.morning))Echo.ask()
}
function undoable(){
 const id=db.lastImport?.id
 return Number.isSafeInteger(id)?rows.filter(r=>r.bundleId===id&&!r.log.length&&!r.events.length&&!r.pics.length&&!r.mastered):[]
}
function undoImportPrompt(){
 const n=undoable().length
 if(!n)return toast('没有可撤销的任务')
 sheet('撤销导入的 '+n+' 项？','已经编辑或复习过的任务会保留。','undoImport()','撤销导入')
}
function undoImport(){
 const a=new Set(undoable())
 if(!a.size)return closeSheet()
 for(let i=rows.length-1;i>=0;i--)if(a.has(rows[i]))rows.splice(i,1)
 for(let s of Array.isArray(db.lastImport.subjects)?db.lastImport.subjects:[]){
  const i=db.subjects.findIndex(x=>x.id===s?.id&&x.id>4&&JSON.stringify(x)===JSON.stringify(s))
  if(i>=0&&!rows.some(r=>r.subject===s.id)){
   db.subjects.splice(i,1)
   if(homeSubject===s.id)homeSubject=0
   if(statFilter===s.id)statFilter=0
   if(filterId===s.id)filterId=0
  }
 }
 delete db.lastImport
 if(save()){go();toast('已撤销 '+a.size+' 项')}
}

