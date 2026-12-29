const $=s=>document.querySelector(s), main=$('main'),nav=$('nav'),modal=$('aside')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={home:'M3 10L12 3L21 10V20H15V14H9V20H3Z',cal:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M7 3V7M17 3V7M3 10H21M8 15H9M14 15H15',stats:'M4 20V12H7V20ZM11 20V4H14V20ZM18 20V8H21V20Z',set:'M10 2H14L15 5L18 6L21 6L23 10L20 12L21 16L18 20L15 19L13 22H10L8 19L5 20L2 16L4 12L2 9L5 5L8 6ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',wave:'M3 10Q6 12 3 14M8 6Q14 12 8 18M13 2Q23 12 13 22',plus:'M12 4V20M4 12H20',back:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',check:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M8 12L11 15L16 9',camera:'M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',pic:'M3 3H21V21H3ZM3 17L9 11L15 17L18 14L21 17M15 8H16'}
const icon=(k,n=22)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const btn=(s,f,c='')=>`<button class="${c}" onclick="${f}">${s}</button>`, card=s=>'<section class="card">'+s+'</section>', line=(l,r)=>`<div class="line"><span>${l}</span>${r}</div>`
const pad=x=>String(x).padStart(2,'0'),date=(t=new Date())=>[t.getFullYear(),pad(t.getMonth()+1),pad(t.getDate())].join('-'),local=d=>new Date(d+'T00:00:00'),add=(d,n)=>{let t=local(d);t.setDate(t.getDate()+n);return date(t)},md=d=>+d.slice(5,7)+'月'+ +d.slice(8)+'日'
const rawData=Echo.read()
let db=JSON.parse(rawData||'null')||{version:1,rows:[],days:[1,2,6,14,30],hour:false,goal:1600,exam:EXAM_DATE,examOn:false,notify:true,time:'21:00',theme:'auto'}
const migrating=db.version===1||!db.exam
migrate(db)
let tab=0,page='',selected=date(),current,draft,reviewing,tm,last=''
const rows=db.rows, sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),percent=(n,t)=>t?Math.round(100*n/t)+'%':'—'
function save(){if(!Echo.save(JSON.stringify(db))){alert('未能保存，请检查可用空间');location.reload();return false}return true}
function toast(s){clearTimeout(tm);$('#msg').textContent=s;tm=setTimeout(()=>$('#msg').textContent='',2300)}
function busy(v){$('#loading').hidden=!v}
function sheet(title,s,go,label='确定'){
 modal.innerHTML=`<div class="sheet"><h2>${title}</h2><div class="sheetBody">${s}</div>${btn(label,go,label==='删除'?'primary danger':'primary')}${btn('取消','closeSheet()','full')}</div>`
 modal.hidden=false;fields(modal)
}
function closeSheet(){modal.hidden=true;modal.innerHTML=''}
function theme(){
 let dark=db.theme==='dark'||db.theme==='auto'&&(Echo.night?Echo.night():matchMedia('(prefers-color-scheme:dark)').matches)
 if(dark!==document.body.classList.contains('dark')){
  document.body.classList.toggle('dark',dark);drawViews()
 }
 Echo.bars(dark)
}
matchMedia('(prefers-color-scheme:dark)').addListener(theme)
Object.assign(paths,{tick:'M5 12.5l4.5 4.5L19 7',today:'M6 4H18Q21 4 21 7V18Q21 21 18 21H6Q3 21 3 18V7Q3 4 6 4ZM7 2V6M17 2V6M8 13L11 16L16 10',person:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19C4 11 20 11 20 19V21Z',cal:'M6 4H18Q21 4 21 7V18Q21 21 18 21H6Q3 21 3 18V7Q3 4 6 4ZM7 2V6M17 2V6M3 9H21'})
function render(html,p=''){
 $('#received')?.remove()
 const prev=main.dataset.page,viewName=p||['home','calendar','stats'][tab]
 const y=prev===viewName&&!p?scrollY:0
 const sx=prev===viewName?main.querySelector('.subjects')?.scrollLeft||0:0
 document.body.classList.remove('fullscreen');page=p;nav.hidden=!!p;clearFeedback()
 updateDock()
 main.className=p?'inner':'';main.dataset.page=viewName;main.innerHTML=html
 fields(main);drawViews()
 let filters=main.querySelector('.subjects')
 if(filters){
  filters.scrollLeft=sx
  let active=filters.querySelector('[aria-pressed=true]')
  if(active){
   let gap=active.getBoundingClientRect().left-filters.getBoundingClientRect().left
   if(gap<0||gap+active.offsetWidth>filters.clientWidth)filters.scrollLeft+=gap-(filters.clientWidth-active.offsetWidth)/2
  }
 }
 pageMotion(prev,viewName)
 scrollTo(0,y)
}
function header(t,right=btn(icon('set'),'settings()'),backward=false){
 return '<header>'+(backward?'<button class="back" onclick="back()" aria-label="返回">'+icon('back')+'</button>':'')+'<h2 class="grow">'+t+'</h2>'+right+'</header>'
}
function go(i=tab){tab=i;closeSheet();theme();[home,calendar,stats][tab]();last=signature()}
function back(){if(page==='welcome')return Echo.exit();if(picker)return endPicker();if(!$('#loading').hidden)return;if(!modal.hidden)closeSheet();else if(document.body.classList.contains('fullscreen'))toggleFull();else if(page==='packSelect'||page==='poster'||page==='edit'&&packEdit!==null)packPage();else if(page==='crop')endCrop();else if(page==='preview')editor();else if(['subjects','plans','archive'].includes(page))settings();else if(page)go();else if(tab)go(0);else Echo.exit()}
function signature(){return date()+dayPart()+(new Date().getHours()>=18)+':'+rows.map(r=>through(r)).join(',')}
function tick(){if(!page&&modal.hidden&&last!==signature())go()}
function prefRow(k,title,action,info=''){
 return btn(icon(k,20)+'<span class="grow">'+title+'</span>'+(info?'<small>'+info+'</small>':'')+icon('next',16),action,'prefRow')
}
function settings(){
 englishRule=ruleFor(1)
 function alarm(title,id,clock){
  return `<div class="line alarm"><label class="grow" for="${id}">${title}</label><input type="time" id="${clock}" value="${db[clock]}"><input id="${id}" aria-label="${title}" type="checkbox" ${db[id]?'checked':''}></div>`
 }
 render(header('设置','',true)+
  card(prefRow('layers','学科与顺序','subjects()')+prefRow('clock','复习方案','plans()')+prefRow('check','已掌握','archive()','查看归档')+
  '<details class="englishPref"><summary>英语默认方案</summary>'+btn('<span id="englishPlan">'+ruleText(englishRule)+'</span>'+icon('next',16),'schemeForm(-2)','full')+'</details>')+
  '<h3>学习提醒</h3>'+card(alarm('今日计划','morning','am')+alarm('剩余任务','notify','time')+prefRow('bell','系统通知设置','Echo.notifications()')+
  '<small>收不到提醒时，请允许 Echo 发送通知并在后台运行。</small>')+
  '<h3>目标与外观</h3>'+card(line('英语词汇目标','<div><input id="goal" aria-label="英语词汇目标" type="number" value="'+db.goal+'"> 词</div>')+
  line('考试倒计时',`<input type="checkbox" id="examOn" ${db.examOn?'checked':''} onchange="document.getElementById('examFields').hidden=!this.checked">`)+
  `<div id="examFields" ${db.examOn?'':'hidden'}>`+line('考试名称',`<input id="examName" maxlength="16" value="${esc(db.examName)}">`)+line('考试日期',`<input type="date" id="examDate" value="${esc(db.exam)}">`)+'</div>' +line('动态风景','<input type="checkbox" id="live" '+(db.live!==false?'checked':'')+'>')+'<div id="modes"></div><input hidden id="theme">')+
  '<h3>数据备份</h3>'+card(prefRow('upload','导出备份','save()&&Echo.pick(3)','ZIP')+prefRow('download','从备份恢复','Echo.pick(4)')+
  '<small>备份包含学习记录、方案、设置和照片。</small>')+'<small class="center">Echo 3.0.1</small>'+
  '<div class="fixed">'+btn('保存设置','applySettings()','primary')+'</div>','settings')
 colorMode(db.theme)
}
function validPlan(a){return Array.isArray(a)&&a.length&&a.every((v,i)=>Number.isInteger(v)&&v>0&&v<=3650&&(!i||v>a[i-1]))}
function applySettings(){
 let days=englishRule.every?db.days:englishRule.plan.filter(Boolean),goal=+$('#goal').value,time=$('#time').value
 if(!validPlan(days))return toast('请按递增顺序填写 1–3650 的整数')
 if(!Number.isInteger(goal)||goal<1||goal>9999999||!time||!$('#am').value)return toast('请检查目标和时间')
 const examOn=$('#examOn').checked,examName=$('#examName').value.trim()||db.examName,exam=$('#examDate').value
 if(!validDay(exam)||examOn&&!$('#examName').value.trim())return toast('请填写考试名称和日期')
 db.subjects.find(s=>s.id===1).last=clone(englishRule)
 Object.assign(db,{morning:$('#morning').checked,am:$('#am').value,days,goal,time,notify:$('#notify').checked,hour:englishRule.every?db.hour:englishRule.plan[0]===0,live:$('#live').checked,theme:$('#theme').value,exam,examName,examOn})
 save();go();if(db.notify||db.morning)Echo.ask();toast('设置已保存')
}

function validate(s){
 try{
  let d=migrate(JSON.parse(s))
  if(!validData(d))throw Error()
  sheet('恢复 '+d.rows.length+' 条学习记录？',d.subjects.length+' 门学科，含复习方案和图片。确认后将替换本机数据。','Echo.accept()','恢复并替换')
 }catch(e){toast('备份不完整或格式不受支持，未替换原数据')}
}
addEventListener('DOMContentLoaded',()=>{
 if(migrating&&rawData){
  if(!validData(db)){main.textContent='旧数据校验未通过，已保留原数据。';return}
  if(!save())return
 }
 if(rawData)go();else welcome()
 opening();setInterval(tick,15000)
})
