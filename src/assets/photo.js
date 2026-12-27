let index=0,rot=0,board=true,view,box,points,gesture,srcImg
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function viewer(act,i=0){
 if(page!=='viewer')board=english(current)&&act;reviewing=act;index=i
 let r=current,n=r.pics.length
 render(header(act?'复习':'查看照片',btn('详情','openRow(current.id)')+
 '<button class="viewerMore" onclick="menu(current.id)" aria-label="更多操作">'+icon('more',20)+'</button>',true)+
 `<section class="card viewerTitle"><div class="row">${tag(r)}<div class="grow">
  <b>${esc(taskTitle(r))}</b><small>${shortDate(r.date)} 学习 ${esc(pagesOf(r))} ${act?' · '+span(r,activeRound(r)):''}</small>
 </div></div>${r.note?'<p class="note">'+esc(r.note)+'</p>':''}</section>`+
 (n?'<div class="tools">'+btn(icon('back'),'turn(-1)')+btn('全屏','toggleFull()')+'<b>'+(i+1)+' / '+n+'</b>'+btn(icon('next'),'turn(1)')+'</div>'+stageHTML()+
 '<div class="tools">'+btn(english(r)?'遮英文':'遮左侧','side(0)')+btn(english(r)?'遮中文':'遮右侧','side(1)')+btn(board?'关闭挡板':'打开挡板','toggleBoard()','toggle')+btn('复位','resetView()')+'</div>'+
 '<button class="wide hold">按住查看答案</button><small class="center">拖动挡板 · 右下角调节大小 · 双指缩放</small>':
 '<div class="empty">'+icon('book',38)+'<b>试着回忆一下</b><small>看完课本或笔记后，点下方完成复习</small></div>')+
 (act?'<div class="fixed row">'+btn('完成复习','finish()','primary')+(nextTask()?btn('完成并下一组','finish(true)','wide'):'')+'</div>':''),'viewer')
 if(!n)return
 let p=r.pics[i]
 box=p.box?.slice()||[.5,.08,.48,.84]
 mount(p.id)
 let hold=$('.hold')
 hold.onpointerdown=e=>{hold.setPointerCapture(e.pointerId);$('.mask').hidden=true}
 hold.onpointerup=hold.onpointercancel=hold.onlostpointercapture=()=>{if($('.mask'))$('.mask').hidden=!board}
 hold.oncontextmenu=e=>e.preventDefault()
}
function stageHTML(){return '<div class="stage"><img draggable="false"><div class="mask"><span class="handle"></span></div></div>'}
function turn(n){
 let full=document.body.classList.contains('fullscreen')
 if(page==='preview')return preview((index+n+draft.pics.length)%draft.pics.length)
 let len=current.pics.length
 if(len>1){viewer(reviewing,(index+n+len)%len);if(full)toggleFull()}
}
function toggleBoard(){board=!board;$('.toggle').textContent=board?'关闭挡板':'打开挡板';draw()}
function side(i){if(!board)toggleBoard();box=[i?.51:.01,.04,.48,.92];remember();draw()}
function remember(){if(page==='viewer'){current.pics[index].box=box.slice();save()}}
let cropper=null,parts=[],dragging=false
function preview(i){
 sync();index=i;board=false
 render(header('查看附件',btn('完成','editor()'),true)+stageHTML()+'<div class="tools">'+btn(icon('back'),'turn(-1)')+btn('全屏','toggleFull()')+btn('裁剪','crop(index)')+btn(icon('next'),'turn(1)')+'</div>','preview')
 box=[0,0,1,1];mount(draft.pics[index].id);toggleFull()
}
function toggleFull(){
 main.getAnimations?.().forEach(a=>a.cancel());let flag=document.body.classList.toggle('fullscreen')
 if(flag){
  $('.stage').insertAdjacentHTML('beforeend','<div class="fullTools">'+btn('‹','turn(-1)')+btn('退出全屏','toggleFull()')+btn('›','turn(1)')+'</div>')
 }else $('.fullTools')?.remove()
 resetView();requestAnimationFrame(resetView)
}
function crop(i){
 if(page==='edit')sync()
 index=i;parts=[];dragging=false
 render(header('图片裁剪',btn('重置','cropper.reset()'),true)+
 '<div class="cropStage"><img id="source"></div><div class="tools">'+btn('↶ 左转','cropper.rotate(-90)')+btn('右转 ↷','cropper.rotate(90)')+btn('−','cropper.zoom(-.12)')+btn('＋','cropper.zoom(.12)')+btn('移动图片','dragMode()','dragMode')+'</div>'+
 '<small>拖动边角调整选区，双指缩放。连续裁剪可从同一张原图提取多个区域。</small><div class="tools" id="parts"></div>'+
 '<div class="fixed row">'+btn('裁下并继续','applyCrop(true)','wide')+btn('裁下并完成','applyCrop(false)','primary')+'</div>','crop')
 let img=$('#source');img.src=draft.pics[i].id
 cropper=new Cropper(img,{viewMode:1,dragMode:'crop',autoCropArea:.88,checkOrientation:false,checkCrossOrigin:false,background:false,toggleDragModeOnDblclick:false,minContainerWidth:120,minContainerHeight:120})
}
function dragMode(){
 dragging=!dragging;cropper.setDragMode(dragging?'move':'crop')
 $('.dragMode').textContent=dragging?'框选区域':'移动图片'
}
function applyCrop(more){
 if(!cropper?.ready)return toast('请等待照片加载')
 try{
  let o=cropper.getCroppedCanvas({maxWidth:2800,maxHeight:2800,imageSmoothingQuality:'high',fillColor:'#fff'})
  if(!o||o.width<2||o.height<2)return toast('请先框选内容')
  let id=Echo.crop(o.toDataURL('image/jpeg',.94).split(',')[1])
  if(!id)throw Error()
  parts.push({id})
  if(!more)return endCrop(true)
  $('#parts').innerHTML='已裁下 '+parts.length+' 个区域'+btn('仅保存已裁区域','endCrop(true)')
  if(dragging)dragMode()
  cropper.clear()
 }catch(e){toast('图片保存失败，请重新框选')}
}
function endCrop(keep=false){
 cropper?.destroy();cropper=null
 if(keep&&parts.length)draft.pics.splice(index,1,...parts)
 parts=[];editor()
}
function resetView(){view={z:1,x:0,y:0};draw()}
function draw(){
 let stage=$('.stage');if(!stage||!srcImg?.naturalWidth)return
 let W=stage.clientWidth,H=stage.clientHeight,w=srcImg.naturalWidth,h=srcImg.naturalHeight
 if(rot%2)[w,h]=[h,w]
 let s=Math.min(W/w,H/h)*view.z
 w*=s;h*=s
 let mx=Math.max(0,(w-W)/2),my=Math.max(0,(h-H)/2)
 view.x=clamp(view.x,-mx,mx);view.y=clamp(view.y,-my,my)
 let x=(W-w)/2+view.x,y=(H-h)/2+view.y
 Object.assign(view,{w,h,left:x,top:y})
 function place(el,x,y,w,h){Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})}
 let a=rot%2?h:w,b=rot%2?w:h
 place(srcImg,x+(w-a)/2,y+(h-b)/2,a,b);srcImg.style.transform='rotate('+rot*90+'deg)'
 let mask=$('.mask');mask.hidden=page!=='crop'&&!board
 place(mask,x+box[0]*w,y+box[1]*h,box[2]*w,box[3]*h)
}
function mount(id){
 if(page!=='crop')rot=0
 let stage=$('.stage');points=new Map();gesture=null;srcImg=$('.stage img')
 srcImg.onload=resetView;srcImg.onerror=()=>toast('无法显示照片');srcImg.src=id;resetView()
 function point(e){let r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function pair(){let [[x,y],[a,b]]=points.values();return {x:(x+a)/2,y:(y+b)/2,d:Math.max(1,Math.hypot(a-x,b-y))}}
 stage.onpointerdown=e=>{
 if(!view.w||e.target.closest('.fullTools'))return
 stage.setPointerCapture(e.pointerId);points.set(e.pointerId,point(e))
 if(points.size===2){gesture={mode:'pinch',v:{...view},...pair()};return}
 let [x,y]=point(e)
 gesture={mode:e.target.closest('.handle')?'size':e.target.closest('.mask')?'move':'pan',x,y,b:box.slice(),v:{...view}}
 }
 stage.onpointermove=e=>{
 if(!gesture||!points.has(e.pointerId))return
 let [x,y]=point(e);points.set(e.pointerId,[x,y])
 let g=gesture,v=g.v,dx=x-g.x,dy=y-g.y
 if(g.mode==='pinch'){
 if(points.size!==2||page==='crop')return
 let p=pair();view.z=clamp(v.z*p.d/g.d,1,6)
 view.x=p.x-stage.clientWidth/2-(g.x-stage.clientWidth/2-v.x)*view.z/v.z
 view.y=p.y-stage.clientHeight/2-(g.y-stage.clientHeight/2-v.y)*view.z/v.z
 }else if(g.mode==='pan'){view.x=v.x+dx;view.y=v.y+dy}
 else{
 let [a,b,w,h]=g.b
 if(g.mode==='size')box=[a,b,clamp(w+dx/v.w,.035,1-a),clamp(h+dy/v.h,.035,1-b)]
 else box=[clamp(a+dx/v.w,0,1-w),clamp(b+dy/v.h,0,1-h),w,h]
 }
 draw()
 }
 stage.onpointerup=stage.onpointercancel=e=>{
 points.delete(e.pointerId);let g=gesture;gesture=null
 if(!g)return
 if(g.mode==='size'||g.mode==='move')remember()
 if(g.mode==='pan'&&view.z===1&&['viewer','preview'].includes(page)){
 let [x,y]=point(e);if(Math.abs(x-g.x)>48&&Math.abs(x-g.x)>Math.abs(y-g.y))turn(x<g.x?1:-1)
 }
 }
}
addEventListener('resize',()=>{if($('.stage'))resetView()})
