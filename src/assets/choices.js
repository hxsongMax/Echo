function subjectBar(value,action,all=false){
 let items=db.subjects.filter(s=>all||!s.archived||s.id===value)
 if(all)items.unshift({id:0,name:'全部',color:'#438af5'})
 const layout=items.some(s=>Array.from(s.name).length>2)?'longNames':items.length>6?'many':items.length===6?'six':''
 return '<div class="subjects '+layout+'" role="group" aria-label="学科">'+items.map(s=>`<button aria-pressed="${value===s.id}" style="--tone:${s.color}" onclick="${action(s.id)}">${s.id?'<i></i>':''}${esc(s.name)}</button>`).join('')+'</div>'
}
function seg(items,val,action){
 return '<div class="segment">'+items.map(([k,n])=>`<button class="${val===k?'chosen':''}" aria-pressed="${val===k}" onclick="${action(k)}">${n}</button>`).join('')+'</div>'
}
function friendly(p){
 let t=db.templates.find(x=>x.name===p.name&&ruleText(x)===ruleText(p))||db.templates.find(x=>ruleText(x)===ruleText(p))
 let name=t?.name||p.name||'自定义'
 if((name==='原版英语'||name==='英语默认')&&p.plan.join()==='1,2,6,14,30')name='英语巩固'
 if(name==='1、2、5、7 天'&&p.plan.join()==='1,2,5,7')name='一周巩固'
 return name
}
function schedulePreview(p,d,stamp,full=false){
 if(!validRule(p)||!validDay(d))return '<small>请检查日期和复习间隔</small>'
 let r={...p,date:d,start:stamp||(d===date()?Date.now():+local(d))}
 let n=Math.min(cap(r),full?9:3),lines=[]
 for(let k=0;k<n;k++){
  let t=due(r,k),ds=date(t)
  let suffix=hourRound(r,k)?pad(t.getHours())+':'+pad(t.getMinutes()):'周'+'日一二三四五六'[t.getDay()]
  lines.push('<div><small>'+(ds.slice(0,4)!==d.slice(0,4)?ds.slice(0,4)+' · ':'')+suffix+'</small><b>'+md(ds)+'</b></div>')
 }
 return '<div class="dates">'+lines.join('')+'</div>'+(cap(r)>n?'<small>'+(p.limit===0?'之后每 '+p.every+' 天复习一次':'共 '+cap(r)+' 次，以上是前 '+n+' 次')+'</small>':'')
}
function updateCard(){
 let d=$('#date')?.value||draft.date
 $('#ruleCard').innerHTML='<div class="tools"><b>'+esc(friendly(draftRule))+'</b>'+(draft.log.length?'':btn('更换 '+icon('next',15),'schemeForm()'))+'</div><small>'+ruleText(draftRule)+'</small>'+schedulePreview(draftRule,d,d===draft.date?draft.start:null)
}
let config,englishRule
function schemeForm(id=-1){
 if(id===-1)sync()
 let p=id===-2?englishRule:id===-1?draftRule:id?db.templates.find(x=>x.id===id):{plan:[1,2,5,7]}
 config={id,p:clone(p),offsets:p.plan.filter(Boolean),hour:p.plan[0]===0,every:p.every||3,limit:p.limit||0,custom:id>=0,editing:0,name:id>=0?p.name||'':''}
 if(!config.offsets.length)config.offsets=[1,2,5,7]
 paintRule()
}
function ruleBase(){return config.id===-1?draft.date:date()}
function paintRule(){
 let c=config,p=c.p,id=c.id,period=!!p.every
 let head='<div class="tools"><h2>'+(id>0?'编辑方案':id===0?'新建方案':c.custom?'自定义复习':'选择复习方案')+'</h2>'+btn('取消','closeSheet()')+'</div>'
 if(c.custom&&id<0)head='<div class="tools">'+btn(icon('back',18)+'方案','config.custom=false;paintRule()')+'<b class="center">自定义复习</b>'+btn('取消','closeSheet()')+'</div>'
 let value='<section class="planView"><small>学习日 · '+md(ruleBase())+'　预计复习日期</small>'+schedulePreview(p,ruleBase(),id===-1&&findRow(draft.id)?.date===draft.date?draft.start:null,true)+'</section>'
 let html=''
 if(!c.custom){
  let match=db.templates.find(t=>t.id===p.id&&ruleText(t)===ruleText(p))||db.templates.find(t=>friendly(t)===friendly(p)&&ruleText(t)===ruleText(p))
  html='<div class="tools"><b>当前 · '+esc(friendly(p))+'</b>'+btn('自定义 '+icon('next',15),'config.custom=true;paintRule()')+'</div>'+value+
   '<h3>常用方案</h3><div class="presetGrid">'+db.templates.map(t=>btn('<b>'+esc(friendly(t))+'</b><small>'+ruleText(t)+'</small>','pickRule('+t.id+')',match===t?'picked':'')).join('')+'</div>'
 }else{
  let controls=period?line('每隔几天复习',counter('every',c.every))+line('一直复习到掌握','<input type="checkbox" '+(!c.limit?'checked':'')+' onchange="config.limit=this.checked?0:5;rebuildRule()">')+(c.limit?line('共复习几次',counter('limit',c.limit)):''):
  '<h3>学完后的第几天复习？</h3><div class="chips">'+c.offsets.map(n=>'<div class="'+(c.editing===n?'focus':'')+'">'+btn(n+' 天','editDay('+n+')')+btn('×','dropDay('+n+')')+'</div>').join('')+'</div>'+
  '<div class="addDay row"><input id="newDay" type="number" min="1" max="3650" placeholder="输入天数" value="'+(c.editing||'')+'" onkeydown="if(event.key===\'Enter\')putDay()">'+btn(c.editing?'修改天数':'＋ 添加','putDay()','wide')+'</div><small>点天数修改，点 × 移除</small>'
  html=
   seg([[0,'指定日期间隔'],[1,'固定周期']],+period,n=>'config.p.every='+(n?'config.every':'null')+';rebuildRule()')+
   controls+value+
   (!period?line('学习 1 小时后也复习','<input type="checkbox" '+(c.hour?'checked':'')+' onchange="config.hour=this.checked;rebuildRule()">'):'')+
   (id>=0?line('方案名称',nameField()):'<details '+(c.keep?'open':'')+'><summary>保存为常用方案</summary>'+nameField()+'<small>填写名称即可保存，留空只应用本次设置。</small></details>')+
   (id>0?btn('删除方案','removeScheme('+id+')','red full'):'')+btn(id<0?'使用这个方案':'保存方案','commitRule()','primary sticky')
 }
 let shown=!modal.hidden
 let y=modal.querySelector('.planner .chips,.planner .stepper')?modal.querySelector('.planner').scrollTop:0
 modal.innerHTML='<div class="sheet planner">'+head+html+'</div>';modal.hidden=false
 if(shown)modal.firstChild.style.animation='none'
 if(c.custom)modal.firstChild.scrollTop=y
}
function nameField(){return '<input id="ruleName" placeholder="例如 期末复习" maxlength="32" value="'+esc(config.name)+'" oninput="config.name=this.value;config.keep=true">'}
function counter(k,n){
 return '<div class="stepper">'+btn('−',"stepPlan('"+k+"',-1)")+'<input type="number" id="'+k+'" min="1" value="'+n+'" onchange="stepPlan(\''+k+'\',0)">'+btn('＋',"stepPlan('"+k+"',1)")+'</div>'
}
function stepPlan(k,s){
 let n=s?config[k]+s:+$('#'+k).value
 let max=k==='every'?3650:Math.floor(2600000/config.every)
 if(!Number.isInteger(n)||n<1||n>max){$('#'+k).value=config[k];return toast('请输入 1 至 '+max+' 的整数')}
 config[k]=n
 if(s)return rebuildRule()
 config.p={every:config.every,limit:config.limit,plan:[]}
 $('.planView').innerHTML=schedulePreview(config.p,ruleBase(),null,true)
}
function editDay(n){config.editing=config.editing===n?0:n;paintRule();if(config.editing)$('#newDay').select()}
function dropDay(n){
 if(config.offsets.length===1)return toast('请至少保留一个复习日')
 config.offsets=config.offsets.filter(x=>x!==n);config.editing=0;rebuildRule()
}
function putDay(){
 let n=+$('#newDay').value,c=config
 if(!Number.isInteger(n)||n<1||n>3650)return toast('请输入 1 至 3650 的整数')
 if(c.offsets.includes(n)&&c.editing!==n)return toast('这一天已经选过了')
 c.offsets=c.offsets.filter(x=>x!==c.editing).concat(n).sort((a,b)=>a-b)
 c.editing=0;rebuildRule()
}
function rebuildRule(){
 let c=config
 c.p=c.p.every?{every:c.every,limit:c.limit,plan:[]}:{plan:c.hour?[0,...c.offsets]:c.offsets.slice()}
 paintRule()
}
function pickRule(id){config.p=clone(db.templates.find(t=>t.id===id));config.name='';commitRule()}
function commitRule(){
 let {p,id,name}=config
 if(!validRule(p))return toast('请检查天数和次数')
 if($('#newDay')?.value&&+$('#newDay').value!==config.editing)return toast('请先确认天数')
 name=name.trim()
 if(name||id>=0){
  if(!name||db.templates.some(t=>t.id!==id&&t.name===name))return toast('请填写一个新的方案名称')
  p={...p,name,id:id>0?id:nextId(db.templates)}
  if(id>0){
   db.templates[db.templates.findIndex(t=>t.id===id)]=p
   for(let s of db.subjects)if(s.last?.id===id)s.last=clone(p)
  }else db.templates.push(p)
  if(!save())return
 }
 closeSheet()
 if(id===-1){draftRule=p;updateCard()}
 else if(id===-2){englishRule=p;$('#englishPlan').textContent=ruleText(p)}
 else plans()
}

