// Mission 1: The Missing CTA. Progress is a single step number so it saves and restores cleanly.
import { Node } from './engine.js';

export const STEPS = [
  ['Answer the ringing phone at Reception', 'Ground floor. Follow the yellow marker.'],
  ['Meet Rahul from MarTech', 'Floor 1. Take the lift.'],
  ['Ask Rahul about the missing CTA', 'Talk to him again.'],
  ['Travel to the QA department', 'Floor 2, QA pod.'],
  ['Collect the QA checklist', 'It is the glowing clipboard on a QA desk.'],
  ['Find out who approved the creative', 'Sneha’s computer on Floor 1 has the thread.'],
  ['Confront Priya, the manager', 'Floor 1. Bring the evidence.'],
  ['Return to the MarTech bay', 'Everyone is gathering there.'],
  ['Have the final conversation with Rahul', 'Choose how this ends.']
];

export class Missions {
  constructor(game) {
    this.game = game; this.step = 0; this.ending = ''; this.extra = false;
    const f = game.floors;
    this.phone = new Node('box', 0xe0453f, [-10.2, 1.33, 8], [.5, .2, .35]); this.phone.part('box', 0x222a3b, [0, .8, 0], [1.1, .5, .35]); f[0].props.push(this.phone);
    this.clip = new Node('box', 0xffd166, [15.7, 1.3, -10.2], [.42, .05, .56]); this.clip.part('box', 0xffffff, [0, .7, .05], [.8, .4, .8]); f[2].props.push(this.clip);
    f[0].obj('phone', -10.2, 8, 'Answer the phone', 'mission', { r: 2.2, when: () => this.step === 0 });
    f[2].obj('checklist', 15.7, -10.2, 'Pick up QA checklist', 'mission', { r: 2.2, when: () => this.step === 4 });
    f[1].obj('snehapc', 12.3, -10, 'Read the approval thread', 'mission', { r: 2.4, when: () => this.step === 5 });
    this.apply();
  }
  get done() { return this.step >= STEPS.length; }
  objective() { return this.done ? ['Free roam: office is yours', 'Run deliveries from the Reception gig board. Break up fights. Earn money.'] : STEPS[this.step]; }
  apply() { this.phone.visible = this.step === 0; this.clip.visible = this.step <= 4; }
  advance(to) {
    this.step = to; this.apply(); this.game.audio.sfx('good');
    if (!this.done) this.game.ui.toast('NEW OBJECTIVE: ' + STEPS[to][0]);
    this.game.save();
  }
  target() {
    const g = this.game, npc = id => { const n = g.npc(id); return { floor: n.floor, x: n.x, z: n.z, y: 2.6 }; };
    switch (this.step) {
      case 0: return { floor: 0, x: -10.2, z: 8, y: 2.2 };
      case 1: case 2: case 8: return npc('rahul');
      case 3: return { floor: 2, x: 14, z: -6, y: 2.4 };
      case 4: return { floor: 2, x: 15.7, z: -10.2, y: 2.2 };
      case 5: return { floor: 1, x: 12.3, z: -10, y: 2.4 };
      case 6: return npc('priya');
      case 7: return { floor: 1, x: -10, z: -4, y: 2.4 };
      default: return null;
    }
  }
  update(dt) {
    const g = this.game, p = g.player;
    this.clip.p[1] = 1.3 + Math.sin(performance.now() / 250) * .08; this.clip.glow = .6;
    this.phone.r[2] = Math.sin(performance.now() / 45) * (Math.sin(performance.now() / 400) > 0 ? .1 : 0);
    if (this.step === 3 && g.floor === 2 && Math.hypot(p.x - 14, p.z + 9) < 6.5 && !g.talking) this.advance(4);
    if (this.step === 7 && g.floor === 1 && Math.hypot(p.x + 10, p.z + 4) < 3.5 && !g.talking) { this.stageFinale(); this.advance(8); }
  }
  stageFinale() {
    const g = this.game, f = g.floors[1];
    if (g.events?.current?.def.cast.some(id => ['rahul', 'priya', 'aman'].includes(id))) g.events.end(false, 'Kalesh paused: the campaign comes first.');
    for (const [id, x, z] of [['rahul', -10, -4.6], ['priya', -8.8, -3.4], ['aman', -8.8, -5.6]]) {
      const n = g.npc(id);
      n.standUp(); n.floor = 1; if (id !== 'priya') n.place(x, z); else n.place(-7, -2);
      n.direct('pose', { pose: 'idle' }); if (id === 'priya') { n.override = 'walk'; n.go(f, x, z, () => n.direct('pose', { pose: 'argue' }), 2.4); }
    }
    g.npc('rahul').say('Aa gaya evidence wala!', 4);
  }
  releaseCast() { for (const id of ['rahul', 'priya', 'aman']) { const n = this.game.npc(id); n.release(); this.game.goHome(n); } }

