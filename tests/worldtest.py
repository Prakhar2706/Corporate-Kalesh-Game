"""Incidents, interactions, deliveries and NPCs. Needs: pip install playwright, and Google Chrome.  Run: python tests/playtest.py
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

    # --- every incident (player placed next to the target by script, then real E and number keys)
    def reset(floor=0):
        JS(f"(()=>{{const g=__game;if(g.events.current)g.events.end(true,'reset');g.ui.close();g.ui.endDialogue();g.jobs.cancel();g.player.stand();if(g.fun.riding)g.fun.toggleChair();g.fun.heat=0;g.fun.race=null;g.fun.gate.visible=false;g.lift.state='closed';g.lift.open=0;g.floor={floor};g.player.place(0,-10);g.stats.energy=100;g.stats.money=500;g.stats.kalesh=40;for(const n of g.npcs){{n.release();n.floor=n.home;n.start(g.floors[n.floor])}}}})()"); pg.wait_for_timeout(200)
    def trigger(i): return JS(f"__game.events.trigger('{i}')")
    def done(): return JS("__game.events.current===null")
    def near_npc(i):
        JS(f"(()=>{{const g=__game,n=g.npc('{i}');g.floor=n.floor;const f=g.floors[n.floor];let x=n.x,z=n.z;for(const [dx,dz] of [[0,1.2],[0,-1.2],[1.2,0],[-1.2,0]])if(f.free(n.x+dx,n.z+dz)){{x+=dx;z+=dz;break}}g.player.place(x,z);g.camera.snap(g)}})()"); pg.wait_for_timeout(350)
    def near_obj(i,floor):
        JS(f"(()=>{{const g=__game;g.floor={floor};const f=g.floors[{floor}],o=f.objects.find(o=>o.id==='{i}');const c=f.nearestFree(f.cell(o.x,o.z));g.player.place(f.gx0+(c%f.nx+.5)*f.cs,f.gz0+(Math.floor(c/f.nx)+.5)*f.cs);g.camera.snap(g)}})()"); pg.wait_for_timeout(350)
    for ev,a,b_,floor in [('owner','sneha','karan',1),('salesmkt','vikram','priya',3),('devqa','rohan','aman',2),('appraisal','saurabh','ashish',3),('qareject','mohit','priya',1),('lunch','ankit','varun',0)]:
        reset(floor); JS("__game.floor="+str((floor+1)%4)); started=trigger(ev); JS(f"__game.floor={floor};__game.player.place(-1,12)")
        try: pg.wait_for_function(f"__game.npc('{a}').state==='argue'&&__game.npc('{b_}').state==='argue'",timeout=40000); arrived=True
        except Exception: arrived=False
        pg.wait_for_timeout(500); near_npc(a)
        if ev=='salesmkt': pg.screenshot(path=TMP+'/t_fight.png')
        key('e'); choose(1)
        check('Incident',f'{ev}: both walk in, argue, player resolves',started and arrived and done())
    reset(2); JS("__game.floor=2"); ok=trigger('deploy'); pg.wait_for_timeout(1500); fled=JS("__game.npcs.filter(n=>n.state==='flee').length"); pg.screenshot(path=TMP+'/t_fire.png')
    for i in range(3): near_obj(f'fix-deploy-{i}',2); key('e')
    check('Incident','deploy: NPCs panic, 3 servers restarted',ok and fled>0 and done() and JS("__game.npcs.every(n=>n.state!=='flee')"),f'{fled} fleeing')
    reset(2); ok=trigger('tickets')
    for i in range(4): near_obj(f'fix-tickets-{i}',2); key('e')
    check('Incident','tickets: 4 tickets closed',ok and done())
    reset(1); ok=trigger('wrongfile'); near_obj('printer',1); key('e'); choose(1); check('Incident','wrongfile: sheet grabbed from printer',ok and done())
    reset(1); trigger('wrongfile'); JS("__game.player.place(-19,8)"); k0=JS("__game.stats.kalesh")
    try: pg.wait_for_function("__game.events.current===null",timeout=60000)
    except Exception: pass
    check('Incident','wrongfile: ignoring it lets Karan reach the printer',done() and JS("__game.stats.kalesh")>k0)
    reset(1); ok=trigger('missing'); JS("__game.floor=0"); near_npc('nikhil'); key('e'); choose(1); following=JS("__game.npc('nikhil').state")=='follow'
    check('Incident','missing: found and starts following',ok and following)
    tp(0,-13); key('q'); pg.wait_for_function("__game.lift.open>0.95"); rode=lift_to(3); pg.wait_for_timeout(1500)
    nf=JS("__game.npc('nikhil').floor"); check('Incident','missing: follower comes through the lift',rode and nf==3,f'floor {nf}')
    s=JS("[__game.npc('saurabh').x,__game.npc('saurabh').z]"); walk(s[0],s[1],2.2)
    try: pg.wait_for_function("__game.events.current===null",timeout=30000)
    except Exception: pass
    check('Incident','missing: escort delivered to Saurabh',done())
    reset(0); ok=trigger('hr')
    try: pg.wait_for_function("!!__game.talking",timeout=30000)
    except Exception: pass
    caught=JS("!!__game.talking"); choose(1); check('Incident','hr: she chases, catches, excuse resolves it',ok and caught and done())
    reset(0); trigger('hr'); JS("__game.events.current.left=0.3;__game.player.place(18,12)"); pg.wait_for_timeout(1500); check('Incident','hr: surviving the timer is a win (timer shortened)',done())
    reset(1); ok=trigger('onetask')
    try: pg.wait_for_function("!!__game.talking",timeout=30000)
    except Exception: pass
    choose(2); check('Incident','onetask: manager finds you, accepting creates a delivery',ok and done() and JS("!!__game.jobs.job"))
    reset(3); ok=trigger('escalation'); near_obj('escphone',3); key('e'); choose(3); check('Incident','escalation: phone answered',ok and done())
    reset(3); ok=trigger('meeting'); JS("(()=>{const g=__game,s=g.floors[3].seats.conf1;g.player.place(s.ax,s.az)})()"); pg.wait_for_timeout(400); key('e'); pg.wait_for_timeout(600); choose(3)
    check('Incident','meeting: sit in conference room, answer',ok and done())
    reset(0); JS("__game.events.recent=[];__game.missions.step=9;__game.events.cool=0.5"); pg.wait_for_timeout(2500)
    check('Incident','scheduler starts an incident by itself',not done(),str(JS("__game.events.current&&__game.events.current.def.id"))); reset(0); JS("__game.events.cool=1e9")
    # --- delivery, walked
    reset(0); JS("__game.jobs.n=0"); approach('obj','gigs'); key('e'); check('Delivery','accept a job at the gig board',JS("!!__game.jobs.job"))
    JS("__game.jobs.job.to=__game.npc('manish')")
    ok=approach('obj','coffee'); key('e'); check('Delivery','pick up the item',ok and JS("__game.jobs.carrying"))
    pg.screenshot(path=TMP+'/t_carry.png')
    m=JS("__game.stats.money"); ok=approach('npc','manish'); key('e'); choose(1); got=JS("__game.stats.money")-m
    check('Delivery','hand over and get paid',ok and got>0 and not JS("!!__game.jobs.job"),f'₹{got}')
    reset(0); JS("__game.jobs.start();__game.jobs.job.picked=true;__game.camera.yaw=0"); tp(0,8); pg.keyboard.down('Shift'); pg.keyboard.down('w'); pg.wait_for_timeout(1500); pg.keyboard.up('w'); pg.keyboard.up('Shift')
    st=JS("__game.jobs.job&&__game.jobs.job.stab"); check('Delivery','sprinting spills the load',st is not None and st<95,f'condition {st and round(st)}%')
    # --- every object and seat
    reset(0); bad=[]; total=0
    for f in range(4):
        for o in JS(f"__game.floors[{f}].objects.filter(o=>!o.when&&!o.temp&&o.kind!=='lift').map(o=>[o.id,o.label,o.kind])"):
            reset(f); JS("for(const n of __game.npcs){n.floor=9;n.direct('pose',{pose:'idle'})}"); near_obj(o[0],f); total+=1
            lab=JS("__game.interaction&&__game.interaction.label")
            if not lab or not (lab==o[1] or o[2]=='door'): bad.append((f,o[0],lab)); continue
            before=JS("JSON.stringify([__game.stats,!!__game.talking,__game.ui.panel,!!__game.jobs.job,document.querySelector('#toast').textContent='',__game.floors[__game.floor].doors.map(d=>d.want)])")
            key('e')
            after=JS("JSON.stringify([__game.stats,!!__game.talking,__game.ui.panel,!!__game.jobs.job,document.querySelector('#toast').textContent,__game.floors[__game.floor].doors.map(d=>d.want)])")
            if before==after: bad.append((f,o[0],'no effect'))
    check('Interaction',f'all {total} fixed objects show a prompt and do something',not bad,str(bad))
    bad=[]; total=0
    for f in range(4):
        reset(f); JS("for(const n of __game.npcs){n.floor=9;n.direct('pose',{pose:'idle'})}")
        for sid in JS(f"Object.keys(__game.floors[{f}].seats)"):
            JS(f"(()=>{{const g=__game,s=g.floors[{f}].seats['{sid}'];g.floor={f};g.player.place(s.ax,s.az)}})()"); pg.wait_for_timeout(120); total+=1
            lab=JS("__game.interaction&&__game.interaction.label")
            if lab!='Sit down': bad.append((f,sid,lab)); continue
            key('e',80); sat=JS("!!__game.player.seat"); key('w',80); up=JS("!__game.player.seat")
            if not (sat and up): bad.append((f,sid,sat,up))
    check('Interaction',f'sit and stand on {total} seats',not bad,str(bad[:6]))
    reset(3); near_obj('cabin1',3); key('e'); pg.wait_for_timeout(1500); op=JS("__game.floors[3].doors.find(d=>d.id==='cabin1').open"); walk(12.5,-11,.6,straight=True)
    check('Interaction','door opens and you can walk into the room',op>.9 and pos()[0]>11,f'x={pos()[0]:.1f}')
    # --- every employee can be talked to
    reset(0); JS("__game.missions.step=9"); bad=[]
    for i in JS("__game.npcs.map(n=>n.id)"):
        reset(0); JS("__game.missions.step=9;for(const n of __game.npcs){n.direct('pose',{pose:'idle'})}"); near_npc(i); name=JS(f"__game.npc('{i}').name")
        key('e')
        if not (pg.is_visible('#dialogue') and name.upper() in pg.inner_text('#speaker').upper()): bad.append((i,JS("__game.interaction&&__game.interaction.label")))
    check('NPC','all 24 employees open their own dialogue',not bad and JS("__game.npcs.length")==24,str(bad))
    # --- routines over time
    reset(0); JS("window.__moved={};window.__stuck=new Set();const start=Object.fromEntries(__game.npcs.map(n=>[n.id,[n.x,n.z]]));window.__t=setInterval(()=>{const g=__game;for(const n of g.npcs){if(Math.hypot(n.x-start[n.id][0],n.z-start[n.id][1])>1.5)__moved[n.id]=1;if(!n.seat&&g.floors[n.floor].colliders.some(c=>!c.off&&c.tag!=='door'&&c.tag!=='chair'&&c.tag!=='liftdoor'&&n.x>c.x0+.1&&n.x<c.x1-.1&&n.z>c.z0+.1&&n.z<c.z1-.1))__stuck.add(n.id)}},200)")
    pg.wait_for_timeout(60000)
    moved=JS("Object.keys(__moved).length"); stuck=JS("[...__stuck]")
    check('NPC','routines move people around (60 s watch)',moved>=18,f'{moved}/24 moved'); check('NPC','nobody inside furniture or walls',not stuck,str(stuck))
    # --- menus, directory, shop
    reset(0); JS("__game.missions.step=9;__game.stats.network=5;__game.stats.money=1000"); key('Tab'); rows=pg.locator('#dirList .row').count(); pg.locator('#dirList button').first.click(); pg.wait_for_timeout(300)
    check('UI','directory lists everyone and Track works',rows==24 and JS("!!__game.tracked"),f'{rows} rows')
    JS("__game.tracked=null;for(const n of __game.npcs){n.direct('pose',{pose:'idle'})}"); near_npc('manish'); key('e'); choose(1); opened=pg.is_visible('#shopPanel'); pg.locator('#shopList button').first.click(); pg.wait_for_timeout(300)
    check('UI','admin shop opens and sells an item',opened and JS("__game.stats.shoes&&__game.stats.money===600")); key('Escape')
    pg.click('#btnPause'); pg.click('#pausePanel [data-open=settings]'); pg.locator('#sShadow').uncheck(); pg.click('#settingsPanel [data-close]'); check('UI','settings change applies',JS("__game.renderer.shadows===false")); JS("__game.renderer.shadows=true")
    pg.click('#btnPause'); pg.click('#btnMenu'); pg.wait_for_timeout(2500); m=pg.is_visible('#menu')
    pg.click('#menu [data-open=controls]'); c=pg.is_visible('#controlsPanel'); pg.click('#controlsPanel [data-close]'); pg.click('#menu [data-open=settings]'); st=pg.is_visible('#settingsPanel'); pg.click('#settingsPanel [data-close]')
    check('UI','return to menu; Controls and Settings open from it',m and c and st)
    pg.click('#btnStart'); pg.wait_for_timeout(800); check('Save','Start New Game resets progress',JS("__game.missions.step===0&&__game.stats.money===100"))
    print('INFO character parts drawn on ground floor:',JS("__game.renderer.drawCalls"))
    fps=JS("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<3000?requestAnimationFrame(f):r(n/3)};requestAnimationFrame(f)})")
    print('INFO fps with software rendering (no GPU):',round(fps,1))
    check('Browser','No JavaScript errors',not errs,str(errs[:3]))
    b.close()
srv.terminate()
json.dump(results,open(TMP+'/results_world.json','w'))
print(sum(r[2] for r in results),'/',len(results),'passed')
