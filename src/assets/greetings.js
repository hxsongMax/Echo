// The almanac works on local civil dates. Names are inserted as text at render time.
const holidayCopy={
 元旦:'新年快乐，{name}',除夕:'除夕快乐，今晚好好过年',春节:'新春快乐，{name}',
 元宵节:'元宵快乐，记得吃汤圆',龙抬头:'二月二，龙抬头',植树节:'今天是植树节',
 世界读书日:'今天，读点喜欢的书吧',劳动节:'五一快乐，好好放松一下',青年节:'五四青年节快乐',
 母亲节:'别忘了祝妈妈节日快乐',儿童节:'六一快乐，{name}',端午节:'端午安康，记得吃粽子',
 父亲节:'别忘了祝爸爸节日快乐',七夕:'今晚，看看星星吧',教师节:'今天是教师节',
 中秋节:'中秋快乐，今晚记得赏月',国庆节:'国庆快乐，假期愉快',重阳节:'重阳，秋日正好',
 平安夜:'平安夜，愿你平安',圣诞节:'圣诞快乐，{name}',跨年夜:'今年的最后一天，明年见',
 腊八节:'过了腊八就是年',小年:'小年快乐，快过年了'
}
const termCopy={
 立春:'立春了，春天来了',雨水:'今日雨水，出门记得带伞',惊蛰:'惊蛰，春雷始鸣',
 春分:'今天，昼夜平分',清明:'清明时节，草木渐青',谷雨:'谷雨，春天的最后一个节气',
 立夏:'夏天来了，{name}',小满:'今日小满，小得盈满',芒种:'芒种，又到了麦黄时节',
 夏至:'今天是一年中白昼最长的一天',小暑:'小暑到了，记得多喝水',大暑:'天气炎热，注意防暑',
 立秋:'立秋了，夏天渐渐远了',处暑:'暑气渐消，秋意渐浓',白露:'白露，早晚添件衣服',
 秋分:'秋分，昼夜又一次平分',寒露:'秋深了，注意保暖',霜降:'霜降，秋天的最后一个节气',
 立冬:'冬天来了，{name}',小雪:'今日小雪，天渐寒',大雪:'大雪时节，记得穿暖些',
 冬至:'从今天起，白昼渐长',小寒:'小寒，记得添衣',大寒:'大寒已至，春天不远了'
}
const completionCopy=['今天的任务，全部完成','又完成了一天','好好休息，明天见']
// Date-seeded choice stays stable across redraws, app restarts and undo.
function dailyChoice(d,options){
 let value=Math.floor(Date.parse(d)/86400000)
 value=Math.imul(value^(value>>>16),0x45d9f3b)
 value=Math.imul(value^(value>>>16),0x45d9f3b)
 return options[((value^(value>>>16))>>>0)%options.length]
}
function dayPart(h=new Date().getHours()){
 return h<5||h>=23?'深夜':h<9?'清晨':h<12?'上午':h<14?'中午':h<17?'下午':h<19?'傍晚':'晚上'
}
function addressName(){
 const nickname=profileNickname(),name=profileName()
 if(nickname)return nickname
 return /^\p{Script=Han}{3}$/u.test(name)?Array.from(name).slice(1).join(''):name
}
const eveningFestivals=new Set(['除夕','七夕','中秋节','平安夜','跨年夜'])
function salutation(d,h,name){
 if(db.examOn&&d===db.exam)return '{name}，考试顺利'
 if(db.examOn&&d===add(db.exam,-1)&&h>=18)return '今晚早点睡，明天见'
 const festival=holiday(d)
 if(festival&&(h>=18||!eveningFestivals.has(festival)))return holidayCopy[festival]
 const term=termCopy[solarTerm(d)]
 if(term)return term
 const weekday=local(d).getDay()
 if(weekday===5&&h>=18)return '周末愉快，{name}'
 if(weekday===6)return '周六好，{name}'
 if(weekday===0&&h>=18)return '明天又是新的一周'
 switch(dayPart(h)){
  case '清晨':return name?dailyChoice(d,['早啊，{name}','新的一天开始了']):'新的一天开始了'
  case '上午':return '来看看今天的安排'
  case '中午':return '中午也别忘了休息'
  case '下午':return '今天过得怎么样？'
  case '傍晚':return '今天辛苦了'
  case '晚上':return '晚上好，{name}'
  default:return '记得早点休息'
 }
}
function hello(d=date(),h=new Date().getHours(),name=addressName()){
 const text=salutation(d,h,name)
 return name?text.replace('{name}',()=>name):text.replace(/，?\{name\}，?/,'')
}
// The banner and the progress line share a time-aware choice. Compare templates
// before inserting names so that a nickname never changes the message.
function completionMessage(d,h){
 const [complete,dayEnd,goodnight]=completionCopy
 if(h<18)return complete
 const first=salutation(d,h,addressName())
 const choices=first.includes('今天')||first.includes('一天')?[dayEnd]:[complete,dayEnd]
 if(h>=19&&h<23&&!/休息|放松|早点睡|明天|明年见|晚上好|周六好|愉快|快乐|平安|安康|顺利|今晚|辛苦/.test(first)){
  choices.push(goodnight)
 }
 return dailyChoice(d,choices)
}
function progressMessage(d,done,total,h=new Date().getHours()){
 if(!total)return ''
 const left=total-done
 if(!left)return completionMessage(d,h)
 if(left===1)return '就差最后一项了'
 if(left===2)return '还剩两项'
 if(done*2>=total)return '今天的任务已经过半'
 return ''
}