  onObject(o) {
    const g = this.game, ui = g.ui;
    if (o.id === 'phone' && this.step === 0) {
      ui.dialogue(null, 'PRIYA (on phone) · Marketing Manager', 'Campaign 9 baje live hona hai aur CTA button GAYAB hai. MarTech ne kuch toda hai. Floor 1 jao, Rahul se milo. Abhi. Kal. Abhi.', [
        { label: 'On it, ma’am.', run: () => { g.change({ rep: 3 }, g.npc('priya')); this.advance(1); } },
        { label: 'Maine toh abhi join kiya hai.', run: () => ui.dialogue(null, 'PRIYA (on phone)', 'Perfect. Fresh blame. Jao.', [{ label: '...Ji.', run: () => { g.change({ kalesh: 4 }); this.advance(1); } }]) }]);
    } else if (o.id === 'checklist' && this.step === 4) {
      const aman = g.npc('aman');
      const read = () => ui.dialogue(null, 'QA CHECKLIST · v3', 'CTA “Shop Now”: PASS ✔ (6:10 PM)\nSign-off: Aman, QA\nNote scribbled below: “Creative changed AFTER QA. Approval on email thread, ask Sneha. — 11:58 PM??”', [
        { label: 'So QA passed it WITH the button.', run: () => this.advance(5) }]);
      ui.dialogue(aman, 'AMAN · QA Engineer', 'Oye! Checklist ko haath lagane se pehle batao, tum dost ho ya escalation?', [
        { label: 'Dost. CTA ka sach dhoondhna hai.', run: () => { g.change({ rep: 2, rel: 6, network: 1 }, aman); read(); } },
        { label: 'Manager ne bheja hai. Jaldi do.', run: () => { g.change({ rel: -5, kalesh: 6 }, aman); read(); } }]);
    } else if (o.id === 'snehapc' && this.step === 5) this.evidence('Sneha’s inbox');
  }
  evidence(source) {
    this.game.ui.dialogue(null, `APPROVAL THREAD · ${source}`, 'From: Priya · Sent 11:58 PM from phone\n“Button bahut desperate lag raha hai. Remove it. Approved. Sent from my iPhone, please ignore typos and decisions.”', [
      { label: 'Screenshot. Backup. Backup ka backup.', run: () => this.advance(6) }]);
  }
  // Returns true when the mission owns this conversation.
  onTalk(n) {
    const g = this.game, ui = g.ui, say = (text, choices) => ui.dialogue(n, `${n.name.toUpperCase()} · ${n.role}`, text, choices);
    if (this.step === 1 && n.id === 'rahul') {
      say('Tum naye ho? Congratulations. Aaj se tum witness ho.', [
        { label: 'Priya ne bheja hai.', run: () => { g.change({ rel: 4, network: 1 }, n); this.advance(2); } },
        { label: 'Suna hai tumne button uda diya.', run: () => { g.change({ rel: -6, kalesh: 6 }, n); this.advance(2); } }]);
    } else if (this.step === 2 && n.id === 'rahul') {
      say('Maine Marketo mein kal sham CTA dekha tha. Wahi tha. Hara. Chamakta hua. QA ke checklist mein proof hoga — Floor 2.', [
        { label: 'Main tumhare saath hoon.', run: () => { g.change({ rel: 8, rep: 3 }, n); this.advance(3); } },
        { label: 'Proof nahi mila toh tumhara naam dunga.', run: () => { g.change({ rel: -8, kalesh: 8 }, n); this.advance(3); } }]);
    } else if (this.step === 5 && n.id === 'meera') {
      if (g.stats.network < 4) { say('Approval thread? Network banao pehle, phir gossip milegi. (Network 4 chahiye)', [{ label: 'Fair.', run: () => {} }]); }
      else say('Tumhare kaafi contacts ho gaye. Theek hai — client CC pe tha, mere paas poora thread hai.', [{ label: 'Forward karo!', run: () => { this.extra = true; this.evidence('Forwarded by Meera'); } }]);
    } else if (this.step === 6 && n.id === 'priya') {
      say('CTA mila? Nahi? Toh MarTech ko escalate karungi. CC: everyone. BCC: universe.', [
        { label: 'Ma’am, ek email dikhana tha... privately.', run: () => this.confess(n, false) },
        { label: '11:58 PM. iPhone. Yaad aaya?', run: () => this.confess(n, true) }]);
    } else if (this.step === 8 && n.id === 'rahul') this.finale(n);
    else return false;
    return true;
  }
  confess(n, savage) {
    const g = this.game;
    g.camera.shake = savage ? .6 : 0;
    g.change(savage ? { kalesh: 12, rep: -3, rel: -10 } : { rep: 6, rel: 8 }, n);
    g.ui.dialogue(n, 'PRIYA · Marketing Manager', savage ? 'Tum... mera hi email mujhe dikha rahe ho? Audacity bhi approve karni padti hai kya? MarTech bay. Sab. Abhi.' : '...Ye maine bheja? Raat ko main sirf shopping karti hoon aur approve karti hoon. MarTech bay chalo, baat karte hain.', [
      { label: 'Chaliye.', run: () => this.advance(7) }]);
  }
  finale(n) {
    const g = this.game;
    const end = (key, title, text, fx, rels) => () => {
      for (const [id, v] of Object.entries(rels)) g.npc(id).rel += v;
      g.change({ ...fx, money: 500 }); this.ending = key; this.releaseCast(); this.advance(STEPS.length);
      g.audio.sfx('win');
      g.ui.complete(title, text, `₹500 reward · Reputation ${fmt(fx.rep)} · Kalesh ${fmt(fx.kalesh)} · Network ${fmt(fx.network || 0)}`);
    };
    const diplomatic = g.stats.rep >= 55;
    g.ui.dialogue(n, 'RAHUL · MarTech Consultant', 'Sab yahin hain. Campaign 20 minute mein live hai. Button wapas lagega — par kahani kya jayegi?', [
      { label: 'Expose: “Priya ne raat ko hataya.”', run: end('expose', 'Ending: Screenshot Sarkar', 'You showed the email to the whole bay. Priya has added you to a recurring 8 AM sync. Forever.', { rep: 4, kalesh: 25, network: 1 }, { priya: -30, rahul: 20, aman: 15 }) },
      { label: 'Protect the team: “Meri galti thi.”', run: end('protect', 'Ending: Human Shield', 'You took the blame. The team owes you chai for life. HR owes you a warning letter.', { rep: -5, kalesh: -10, network: 3 }, { priya: 15, rahul: 30, aman: 25 }) },
      { label: 'Blame the process: “No version lock.”', run: end('process', 'Ending: Process Ka Kasoor', 'Nobody is guilty. A 47-slide approval framework has been born. It needs its own approval.', { rep: 6, kalesh: -5, network: 1 }, { priya: 10, rahul: 5, aman: -5 }) },
      { label: 'Diplomatic: fix it, then fix the rule.', lock: diplomatic ? '' : 'Needs Reputation 55', run: end('diplomatic', 'Ending: Corporate Jedi', 'Button restored, Priya saved face, QA now gets every late change. Somebody said “good job” out loud. Unprecedented.', { rep: 15, kalesh: -15, network: 2 }, { priya: 25, rahul: 25, aman: 20 }) }
    ]);
  }
}
const fmt = v => (v > 0 ? '+' : '') + v;
