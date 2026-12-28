// Random office incidents. Every one needs the player to go somewhere and do something.
import { Node } from './engine.js';

const rnd = a => a[Math.floor(Math.random() * a.length)];

// Arguments: two people walk to a spot and fight until you step in (or everyone regrets it).
const fight = (id, title, floor, a, b, spot, lines, choices, minKalesh = 0) => ({
  id, title, floor, cast: [a, b], minKalesh, time: 75, lines, choices,
  start(e) {
    const g = e.game, f = g.floors[floor], [A, B] = [g.npc(a), g.npc(b)];
    e.hint = `${A.name} vs ${B.name}. Go and intervene.`; e.marker = { x: spot[0], z: spot[1] };
    [A, B].forEach((n, i) => {
      g.bring(n, floor); n.override = 'walk'; n.mood = 'angry';
      n.go(f, spot[0] + (i ? .8 : -.8), spot[1], () => { n.direct('argue', { foe: i ? A : B }); n.mood = 'angry'; }, 3);
    });
    let t = 1, k = 0;
    e.tick = dt => {
      if ((t -= dt) > 0 || A.state !== 'argue' || B.state !== 'argue' || g.talking) return;
      t = 3; (k % 2 ? B : A).say(lines[k % lines.length], 2.9); k++;
      // colleagues gather round and stare
      for (const n of g.npcs) if (n.floor === floor && n !== A && n !== B && !n.override && !n.seat && Math.hypot(n.x - spot[0], n.z - spot[1]) < 7) { n.face(spot[0], spot[1]); n.say(rnd(['👀', 'Popcorn lao.', 'Record kar!', 'Uh-oh.']), 2); n.wait = 3; }
    };
    e.talk = n => {
      if (n !== A && n !== B) return false;
      g.ui.dialogue(n, title.toUpperCase(), [[A, lines[0]], [B, lines[1]]], choices.map(([label, reply, fx, favour]) => ({
        label, run: () => {
          if (favour === 0) { A.rel += 8; B.rel -= 8; } if (favour === 1) { B.rel += 8; A.rel -= 8; }
          g.change(fx); e.finish(true, reply);
        }
      })));
      return true;
    };
  }
});

