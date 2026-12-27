// A round index always refers to the date of first study. r.done is the
// frontier of the original plan. Deferred rounds live outside that frontier.
const clone=o=>JSON.parse(JSON.stringify(o))
const builtins=()=>[
 {id:1,name:'原版英语',plan:[1,2,6,14,30]},
 {id:2,name:'1、2、5、7 天',plan:[1,2,5,7]},
 ...[1,3,5,7].map((every,i)=>({id:i+3,name:every===1?'每天':'每 '+every+' 天',plan:[],every,limit:0}))
]
const EXAM_DATE='2027-06-18'
function migrate(d){
 if(!d.exam)d.exam=EXAM_DATE
 if(typeof d.examName!=='string'||!d.examName.trim())d.examName='中考'
 if(typeof d.examOn!=='boolean')d.examOn=true
 if(d.version===2)return d
 if(d.version!==1||!Array.isArray(d.rows))throw Error('未知数据版本')
 d.subjects=['英语','数学','物理','化学'].map((name,i)=>({
  id:i+1,name,color:['#efb518','#2286ee','#9361e8','#17ac78'][i],archived:false
 }))
 d.templates=builtins()
 d.subjects[0].last={name:'英语默认',plan:[...(d.hour?[0]:[]),...d.days]}
 d.morning=d.notify!==false
 d.am='06:30'
 for(let r of d.rows)Object.assign(r,{subject:1,title:'',events:[],pending:[]})
 d.version=2
 return d
}
function validDay(d){return typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&date(local(d))===d}
function validRule(p){
 if(!p||!Array.isArray(p.plan))return false
 if(p.every!=null)return p.plan.length===0&&Number.isInteger(p.every)&&p.every>=1&&p.every<=3650&&Number.isInteger(p.limit)&&p.limit>=0&&p.limit<=Math.floor(2600000/p.every)
 return validPlan(p.plan.slice(p.plan[0]===0?1:0))
}
const subject=r=>db.subjects.find(s=>s.id===r.subject)
const english=r=>r.subject===1&&!r.topic
const paused=r=>!!(r.mastered||subject(r).archived)
const cap=r=>r.every?(r.limit||Infinity):r.plan.length
const delta=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000)
const hourRound=(r,k)=>!r.every&&r.plan[k]===0
function due(r,k){
 if(hourRound(r,k))return new Date(r.start+3600000)
 return local(add(r.date,r.every?(k+1)*r.every:r.plan[k]))
}
function through(r,d=date(),now=Date.now()){
 const days=delta(d,r.date)
 if(r.every)return Math.max(0,Math.min(cap(r),Math.floor(days/r.every)))
 let k=0
 while(k<r.plan.length&&(hourRound(r,k)?r.start+3600000<=now:r.plan[k]<=days))k++
 return k
}
function ranges(r,first,after,cb){
 // Limit calendar expansion to a single requested month.
 let start=r.every?Math.max(0,Math.ceil(delta(first,r.date)/r.every)-1):0
 for(let k=start;k<cap(r);k++){
  let d=date(due(r,k))
  if(d>=after)break
  if(d>=first)cb(k,d)
 }
}
function activeRound(r){
 if(paused(r))return null
 let to=Math.max(r.done,through(r)),taken=r.pending.filter(p=>p.day<=date())
 if(to===r.done&&!taken.length)return null
 let head=to>r.done?{k:r.done,day:date(due(r,r.done))}:null
 for(let p of taken)if(!head||p.day<head.day||p.day===head.day&&p.k<head.k)head=p
 return {from:r.done,to,taken,k:head.k,scheduled:head.day}
}
const completed=h=>!h.type||h.type==='done'
const sizeOf=h=>h.to-h.from+(h.taken||[]).length
const scheduled=(r,h)=>h.scheduled||date(due(r,h.from))
function shortDate(d){return d.slice(0,4)===date().slice(0,4)?md(d):d}
function span(r,h){return '第 '+((h.k??h.from)+1)+' 次复习'}
function future(r,max=6){
 if(paused(r))return []
 let a=r.pending.slice()
 for(let k=r.done;k<cap(r)&&k<r.done+max;k++){
  let t=due(r,k)
  a.push({k,day:date(t),clock:hourRound(r,k)?pad(t.getHours())+':'+pad(t.getMinutes()):''})
 }
 return a.sort((x,y)=>x.day.localeCompare(y.day)||x.k-y.k).slice(0,max)
}
function pendingAfter(q,h){
 let used=new Set((h.taken||[]).map(p=>p.k))
 let rest=q.filter(p=>!used.has(p.k))
 if(h.type==='defer')rest.push({k:h.k,day:h.until})
 return rest.sort((x,y)=>x.k-y.k)
}
function act(r,type,missed=null,until=''){
 let a=activeRound(r)
 if(!a||!['done','skip','defer'].includes(type))return false
 if(type==='defer'&&(!validDay(until)||until<=date()))return false
 if(type!=='done'){
  // Skip or defer just the oldest due occurrence, even inside a merged card.
  a.taken=a.taken.filter(p=>p.k===a.k)
  a.to=a.from+(a.taken.length?0:1)
 }
 let h={...a,type,day:date(),missed,until}
 r.pending=pendingAfter(r.pending,h)
 r.done=h.to;r.log.push(h)
 return true
}
function rewind(r){
 let h=r.log.pop()
 if(!h)return
 r.done=h.from
 if(h.type==='defer')r.pending=r.pending.filter(p=>p.k!==h.k)
 r.pending.push(...(h.taken||[]));r.pending.sort((a,b)=>a.k-b.k)
 r.events.push({day:date(),type:'undo',action:h.type||'done',k:h.k??h.from})
}
function setMastered(r,v){
 r.mastered=v
 r.events.push({day:date(),type:v?'master':'restore'})
}
function ruleText(p){
 if(p.every)return '每 '+p.every+' 天 · '+(p.limit?p.limit+' 次':'直到掌握')
 return (p.plan[0]===0?'1 小时后及 ':'')+'第 '+p.plan.filter(Boolean).join('、')+' 天'
}
function stampRule(r,p){
 delete r.every;delete r.limit
 r.plan=p.plan.slice()
 if(p.every){r.every=p.every;r.limit=p.limit}
 r.scheme=p.name||'自定义'
}
function label(r){
 return [r.title,english(r)?r.count+' 词':''].filter(Boolean).join(' · ')
}
function tag(r){
 let s=subject(r)
 return '<span class="subjectTag" style="--tone:'+s.color+'">'+esc(s.name)+'</span>'
}
function validData(d){
 const positive=n=>Number.isSafeInteger(n)&&n>0
 const name=s=>typeof s==='string'&&s.trim().length>0
 const time=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
 const unique=a=>Array.isArray(a)&&new Set(a.map(x=>x.id)).size===a.length&&a.every(x=>positive(x.id))
 if(d.version!==2||!validGoals(d)||!['dark','auto','light'].includes(d.theme)||!time(d.time)||!time(d.am)||
    ![d.notify,d.morning,d.hour].every(x=>typeof x==='boolean')||!validPlan(d.days)||!positive(d.goal)||
    (d.exam&&!validDay(d.exam))||!unique(d.subjects)||!unique(d.templates)||!unique(d.rows))return false
 let ids=new Set(d.subjects.map(s=>s.id))
 if(!ids.has(1)||!d.subjects.every(s=>name(s.name)&&/^#[0-9a-f]{6}$/i.test(s.color)&&(!s.last||validRule(s.last)))||
    !d.templates.every(t=>name(t.name)&&validRule(t)))return false
 for(let r of d.rows){
  if(!ids.has(r.subject)||!validDay(r.date)||!positive(r.count)||!Number.isSafeInteger(r.start)||
     !validRule(r)||!Array.isArray(r.log)||!Array.isArray(r.events)||!Array.isArray(r.pending)||
     ![r.pages,r.title,r.note].every(x=>typeof x==='string')||!english(r)&&!name(r.title))return false
  let k=0,q=[]
  for(let h of r.log){
   if(!validDay(h.day)||h.from!==k||!Number.isInteger(h.to)||h.to<k||h.to>cap(r)||
      h.missed!=null&&(!Number.isInteger(h.missed)||h.missed<0||h.missed>r.count))return false
   if(!completed(h)&&!['defer','skip'].includes(h.type))return false
   if(h.type==='defer'&&(!validDay(h.until)||h.until<=h.day))return false
   if(h.scheduled&&!validDay(h.scheduled))return false
   let taken=h.taken||[]
   if(!Array.isArray(taken)||taken.some(p=>!q.some(x=>x.k===p.k&&x.day===p.day))||
      new Set(taken.map(p=>p.k)).size!==taken.length||sizeOf(h)<1||(!completed(h)&&sizeOf(h)!==1))return false
   if(h.type&&!(h.k===k&&h.to>k||taken.some(p=>p.k===h.k)))return false
   k=h.to;q=pendingAfter(q,h)
  }
  if(r.done!==k||q.length!==r.pending.length||q.some((p,i)=>r.pending[i].day!==p.day||r.pending[i].k!==p.k))return false
  if(!r.events.every(e=>validDay(e.day)&&['master','restore','undo'].includes(e.type)&&
     (e.type!=='undo'||Number.isInteger(e.k)&&['skip','defer','done'].includes(e.action))))return false
  if(!Array.isArray(r.pics)||!r.pics.every(p=>/^[a-f0-9-]{36}[.]jpg$/.test(p.id)&&(!p.box||Array.isArray(p.box)&&p.box.length===4&&p.box.every(Number.isFinite))))return false
 }
 return true
}