// Inline fields share the app palette, including when Android is in a different theme.
let picker=null
function fields(root){
 for(let el of root.querySelectorAll('input[type=date],input[type=time],input[type=color]')){
  if(el.hidden)continue
  el.hidden=true
  let b=document.createElement('button')
  b.className='field'
  el.after(b)
  function display(){
   b.textContent=el.type==='date'?(el.value?el.value===date()?'今天 · '+md(el.value):el.value.replaceAll('-',' / '):'选择日期'):el.type==='time'?el.value:'选择颜色'
   if(el.type==='color')b.style.borderLeft='12px solid '+el.value
  }
  display()
  b.onclick=()=>{picker={el,display,month:local((el.value||date()).slice(0,8)+'01')};paintPicker()}
 }
}
function paintPicker(){
 let {el,month:m}=picker,html=''
 if(el.type==='date'){
  let first=date(m),days='日一二三四五六'.split('').map(x=>'<b>'+x+'</b>').join('')+'<span></span>'.repeat(m.getDay())
  for(let d=first;d.slice(0,7)===first.slice(0,7);d=add(d,1)){
   let disabled=d<(el.min||'1900-01-01')||d>(el.max||'9999-12-31')
   days+=disabled?'<span class="mutedDay">'+Number(d.slice(8))+'</span>':btn(+d.slice(8),"takeField('"+d+"')",d===el.value?'day sel':'day')
  }
  html='<div class="tools">'+btn('«','jump(-12)')+btn(icon('back'),'jump(-1)')+'<b>'+m.getFullYear()+' 年 '+(m.getMonth()+1)+' 月</b>'+btn(icon('next'),'jump(1)')+btn('»','jump(12)')+'</div><div class="week">'+days+'</div>'+btn(el.min>date()?'明天':'今天',"takeField('"+(el.min>date()?add(date(),1):date())+"')")
 }else if(el.type==='time'){
  let [h,n]=el.value.split(':')
  html='<h2>提醒时间</h2><div class="clockbox"><input type="number" id="hh" value="'+h+'"> 时 <input id="mm" type="number" value="'+n+'"> 分</div>'+btn('确定','setClock()','primary')
 }else{
  html='<h2>学科颜色</h2><div class="swatches">'+['#efb518','#2286ee','#9361e8','#17ac78','#ec674c','#d45a93','#1aa5b7','#64748b'].map(c=>btn('<i style="background:'+c+'"></i>',"takeField('"+c+"')")).join('')+'</div><input id="hex" value="'+el.value+'" maxlength="7">'+btn('使用色值',"takeField($('#hex').value)") 
 }
 let box=$('#picker')||document.body.appendChild(document.createElement('div'))
 box.id='picker';box.innerHTML='<div class="sheet">'+html+btn('取消','endPicker()','full')+'</div>'
 box.onclick=e=>{if(e.target===box)endPicker()}
}
function jump(n){let m=picker.month;if(m.getFullYear()+Math.floor((m.getMonth()+n)/12)<1900||m.getFullYear()+Math.floor((m.getMonth()+n)/12)>9999)return;m.setMonth(m.getMonth()+n);paintPicker()}
function setClock(){
 let h=$('#hh').value,m=$('#mm').value
 if(!/^\d{1,2}$/.test(h)||h>23||!/^\d{1,2}$/.test(m)||m>59)return toast('请填写正确的小时和分钟')
 takeField(pad(+h)+':'+pad(+m))
}
function takeField(v){
 let {el,display}=picker
 if(el.type==='color'&&!/^#[0-9a-f]{6}$/i.test(v))return toast('请输入 6 位颜色值')
 el.value=v;display();endPicker();el.dispatchEvent(new Event('change'))
}
function endPicker(){picker=null;$('#picker')?.remove()}
modal.addEventListener('click',e=>{if(e.target===modal)closeSheet()})
function colorMode(m){
 $('#theme').value=m
 $('#modes').innerHTML=seg([['auto','跟随系统'],['light',icon('sun',16)+'浅色'],['dark',icon('moon',16)+'深色']],m,x=>"colorMode('"+x+"')")
 let old=db.theme;db.theme=m;theme();db.theme=old
}