const FIGHTS = [
  fight('owner', 'Task ownership war', 1, 'sneha', 'karan', [-6, -3], ['Ye task tumhara tha!', 'Jira mein assignee “Unassigned” hai. Matlab universe.', 'Tumne “I’ll check” bola tha!', 'Check kiya. Task exist karta hai. Done.'], [
    ['Sneha sahi hai.', 'Karan ne ek dashboard banaya: “Enemies”. Tum top pe ho.', { rep: 2, kalesh: 6 }, 0],
    ['Karan sahi hai.', 'Sneha: “Noted.” Sabse khatarnak shabd.', { rep: 1, kalesh: 8 }, 1],
    ['Task mujhe de do.', 'Dono khush. Tum barbaad. Lekin hero.', { rep: 8, energy: -15, kalesh: -6, network: 1 }]]),
  fight('salesmkt', 'Sales vs Marketing', 3, 'vikram', 'priya', [0, -3], ['Marketing ke leads bekaar hain!', 'Sales follow-up 3 hafte baad karta hai!', 'Lead ne “unsubscribe” bola!', 'Kyunki tumne 11 baje call kiya!'], [
    ['Data dekhte hain.', 'Dono chup. Data kisi ko pasand nahi.', { rep: 7, kalesh: -10, network: 1 }],
    ['Blame MarTech!', 'Dono ek ho gaye. Tumhare khilaaf nahi, Rahul ke. Sorry Rahul.', { kalesh: 10, rep: -2 }],
    ['FIGHT! FIGHT! FIGHT!', 'HR ko video bhej di gayi hai. Tum director ho ab. Video ke.', { kalesh: 22, rep: -6 }]], 0),
  fight('devqa', '“Works on my machine”', 2, 'rohan', 'aman', [0, -5], ['Bug reproduce nahi ho raha!', 'Ho raha hai. Har baar. Meri aankhon ke saamne.', 'Tumne galat click kiya!', 'User bhi galat hi click karega!'], [
    ['Saath mein reproduce karo.', 'Bug dikh gaya. Rohan ne use “feature” declare kiya. Shanti.', { rep: 6, kalesh: -8, network: 1 }],
    ['QA hamesha sahi.', 'Aman emotional ho gaya. Rohan ne tumhara laptop yaad rakh liya.', { kalesh: 7 }, 1],
    ['Ship it anyway.', 'Production ne dua maangi.', { kalesh: 18, rep: -4 }, 0]]),
  fight('appraisal', 'Appraisal discussion (loud)', 3, 'saurabh', 'ashish', [4, -5], ['Sir rating 3 kyun? Maine weekend diya!', 'Weekend optional tha. Isliye bonus bhi optional hai.', 'Aapne “outstanding” bola tha!', 'Outstanding matlab pending. Jaise tumhari hike.'], [
    ['Sir, numbers dekhiye.', 'Ashish ne numbers dekhe. Phir ghadi. Phir meeting yaad aayi. Half win.', { rep: 5, network: 1 }],
    ['Saurabh, LinkedIn kholo.', 'Saurabh: “Open to work.” Ashish: “Open to 4% hike.” WOW.', { kalesh: 14, rep: -3 }, 0],
    ['Sir bilkul sahi.', 'Ashish khush. Saurabh ab tumhe har status mein CC karega.', { rep: 3, kalesh: 4 }, 1]]),
  fight('qareject', 'QA rejected the approved campaign', 1, 'mohit', 'priya', [6, 3], ['Approved creative mein link galat hai. Reject.', 'Client ne latest version approve kiya tha!', 'Latest matlab kal wala ya aaj subah wala?', 'Aaj wala jo kal bheja tha!'], [
    ['Link theek karke re-QA.', 'Sensible solution. Sab shocked. Kisi ne tali bajayi.', { rep: 7, kalesh: -7, energy: -5 }],
    ['Bhej do, kal sorry mail.', '“Apologies for the earlier email” drafted. In advance.', { kalesh: 16, rep: -4 }, 1]]),
  fight('lunch', 'Meeting invite during lunch', 0, 'ankit', 'varun', [2, -6], ['1:15 pe invite bheja hai, accept karo.', 'Mera tiffin khula hai. Ye war crime hai.', 'Working lunch hai!', 'Toh bill company degi?'], [
    ['Lunch is sacred.', 'Poora cafeteria khada hoke salute.', { rep: 5, network: 2, kalesh: 4 }, 1],
    ['Meeting mein paratha lao.', 'Meeting successful. Pehli baar history mein.', { rep: 4, kalesh: -8, money: 20 }]])
];

// Timed "fix these things" incidents.
const repair = (id, title, hint, spots, actor, shout, panic, minKalesh = 0) => ({
  id, title, floor: 2, cast: [actor], minKalesh, time: 70, shout,
  start(e) {
    const g = e.game, f = g.floors[2], A = g.npc(actor);
    e.hint = hint; e.need = spots.length; e.marker = { x: spots[0][0], z: spots[0][1] };
    const flames = spots.map(([x, z], i) => {
      const n = new Node('cone', 0xff5a2f, [x, 2.9, z], [.5, .7, .5]); n.glow = 1.2; f.props.push(n);
      f.obj(`fix-${id}-${i}`, x, z - (id === 'deploy' ? .8 : 0), id === 'deploy' ? 'Restart server' : 'Close ticket', 'fix', { r: 2, temp: true, i, prio: 2 });
      return n;
    });
    const runners = panic ? g.npcs.filter(n => n.floor === 2 && !n.override) : [];
    runners.forEach(n => { n.direct('flee'); n.say(rnd(['PRODUCTION DOWN!', 'Rollback! ROLLBACK!', 'Mummyyy!', 'Kisne deploy kiya?!']), 4); });
    e.tick = () => {
      flames.forEach((n, i) => { n.s = [.5, .6 + Math.sin(performance.now() / 90 + i) * .2, .5]; });
      if (!A.bubble) A.say(shout, 3);
    };
    e.object = o => {
      if (o.kind !== 'fix') return false;
      flames[o.i].visible = false; o.gone = true; g.audio.sfx('good'); g.player.emote = 'angry'; g.player.emoteT = .6;
      const left = flames.findIndex(n => n.visible);
      if (left < 0) { g.change({ rep: 8, money: 150, kalesh: -5, network: 1 }); e.finish(true, 'Sab green. Credit manager ko mil gaya, paisa tumhe.'); }
      else { e.marker = { x: spots[left][0], z: spots[left][1] }; g.ui.toast(`${flames.filter(n => n.visible).length} left!`); }
      return true;
    };
    e.cleanup = () => { flames.forEach(n => f.props.splice(f.props.indexOf(n), 1)); f.objects = f.objects.filter(o => o.kind !== 'fix'); runners.forEach(n => n.release()); };
  }
});

