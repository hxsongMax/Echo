Object.assign(paths,{
 pencil:'M4 16L16 4Q18 2 20 4Q22 6 20 8L8 20L3 21ZM14 6l4 4',
 flag:'M5 22V4M5 5C10 -1 14 9 21 4V15C14 20 10 10 5 16',
 bell:'M5 10A7 7 0 1 1 19 10Q19 14 21 16V17H3V16Q5 14 5 10M9.5 20Q12 23 14.5 20',
 layers:'M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16',
 clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L15 14',
 target:'M20 10A8.5 8.5 0 1 1 14 4M16 12A4 4 0 1 1 12 8M12 12L19 5M17 7V4L20 1V5H23L20 7Z',
 upload:'M5 14v4q0 3 3 3h8q3 0 3-3v-4M12 15V3M7 8L12 3L17 8',
 download:'M5 15v3q0 3 3 3h8q3 0 3-3v-3M12 3v12M7 10l5 5 5-5',
 sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
 moon:'M20.5 14A9 9 0 1 1 10 3.5Q8 16 20.5 14Z',
 more:'M5 12h.1M12 12h.1M19 12h.1',
 spark:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4ZM19 2V8M16 5H22',
 lock:'M6 10H18Q20 10 20 12V19Q20 21 18 21H6Q4 21 4 19V12Q4 10 6 10M8 10V7A4 4 0 0 1 16 7V10M12 14V17',
 set:'M10 3Q12 1 14 3L15 5L18 5Q20 5 20 8L20 9L22 11Q23 12 22 14L20 16L20 18Q19 20 17 20L15 19L14 21Q12 23 10 21L9 19L6 20Q4 20 4 17L4 16L2 14Q1 12 2 11L4 9L4 7Q4 5 6 5L9 5ZM15.7 12A3.7 3.7 0 1 1 8.3 12A3.7 3.7 0 1 1 15.7 12'
})
const quietMotion=matchMedia('(prefers-reduced-motion:reduce)')
function pulse(success=false){if(Echo.haptic)Echo.haptic(success)}
document.addEventListener('click',e=>{
 if(e.target.closest('nav button,.subjects button,.segment button,.day,input[type=checkbox],.presetGrid button'))pulse()
},true)

function opening(){
 if(quietMotion.matches)return
 const cover=document.createElement('div')
 cover.id='opening';cover.setAttribute('aria-hidden','true')
 cover.innerHTML='<div>'+logo()+'<b>Echo</b></div>'
 document.body.appendChild(cover)
 // Never make the user wait for the brand reveal.
 const dismiss=()=>{cover.remove();document.removeEventListener('pointerdown',dismiss,true)}
 document.addEventListener('pointerdown',dismiss,true)
 setTimeout(dismiss,790)
}
// Keep the existing displayName field intact for profiles and older backups.
function profileName(){return typeof db.displayName==='string'?db.displayName.trim():''}
function profileNickname(){return typeof db.nickname==='string'?db.nickname.trim():''}
function nameInput(){
 return `<input type="text" id="fullName" class="full" aria-label="姓名" autocomplete="off" enterkeyhint="done" placeholder="姓名" value="${esc(profileName())}" maxlength="32" onkeydown="if(event.key==='Enter'&&!event.isComposing)storeName()">`
}
function welcome(){
 theme()
 render(`<section class="welcome">
 <div class="journey">${vista(true)}<div>${logo()}<h1>Echo</h1></div></div>
 <div class="intro"><h2>你好，怎么称呼你？</h2>
 <p>记下今天学的内容，复习的日子交给 Echo。</p>
 ${nameInput()}
 ${btn('开始使用','storeName()','primary')}
 ${btn('稍后填写','storeName(true)','full')}
 <small>${icon('lock',14)} 只保存在本机，可随时在「我的」修改</small></div></section>`,'welcome')
}
function editName(){
 sheet('怎么称呼你？',line('姓名',nameInput())+
  line('昵称',`<input id="nickname" class="full" aria-label="昵称" placeholder="选填" maxlength="12" value="${esc(profileNickname())}" enterkeyhint="done" onkeydown="if(event.key==='Enter'&&!event.isComposing)storeName()">`)+
  '<small>问候和通知优先用昵称，分享报告只显示姓名。</small>','storeName()','保存')
 $('#fullName').select()
}
function storeName(skip=false){
 const name=skip?'':$('#fullName').value.trim()
 if(!name&&!skip&&page==='welcome')return toast('请填写姓名，或选择稍后填写')
 db.displayName=name
 if($('#nickname'))db.nickname=$('#nickname').value.trim()
 if(!save())return
 let fresh=page==='welcome'
 pulse(true);go()
 if(!fresh)toast('称呼已更新')
}

function finishedFeedback(r,logged=false,origin=null){
 const a=summary()
 pulse(true)
 if(!logged)checkFeedback(r.id,origin)
 if(a.total&&!a.left&&(!logged||celebrated!==a.today)){
  clearTimeout(tm);$('#msg').textContent='';celebrate(a.today)
 }else if(logged)toast('已记录学习')
 else if(!origin)toast('复习完成')
}
