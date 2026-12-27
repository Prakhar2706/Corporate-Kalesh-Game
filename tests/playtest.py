"""Automated play-test. Needs: pip install playwright, and Google Chrome.  Run: python tests/playtest.py
Movement, interaction, lift and dialogue use real key presses. The bot steers by setting the camera yaw.
Where a test places the player by script (teleport), its name says so."""
import subprocess,time,sys,os,json,tempfile
TMP=tempfile.gettempdir()
from playwright.sync_api import sync_playwright
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
srv=subprocess.Popen([sys.executable,'-m','http.server','8765'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
results=[]; only=sys.argv[1:]
def check(group,name,ok,detail=''):
    results.append((group,name,bool(ok),detail)); print(('PASS' if ok else 'FAIL'),group,'|',name,detail,flush=True)
JS=lambda s,a=None:pg.evaluate(s,a)
def key(k,wait=250): pg.keyboard.down(k); pg.wait_for_timeout(120); pg.keyboard.up(k); pg.wait_for_timeout(wait)
def pos(): return JS("[__game.player.x,__game.player.y,__game.player.z,__game.floor]")
def tp(x,z,floor=None):
    JS(f"(()=>{{const g=__game;{'' if floor is None else f'g.floor={floor};'}g.player.place({x},{z});g.camera.snap(g)}})()"); pg.wait_for_timeout(300)
def walk(x,z,tol=.5,limit=45,straight=False,stop=None):
    pg.keyboard.down('w')
    r=JS("""([x,z,tol,limit,straight,stop])=>new Promise(res=>{const g=__game,p=g.player;let path=[],t0=performance.now(),last=[p.x,p.z],lt=t0,plan=0;
      const tick=()=>{const now=performance.now();
        if(Math.hypot(p.x-x,p.z-z)<tol||(stop&&g.interaction&&g.interaction.label===stop))return res(true);
        if(now-t0>limit*1000||g.talking)return res(false);
        if(now-plan>600){plan=now;path=straight?[[x,z]]:g.floors[g.floor].path(p.x,p.z,x,z)}
        while(path.length>1&&Math.hypot(path[0][0]-p.x,path[0][1]-p.z)<.45)path.shift();
        const t=path[0]||[x,z];let yaw=Math.atan2(-(t[0]-p.x),-(t[1]-p.z));
        if(now-lt>900){if(Math.hypot(p.x-last[0],p.z-last[1])<.3)g.__jig=now+500;last=[p.x,p.z];lt=now}
        if(g.__jig>now)yaw+=1.4;
        g.camera.yaw=yaw;requestAnimationFrame(tick)};tick()})""",[x,z,tol,limit,straight,stop])
    pg.keyboard.up('w'); pg.wait_for_timeout(250); return r
def approach(kind,ident,limit=60):
    "walk up to a person or object until its prompt is showing"
    for _ in range(4):
        if kind=='npc': x,z,label=JS(f"(()=>{{const n=__game.npc('{ident}');return [n.seat?n.seat.ax:n.x,n.seat?n.seat.az:n.z,'Talk to '+n.name]}})()")
        else: x,z,label=JS(f"(()=>{{const o=__game.floors[__game.floor].objects.find(o=>o.id==='{ident}');return [o.x,o.z,o.label]}})()")
        walk(x,z,.35,limit/4,stop=label)
        if JS("__game.interaction&&__game.interaction.label")==label: return True
    return False
def choose(n=1): pg.wait_for_timeout(350); key(str(n),350)
def lift_to(f):
    start=pos()[3]
    if not JS("__game.lift.inside()"):
        walk(0,-14.6,.5); key('q'); pg.wait_for_function("__game.lift.open>0.95",timeout=15000)
        walk(0,-18.3,.4,straight=True)
    key('q'); pg.wait_for_selector('#liftPanel.show',timeout=5000); key(str(f+1))
    pg.wait_for_function(f"__game.floor==={f} && __game.lift.open>0.95",timeout=40000)
    out=walk(0,-13.8,.6,straight=True); pg.wait_for_timeout(300)
    hud=pg.inner_text('#floor'); p=pos()
    return p[3]==f and p[2]>-15 and f'FLOOR {f}' in hud and out

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':960,'height':600}); errs=[]; missing=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
    pg.on('response',lambda r: r.status>=400 and missing.append(r.url))
    ext=[]; pg.on('request',lambda r: not r.url.startswith(('http://localhost','data:')) and ext.append(r.url))
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(2000)
    pg.click('#btnStart'); pg.wait_for_timeout(1500)
    JS("__game.events.cool=1e9")   # random events are tested separately
    # --- player
    tp(0,5)
    for k,axis,sign in [('w',2,-1),('s',2,1),('a',0,-1),('d',0,1)]:
        tp(0,5); JS("__game.camera.yaw=0"); a=pos(); pg.keyboard.down(k); pg.wait_for_timeout(700); pg.keyboard.up(k); pg.wait_for_timeout(300); c=pos()
        check('Player',f'{k.upper()} moves the right way',(c[axis]-a[axis])*sign>1,f'delta {c[axis]-a[axis]:+.1f} m')
    def dist(sprint):
        tp(-6,13); JS("__game.camera.yaw=-Math.PI/2;__game.stats.energy=100")
        if sprint: pg.keyboard.down('Shift')
        a=pos(); pg.keyboard.down('w'); pg.wait_for_timeout(900); pg.keyboard.up('w'); pg.keyboard.up('Shift'); pg.wait_for_timeout(200); return pos()[0]-a[0], JS("__game.stats.energy")
    wd,_=dist(False); sd,en=dist(True)
    check('Player','Sprint is faster than walking',sd>wd*1.35,f'{wd:.1f} m vs {sd:.1f} m'); check('Player','Sprint drains energy',en<99,f'energy {en:.0f}')
    tp(0,5); key_h=0
    pg.keyboard.down('Space'); top=0
    for i in range(12): pg.wait_for_timeout(50); top=max(top,pos()[1])
    pg.keyboard.up('Space'); pg.wait_for_timeout(900)
    check('Player','Jump rises and lands',top>.5 and pos()[1]<.01,f'peak {top:.2f} m')
    tp(-19,5); JS("__game.camera.yaw=Math.PI/2"); pg.keyboard.down('w'); pg.wait_for_timeout(2000); pg.keyboard.up('w')
    check('Player','Collision: outer wall stops the player',-22<pos()[0]<-21.4,f'x={pos()[0]:.2f}')
    tp(-9,10.5); JS("__game.camera.yaw=0"); pg.keyboard.down('w'); pg.wait_for_timeout(1200); pg.keyboard.up('w')
    check('Player','Collision: reception desk is solid',pos()[2]>8.8,f'z={pos()[2]:.2f}')
    tp(0,5); y0=JS("__game.camera.yaw"); pg.mouse.move(400,300); pg.mouse.down(); pg.mouse.move(600,330,steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
    check('Player','Mouse rotates the camera',abs(JS("__game.camera.yaw")-y0)>.2)
    JS("document.exitPointerLock()"); pg.wait_for_timeout(300)
    if JS("__game.ui.panel"): key('Escape')
    key('Escape'); paused=pg.is_visible('#pausePanel'); a=pos(); pg.keyboard.down('w'); pg.wait_for_timeout(600); pg.keyboard.up('w')
    check('Player','Esc pauses and freezes movement',paused and pos()==a); key('Escape')
    a=pos(); pg.keyboard.down('w'); pg.wait_for_timeout(600); pg.keyboard.up('w')
    check('Player','Esc resumes',not pg.is_visible('#pausePanel') and pos()!=a)
    pg.screenshot(path=TMP+'/t_player.png')
    # --- mission, played on foot
    def step(): return JS("__game.missions.step")
    def marker(): return pg.is_visible('#way')
    tp(0,12)
    check('Mission','Waypoint visible at start',marker())
    ok=approach('obj','phone'); key('e'); choose(1); check('Mission','1 Answer phone at Reception',ok and step()==1)
    check('Elevator','Ground to First',lift_to(1))
    ok=approach('npc','rahul'); key('e'); pg.screenshot(path=TMP+'/t_dialogue.png'); choose(1); check('Mission','2 Meet Rahul',ok and step()==2)
    ok=approach('npc','rahul'); key('e'); choose(1); check('Mission','3 Ask about the CTA',ok and step()==3,'' if ok and step()==3 else JS("JSON.stringify({ok:"+str(ok).lower()+",s:__game.missions.step,i:__game.interaction&&__game.interaction.label,p:[__game.player.x,__game.player.z],n:[__game.npc('rahul').x,__game.npc('rahul').z,__game.npc('rahul').state],t:!!__game.talking})"))
    check('Elevator','First to Second',lift_to(2))
    walk(14,-5,1.0); pg.wait_for_timeout(500); check('Mission','4 Reach QA department',step()==4)
    ok=approach('obj','checklist'); key('e'); choose(1); choose(1); check('Mission','5 Collect QA checklist',ok and step()==5)
    check('Elevator','Second to Third',lift_to(3))
    check('Elevator','Third to Ground',lift_to(0))
    check('Elevator','Ground to Third',lift_to(3))
    check('Elevator','Third to Second',lift_to(2))
    check('Elevator','Second to First',lift_to(1))
    ok=approach('obj','snehapc'); key('e'); choose(1); check('Mission','6 Find the approval thread',ok and step()==6)
    ok=approach('npc','priya'); key('e'); choose(1); choose(1); check('Mission','7 Confront Priya',ok and step()==7)
    walk(-10,-4,1.5); pg.wait_for_timeout(4000); check('Mission','8 Return to MarTech bay',step()==8)
    pg.screenshot(path=TMP+'/t_finale.png')
    money=JS("__game.stats.money"); ok=approach('npc','rahul'); key('e'); pg.screenshot(path=TMP+'/t_endings.png'); choose(3); pg.wait_for_timeout(500)
    check('Mission','9 Final conversation completes mission',ok and JS("__game.missions.done"),JS("__game.missions.ending"))
    check('Mission','Reward applied and completion screen shown',JS("__game.stats.money")==money+500 and pg.is_visible('#completePanel'))
    pg.screenshot(path=TMP+'/t_complete.png'); key('Escape')
    # --- more lift
    check('Elevator','First to Ground',lift_to(0))
    seq=[1,3,0,2,1,0]; check('Elevator','Six consecutive trips without leaving the car logic',all(lift_to(f) for f in seq),str(seq))
    a=pos(); walk(0,-10,.6); check('Elevator','Movement works after exiting',pos()[2]>-11)
    walk(0,-14.6,.5); key('q'); pg.wait_for_function("__game.lift.open>0.95"); walk(0,-17,.3,straight=True)
    key('q'); JS('__game.camera.yaw=Math.PI'); pg.keyboard.down('w'); pg.keyboard.press('3'); walk(0,-13.5,.5,straight=True,limit=8); pg.wait_for_timeout(2500)
    check('Elevator','Stepping out while doors close cancels safely',JS("__game.floor")==0 and pos()[2]>-15 )
    pg.wait_for_function("__game.lift.state==='closed'",timeout=20000); key('q'); pg.wait_for_function("__game.lift.open>0.95"); walk(0,-16,.2,straight=True); pg.wait_for_timeout(9000)
    check('Elevator','Doors never close on a player in the doorway',JS("__game.lift.open")>.95)
    # --- other endings (step set by script)
    for i,name in [(1,'expose'),(2,'protect'),(3,'process')]:
        JS("(()=>{const g=__game;g.floor=1;g.missions.step=8;g.missions.stageFinale();g.player.place(-10,-3);g.camera.snap(g)})()"); pg.wait_for_timeout(2500)
        approach('npc','rahul'); key('e'); choose(i); check('Mission',f'Ending "{name}" (step set by script)',JS("__game.missions.ending")==name); key('Escape')
    JS("(()=>{const g=__game;g.stats.rep=40;g.missions.step=8;g.missions.stageFinale();g.player.place(-10,-3);g.camera.snap(g)})()"); pg.wait_for_timeout(2500)
    approach('npc','rahul'); key('e'); choose(4); check('Mission','Diplomatic ending locked below Reputation 55',not JS("__game.missions.done")); key('Escape')
    JS("(()=>{const g=__game;g.missions.step=9;g.missions.releaseCast();g.missions.apply();g.stats.rep=60})()"); pg.wait_for_timeout(6000)
    # --- save / continue
    JS("__game.save()"); before=JS("[__game.stats.money,__game.missions.step]"); pg.reload(); pg.wait_for_timeout(2500); pg.click('#btnContinue'); pg.wait_for_timeout(1000)
    check('Save','Continue restores money and mission progress',JS("[__game.stats.money,__game.missions.step]")==before,str(before))
    check('Browser','No JavaScript errors',not errs,str(errs[:3])); check('Browser','No missing files',not missing,str(missing)); check('Browser','No external requests (runs offline)',not ext,str(ext[:3]))
    b.close()
srv.terminate()
json.dump(results,open(TMP+'/results_main.json','w'))
print(sum(r[2] for r in results),'/',len(results),'passed')