export const EVENTS = [
  ...FIGHTS,
  repair('deploy', 'Production deployment FAILED', 'Restart all 3 servers in the Floor 2 server room.', [[-19.6, 13.6], [-17.2, 13.6], [-14.8, 13.6]], 'rohan', 'Maine sirf ek semicolon push kiya!', true, 30),
  repair('tickets', 'IT ko 20 complaints', 'Close 4 tickets at the flashing spots on Floor 2.', [[-15.7, -7], [15.7, -8], [3, 6], [15.7, 3]], 'raj', 'Ticket. Raise. Karo. Sab. Ek. Saath. Nahi!', false),
  {
    id: 'wrongfile', title: 'Salary sheet sent to printer!', floor: 1, cast: ['karan', 'sneha'], time: 50,
    start(e) {
      const g = e.game, f = g.floors[1], K = g.npc('karan'), S = g.npc('sneha');
      e.hint = 'Grab it from the Floor 1 printer before Karan reads it.'; e.marker = { x: 5, z: -10 };
      S.say('OH NO. Galat file print ho gayi!', 5);
      let wait = 16, walking = false;
      e.tick = dt => {
        wait -= dt;
        if (!walking && wait <= 0) {
          walking = true; K.override = 'walk'; K.say('Mera print aa gaya kya?', 4);
          K.go(f, 5, -9.9, () => { K.say('₹42 LAKH?! SNEHA KO?!', 5); g.change({ kalesh: 18 }); e.finish(false, 'Karan read it. The whole floor knows everyone’s salary now.'); }, 1.5);
        }
      };
      e.object = o => {
        if (o.id !== 'printer') return false;
        g.change({ rep: 5, network: 1 }); S.rel += 15;
        g.ui.dialogue(null, 'PRINTER · CONFIDENTIAL', 'You are holding the salary sheet. Everyone’s. Including Director’s “travel allowance”.', [
          { label: 'Shred it. Saw nothing.', run: () => { g.change({ rep: 6 }); e.finish(true, 'Sneha: “Aaj se tum mere favourite ho.”'); } },
          { label: 'Peek... then shred.', run: () => { g.change({ kalesh: 8, network: 2 }); e.finish(true, 'You now know things. Heavy is the head.'); } }]);
        return true;
      };
    }
  },
  {
    id: 'missing', title: 'Nikhil vanished before the deadline', floor: 0, cast: ['nikhil', 'saurabh'], time: 110,
    start(e) {
      const g = e.game, N = g.npc('nikhil'), S = g.npc('saurabh');
      g.bring(N, 0, -17, -12); N.direct('pose', { pose: 'idle' }); S.say('NIKHIL KAHAN HAI?!', 6);
      e.hint = 'Find him (Ground floor pantry). Escort him to Saurabh on Floor 3.'; e.marker = { x: -17, z: -12 };
      let found = false;
      e.tick = () => {
        if (!found) return;
        e.floor = S.floor; e.marker = { x: S.x, z: S.z };
        if (N.floor === S.floor && Math.hypot(N.x - S.x, N.z - S.z) < 4) { N.say('Main toh... research pe tha. Samosa research.', 5); g.change({ rep: 8, money: 120, network: 1 }); e.finish(true, 'Deadline saved. Nikhil will never forgive you.'); }
      };
      e.talk = n => {
        if (n !== N || found) return false;
        g.ui.dialogue(N, 'NIKHIL · hiding in pantry', 'Shhh! Saurabh ko mat batana. Main sirf teen ghante ka break le raha hoon.', [
          { label: 'Chalo, mere saath.', run: () => { found = true; N.direct('follow'); e.hint = 'Walk Nikhil to Saurabh on Floor 3. He follows you into the lift.'; } },
          { label: 'Main kuch nahi dekha.', run: () => { g.change({ network: 2, kalesh: 10, rep: -4 }); e.finish(false, 'Saurabh is now calling Nikhil’s mother.'); } }]);
        return true;
      };
    }
  },
  {
    id: 'hr', title: 'HR attendance drive!', floor: null, cast: ['nehahr'], time: 30,
    start(e) {
      const g = e.game, H = g.npc('nehahr'), floor = g.floor;
      e.floor = floor; g.bring(H, floor, 0, -14.5); H.direct('follow'); H.say('Attendance! Sabka! Ab!', 4);
      e.hint = 'Run! Avoid Neha HR for 30 seconds (or take the lift).';
      e.tick = () => {
        e.marker = { x: H.x, z: H.z };
        if (g.floor !== floor) H.direct('pose', { pose: 'idle' });
        if (g.floor === floor && H.floor === floor && Math.hypot(H.x - g.player.x, H.z - g.player.z) < 1.9 && !g.talking) {
          g.ui.dialogue(H, 'NEHA HR', 'Office attendance 5 din mandatory. Kal tum kahan the?', [
            { label: 'Client site pe tha.', run: () => { g.change({ kalesh: 5 }); e.finish(true, 'She will “verify”. Nobody verifies.'); } },
            { label: 'WFH. Productive tha.', run: () => { g.change({ rep: -5, money: -50 }); e.finish(false, 'Half day deducted. ₹50 gone.'); } },
            { label: 'Main yahin tha. Aapne dekha nahi.', run: () => { g.change({ rep: 2, rel: -5, kalesh: 8 }, H); e.finish(true, 'Gaslighting HR. Brave.'); } }]);
        }
      };
      e.timeout = () => { g.change({ rep: 3, money: 60 }); e.finish(true, 'Escaped attendance drive. Legend.'); };
    }
  },
  {
    id: 'onetask', title: '“Ek chhota sa task hai”', floor: null, cast: ['ankit'], time: 30,
    when: g => !g.stats.headphones,
    start(e) {
      const g = e.game, A = g.npc('ankit'), floor = g.floor;
      e.floor = floor; g.bring(A, floor, 0, -14.5); A.direct('follow'); A.say('Oye! Ek second!', 4);
      e.hint = 'Ankit is looking for you.';
      e.tick = () => {
        e.marker = { x: A.x, z: A.z };
        if (g.floor === A.floor && Math.hypot(A.x - g.player.x, A.z - g.player.z) < 2 && !g.talking) {
          g.ui.dialogue(A, 'ANKIT · Team Lead', 'Ek chhota sa task hai, bas 10 minute lagenge.', [
            { label: 'Pichhle 10-minute task ka post-mortem chal raha hai.', run: () => { g.change({ kalesh: 9, rep: -2, rel: -4 }, A); e.finish(true, 'Ankit: “Savage.” He will remember.'); } },
            { label: 'Ji bilkul.', run: () => { e.finish(true, 'Task accepted. It is, obviously, a delivery.'); g.jobs.start(); g.change({ rep: 4, rel: 6 }, A); } },
            { label: 'Calendar block bhej dijiye.', run: () => { g.change({ rep: 3 }); e.finish(true, 'He does not know how. You are safe.'); } }]);
        }
      };
    }
  },
  {
    id: 'escalation', title: 'Client escalation — phone ringing', floor: 3, cast: ['meera'], time: 45,
    start(e) {
      const g = e.game, f = g.floors[3];
      const phone = new Node('box', 0xe0453f, [-12.3, 1.25, 2.4], [.6, .3, .4]); phone.glow = .8; f.props.push(phone);
      f.obj('escphone', -12.3, 2.4, 'Answer the client', 'evphone', { r: 2.2, temp: true, prio: 2 });
      e.hint = 'Answer the red phone at Accounts, Floor 3.'; e.marker = { x: -12.3, z: 2.4 };
      e.tick = () => { phone.r[2] = Math.sin(performance.now() / 45) * .12; };
      e.object = o => {
        if (o.id !== 'escphone') return false;
        g.ui.dialogue(null, 'CLIENT (very calm, very dangerous)', 'Just a gentle reminder. Aur ek small change — poora campaign blue se... thoda zyada blue.', [
          { label: 'Sir, gentle reminder red bold mein aaya hai.', run: () => { g.change({ kalesh: 12, rep: -3 }); e.finish(true, 'Client laughed. Then CC’d the CEO.'); } },
          { label: 'Sure sir, by EOD.', run: () => { g.change({ rep: 6, energy: -20, money: 80 }); e.finish(true, 'You have sold your evening.'); } },
          { label: 'Small change = rebuild. Naya timeline bhejta hoon.', run: () => { g.change({ rep: 9, kalesh: -4, network: 1 }); e.finish(true, 'Client respects boundaries?! Screenshot this.'); } }]);
        return true;
      };
      e.timeout = () => { g.change({ rep: -6, kalesh: 12 }); e.finish(false, 'Missed call. Escalation escalated.'); };
      e.cleanup = () => { f.props.splice(f.props.indexOf(phone), 1); f.objects = f.objects.filter(o => o.id !== 'escphone'); };
    }
  },
  {
    id: 'meeting', title: 'EMERGENCY MEETING', floor: 3, cast: ['ashish'], time: 55,
    start(e) {
      const g = e.game, A = g.npc('ashish');
      e.hint = 'Sit on a conference-room chair, Floor 3 (near the south-east).'; e.marker = { x: 10.5, z: 13.8 };
      A.say('CONFERENCE ROOM. NOW.', 6);
      e.tick = () => {
        const s = g.player.seat;
        if (s && g.floor === 3 && s.z > 8 && s.x > 6 && !g.talking) {
          g.ui.dialogue(null, 'ASHISH · on speaker', 'Meeting ka agenda: agli meeting kab rakhein.', [
            { label: 'Friday 6 PM, sir!', run: () => { g.change({ rep: 4, kalesh: 14, network: -1 }); e.finish(true, 'Everyone hates you now. Ashish loves you.'); } },
            { label: 'Ye email ho sakta tha.', run: () => { g.change({ rep: -6, kalesh: 10, network: 3 }); e.finish(true, 'The room silently applauds. Ashish does not.'); } },
            { label: '*nod seriously*', run: () => { g.change({ rep: 5, energy: 10 }); e.finish(true, 'Nodding: the highest form of leadership.'); } }]);
        }
      };
    }
  }
];

