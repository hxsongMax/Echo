"""End-to-end JS sender, actual QR encoding, PNG recognition, selective import and undo.
Run with JDK 17, Python Playwright and Edge. Optional first argument is a QA output directory.
"""
import base64, json, os, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

src=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
if out:out.mkdir(parents=True,exist_ok=True)
jar=src/'libs/core-3.5.3.jar'
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    tmp=Path(tmp)
    subprocess.run(['javac','-encoding','UTF-8','-cp',jar,'-d',tmp,src/'QrCodec.java',src/'tests/QrCheck.java'],check=True)
    def qr(*args):
        return subprocess.check_output(['java','-Dfile.encoding=UTF-8','-cp',str(tmp)+os.pathsep+str(jar),'cn.zjb.echo.QrCheck',*args]).decode('utf8').strip()
    print(qr())
    browser=pw.chromium.launch(channel='msedge',headless=True)
    t=browser.new_page(viewport={'width':375,'height':812},has_touch=True)
    errors=[]
    t.on('pageerror',lambda err:errors.append(str(err)))
    t.add_init_script("""window.Echo={read:()=>'',save(s){window.stored=JSON.parse(s);return true},bars(){},ask(){},
     beginImage(){return true},appendImage(s){window.png=s;return true},savePoster(){return true},sendImage(){return true}}""")
    t.goto((src/'assets/index.html').as_uri())
    e=t.evaluate
    def check(s):
        assert not errors,errors
        assert e('!!('+s+')'),s
    def snap(s):
        if out:
            t.wait_for_timeout(500)
            t.screenshot(path=str(out/(s+'.png')))
    e("storeName(true);go(2);packPage();outgoing.name='基础巩固';edit(null,-1);chooseSubject(2);batch=true;editor()")
    e("$('#batch').value='三角形全等判定\\n\\n圆周角定理';$('#note').value='整理错题';draftRule={plan:[1,2,5,7]};submitRow()")
    check("outgoing.items.length===2&&!rows.length&&page==='pack'")
    e("edit(null,-1);chooseSubject(1);$('#title').value='Unit 3';$('#count').value='17';$('#pages').value='24';draftRule={plan:[],every:3,limit:4};submitRow()")
    e("edit(outgoing.items[0],0);$('#note').value='复习课本例题';submitRow()")
    check("outgoing.items.length===3&&outgoing.items[0].note==='复习课本例题'&&!rows.length")
    snap('sender')
    data=e("JSON.stringify({v:1,name:outgoing.name,items:outgoing.items.map(packTask)})")
    assert not any(key in data for key in ('pics','log','displayName','subject','events'))
    payload=tmp/'data';payload.write_text(data,encoding='utf-8')
    symbol=tmp/'code'
    qr(payload,symbol)
    text,bits=symbol.read_text('utf8').splitlines()
    e("""([json,wire,bits])=>{Echo.wire=s=>s===json?wire:'t';Echo.matrix=s=>s===wire?bits:'';makeCodes();sendCode(false)}""",[data,text,bits])
    check("page==='poster'&&window.png?.length>0")
    poster=(out or tmp)/'original.png'
    poster.write_bytes(base64.b64decode(e("png")))
    result=qr(poster)
    assert json.loads(data)==json.loads(result)
    snap('poster')
    e("go(0)")
    e("s=>receivePack(s)",result)
    check("page==='receive'&&selectedTasks().length===3")
    snap('receive')
    e("$('#baseDate').value=add(date(),-2);$('#uniform').click();$('#inbox .choose').click();commitPack()")
    check("validData(stored)&&rows.length===2&&totals().all===17&&summary().left===1&&through(rows[0])===2&&rows[1].limit===4&&date(due(rows[1],0))===add(date(),1)")
    e("s=>receivePack(s)",result)
    check("selectedTasks().length===1&&document.querySelectorAll('#inbox .blocked').length===2")
    e("go(0);act(rows[0],'done');undoImportPrompt();undoImport()")
    check("rows.length===1&&rows[0].log.length===1&&validData(stored)")
    e("go(2);packPage();pickRows();$('#candidates input').click();takeRows()")
    check("outgoing.items.length===4&&outgoing.items[3].log.length===0")
    e("go(0)")
    # Check the JS partition independently of the native capacity threshold.
    e("""()=>{
       const sample=outgoing.items[0]
       outgoing.items=Array.from({length:17},(_,i)=>({...sample,title:'练习 '+i}))
       Echo.wire=s=>JSON.parse(s).items.length>4?'':s
       Echo.matrix=()=>'1'
       makeCodes()
    }""")
    check("posters.length===5&&posters.flatMap(p=>JSON.parse(p.wire).items).every((x,i)=>x.t==='练习 '+i)&&posters[4].items.length===1")
    e("go(0)")
    for s in ['{}','null','not JSON','{"v":2}', '{"v":1,"name":"X","items":[]}', '["x"]']:
        e('s=>receivePack(s)',s)
        check("!modal.hidden&&rows.length===1")
    for bad in [{'p':[0]},{'p':[1,1]},{'d':'2026-02-29'},{'s':{}},{'w':1},{'n':3},{'e':3},{'c':'x" onclick="go()'}]:
        data2=json.loads(result)
        data2['items'][0].update(bad)
        e('s=>receivePack(s)',json.dumps(data2))
        check("!modal.hidden&&rows.length===1")
    e("closeSheet();go(0);window.framesSeen=0;const oldPaint=lake.paint;lake.paint=t=>{framesSeen++;oldPaint(t)};void 0")
    t.wait_for_timeout(1200)
    count=e('framesSeen')
    assert 0<count<=26,count
    e('sceneryPause(true)')
    stop=e('framesSeen')
    t.wait_for_timeout(350)
    check("framesSeen==="+str(stop))
    e("sceneryPause(false);settings();$('#live').checked=false;applySettings();go(0);window.framesSeen=0;lake.paint=()=>framesSeen++;void 0")
    t.wait_for_timeout(300)
    check("!stored.live&&framesSeen===0")
    e("""()=>{for(const [day,h] of [['2027-02-06',5],['2027-06-21',12],['2027-09-15',18],['2027-12-25',20]]){
       const c=document.createElement('canvas');c.width=720;c.height=360;const p=c.getContext('2d');p.scale(2,2)
       lakeArt(p,valleyState(day,h,false,true))(p,1)
       }}""")
    print('Teacher/receiver, exported PNG decoded, plans, filtering, guarded undo, malformed inputs, scenes OK. Frames in 1.2s:',count)
    assert not errors,errors
    browser.close()
