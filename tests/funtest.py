"""Voices, dialogue variety, mischief and touch controls."""
import subprocess,time,sys,os,tempfile
from playwright.sync_api import sync_playwright
TMP=tempfile.gettempdir()
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
srv=subprocess.Popen([sys.executable,'-m','http.server','8766'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]
def check(n,ok,d=''): res.append(bool(ok)); print('PASS' if ok else 'FAIL',n,d,flush=True)
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
# a stand-in speech engine, because headless Chrome has no voices
FAKE="""window.__said=[];const v=[{name:'Ravi Male',lang:'en-IN'},{name:'Heera Female',lang:'en-IN'}];
window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>v,cancel(){},speak(u){if(u.text.trim())__said.push([u.text,u.voice&&u.voice.name,u.pitch]);setTimeout(()=>u.onend&&u.onend(),300)}}});"""
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=ARGS)
    pg=b.new_page(viewport={'width':960,'height':600}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.add_init_script(FAKE); pg.goto('http://localhost:8766/'); pg.wait_for_timeout(1500); pg.click('#btnStart'); pg.wait_for_timeout(1000)
    J=pg.evaluate; J("__game.events.cool=1e9;__game.missions.step=9")
    def w(ms=500): pg.wait_for_timeout(ms)
    def key(k): pg.keyboard.down(k); w(150); pg.keyboard.up(k); w(400)
    def near(i,d=1.3):
        J(f"(()=>{{const g=__game,n=g.npc('{i}');for(const m of g.npcs){{m.release();m.direct('pose',{{pose:'idle'}});if(m!==n)m.floor=9;}}n.floor=1;g.floor=1;n.seat=null;n.place(0,-4);n.direct('pose',{{pose:'idle'}});g.player.place(0,-4+{d},Math.PI);g.camera.snap(g)}})()"); w()
    near('riya'); J("__said.length=0"); key('e'); said=J("__said")
    check('NPC line is spoken with a female voice',said and said[0][1]=='Heera Female',str(said[:1]))
    key('1'); said=J("__said"); check('player reply and comeback are spoken',len(said)>=2,str(len(said)))
    goodbye=pg.locator('#choices button').first.inner_text(); key('Escape')
    voices=J("""(async()=>{const {Voice}=await import('./js/voice.js');const said=[];
      const list=[{name:'Microsoft Heera - English (India)',lang:'en-IN'},{name:'Microsoft Swara Online (Natural) - Hindi (India)',lang:'hi-IN'},{name:'Microsoft Madhur Online (Natural) - Hindi (India)',lang:'hi-IN'}];
      const v=new Voice({tone(){}});v.prefs={};v.synth={getVoices:()=>list,cancel(){},speak:u=>said.push([u.text,u.voice.name,u.pitch])};
      v.say({id:'riya'},'Arre yaar, client call hai.');v.say({id:'rahul'},'Arre yaar, client call hai.');v.choose('f',list[0].name);v.say({id:'riya'},'Arre yaar, client call hai.');v.choose('f','');return said})()""")
    check('natural voices are preferred, by gender',voices[0][1].startswith('Microsoft Swara') and voices[1][1].startswith('Microsoft Madhur'),str([x[1] for x in voices]))
    check('Hindi voice gets Devanagari, English words stay',voices[0][0]=='अरे यार, client call है.',voices[0][0])
    check('chosen voice wins and reads Latin text',voices[2][1].startswith('Microsoft Heera') and voices[2][0].startswith('Arre'),str(voices[2]))
    check('pitch stays near natural',all(.9<x[2]<1.1 for x in voices),str([x[2] for x in voices]))
    byes=set()
    for i in J("__game.npcs.map(n=>n.id)"):
        near(i); J(f"__game.talk(__game.npc('{i}'))"); w(350); key('1')
        if pg.is_visible('#dialogue'): byes.add(pg.locator('#choices button').first.inner_text())
        J("__game.ui.endDialogue();__game.ui.close()")
    check('goodbyes differ per character',len(byes)>=22,f'{len(byes)} different')
    near('karan'); J("__game.talk(__game.npc('karan'))"); w(350); pg.locator('#choices button').last.click(); w()
    timer=pg.is_visible('#timer')
    for r in range(3): key('1')
    check('roast battle: three timed rounds then a result',timer and 'RESULT' in pg.inner_text('#speaker'),pg.inner_text('#speaker')); key('1')
    near('karan'); J("__game.fun.roastBattle(__game.npc('karan'))"); w(14000)
    check('roast battle: running out of time moves on','2/3' in pg.inner_text('#speaker'),pg.inner_text('#speaker')); J("__game.ui.endDialogue();__game.fun.roast=null")
    near('karan',3); k=J("__game.stats.kalesh"); key('f'); w(900)
    check('paper ball hits, coworker reacts',J("__game.stats.kalesh")>k and J("__game.fun.heat")>0,J("__game.npc('karan').bubble"))
    J("for(const i of ['deepak','nehahr']){const n=__game.npc(i);n.release();n.floor=n.home;n.start(__game.floors[0])}__game.fun.wanted(3)")
    try: pg.wait_for_function("!!__game.talking",timeout=30000)
    except Exception: pass
    check('wanted stars: security catches you','BUSTED' in pg.inner_text('#speaker')); key('1')
    check('paying the fine ends the chase',J("__game.fun.heat===0&&__game.fun.chasing.length===0"))
    J("(()=>{const g=__game;g.floor=0;for(const n of g.npcs)n.floor=9;g.player.place(-8,2,0);g.camera.snap(g);g.camera.yaw=-Math.PI/2})()"); w()
    key('r'); a=J("__game.player.x"); pg.keyboard.down('w'); w(1200); speed=J("__game.player.speed"); pg.keyboard.up('w'); w(300)
    check('chair ride is fast and drifts',speed>6 and J("Math.hypot(__game.player.vx,__game.player.vz)")>1.5,f'{speed:.1f} m/s')
    pg.screenshot(path=TMP+'/f_chair.png'); key('r')
    J("__game.fun.startRace()"); m=J("__game.stats.money")
    for x,z in [(0,2),(0,13),(-13,20),(0,23.5),(13,20),(4,9),(0,-6)]: J(f"__game.player.place({x},{z})"); w(350)
    check('chair race finishes and pays (positions set by script)',J("!__game.fun.race&&__game.fun.best>0") and J("__game.stats.money")>m)
    J("__game.fun.riding&&__game.fun.toggleChair();for(const n of __game.npcs){n.release();n.floor=n.home;n.start(__game.floors[n.floor])}"); J("__game.player.place(0,5)"); w()
    key('b'); check('dance',J("__game.player.emote")=='dance'); pg.screenshot(path=TMP+'/f_dance.png')
    J("__game.stats.kalesh=100"); w(1500); coins=J("__game.fun.coins.length"); pg.screenshot(path=TMP+'/f_blast.png')
    check('kalesh 100 starts meltdown with bonus coins',coins>8,str(coins))
    J("__game.fun.blast=.3"); w(1500); check('meltdown ends and resets the meter',J("__game.stats.kalesh")<60 and J("__game.fun.coins.length")==0)
    check('no JavaScript errors (desktop)',not errs,str(errs[:3])); pg.close()
    # ---- phones, with real touch events
    for name,vp in [('landscape',{'width':844,'height':390}),('portrait',{'width':390,'height':844})]:
        ctx=b.new_context(viewport=vp,has_touch=True,is_mobile=True,device_scale_factor=2); pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script(FAKE); pg.goto('http://localhost:8766/'); w(1500)
        pg.tap('#btnStart'); w(1200); J=pg.evaluate; J("__game.events.cool=1e9"); cdp=ctx.new_cdp_session(pg)
        T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]})
        check(f'{name}: touch controls appear',pg.is_visible('#pad') and pg.is_visible('#stick'))
        x0,y0=vp['width']*.2,vp['height']*.7; a=J("[__game.player.x,__game.player.z,__game.camera.yaw]")
        T('touchStart',[(1,x0,y0)]); T('touchMove',[(1,x0,y0-50)]); w(900); 
        T('touchStart',[(1,x0,y0-50),(2,vp['width']*.6,vp['height']*.4)]); T('touchMove',[(1,x0,y0-50),(2,vp['width']*.6+90,vp['height']*.4)]); w(400)
        T('touchEnd',[]); w(600); c=J("[__game.player.x,__game.player.z,__game.camera.yaw]")
        check(f'{name}: joystick moves while second finger turns camera',abs(c[1]-a[1])+abs(c[0]-a[0])>1.5 and abs(c[2]-a[2])>.2)
        p1=J("[__game.player.x,__game.player.z]"); w(500); check(f'{name}: player stops on release',J("Math.hypot(__game.player.vx,__game.player.vz)")<.05,str(J("Math.hypot(__game.player.vx,__game.player.vz)")))
        pg.tap('[data-key=KeyR]'); w(); check(f'{name}: chair button',J("__game.fun.riding")); pg.tap('[data-key=KeyR]'); w()
        J("__game.player.place(-10.2,9.6,Math.PI)"); w(); pg.tap('#prompt'); w(700)
        check(f'{name}: tapping the prompt interacts',pg.is_visible('#dialogue'))
        pg.screenshot(path=TMP+f'/f_{name}_talk.png'); pg.tap('#choices button >> nth=0'); w(600)
        check(f'{name}: tapping a reply works',J("__game.missions.step")==1)
        pg.screenshot(path=TMP+f'/f_{name}.png'); check(f'{name}: no JavaScript errors',not errs,str(errs[:3])); ctx.close()
    b.close()
srv.terminate(); print(sum(res),'/',len(res),'passed')