export class Events {
  constructor(game) { this.game = game; this.current = null; this.cool = 22; this.recent = []; this.count = 0; }
  trigger(id) {
    const g = this.game, def = id ? EVENTS.find(d => d.id === id) : this.pick();
    if (!def || this.current) return false;
    const e = { def, game: g, title: def.title, floor: def.floor, left: def.time, hint: '', marker: null };
    e.finish = (ok, message) => this.end(ok, message);
    this.current = e; def.start(e);
    this.recent.push(def.id); if (this.recent.length > 6) this.recent.shift();
    g.audio.sfx('alert');
    return true;
  }
  pick() {
    const g = this.game, busy = g.missionCast();
    const ok = EVENTS.filter(d => !this.recent.includes(d.id) && g.stats.kalesh >= (d.minKalesh || 0) && (!d.when || d.when(g))
      && d.cast.every(id => !busy.includes(id) && !g.npc(id).override)
      // never make someone vanish in front of the player
      && (d.floor === null || d.cast.every(id => g.npc(id).floor === d.floor || g.npc(id).floor !== g.floor)));
    return ok.length ? rnd(ok) : null;
  }
  end(ok, message) {
    const e = this.current; if (!e) return;
    this.current = null; e.cleanup && e.cleanup();
    for (const id of e.def.cast) { const n = this.game.npc(id); n.release(); n.bubble = ''; this.game.goHome(n); }
    if (ok) this.count++;
    this.game.ui.toast(message, 4.5); this.game.audio.sfx(ok ? 'good' : 'bad');
    this.cool = Math.max(18, 45 - this.game.stats.kalesh * .25) + Math.random() * 10;
    this.game.save();
  }
  update(dt) {
    const e = this.current, g = this.game;
    if (!e) {
      // leave the player alone during the first two mission steps
      if (g.missions.step >= 2 && !g.jobs.job) this.cool -= dt;
      if (this.cool <= 0 && !g.talking && !g.lift.moving && !this.trigger()) this.cool = 8;
      return;
    }
    if (!g.talking) e.left -= dt;
    e.tick && e.tick(dt);
    if (this.current === e && e.left <= 0 && !g.talking) {
      if (e.timeout) e.timeout(); else { g.change({ kalesh: 8, rep: -2 }); this.end(false, `You ignored it: ${e.title}. It got worse.`); }
    }
  }
}
