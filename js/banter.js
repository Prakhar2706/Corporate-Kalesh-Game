// Per-character voice: extra conversations, unique goodbyes, hit reactions, and roast battles.
const C = (bye, ouch, ...lines) => ({ bye, ouch, lines });
const L = (text, a, ra, b, rb) => [text, [a, ra, { rep: 2, rel: 5 }], [b, rb, { kalesh: 5, rel: -2 }]];

export const BANTER = {
  rahul: C([['Ja, sync ho ja.', 'Main sync hua toh error 500 aayega.'], ['Marketo ko mera salaam.', 'Wo sirf API se salaam leta hai.']], 'Abe! Ye lead capture nahi, mera sar hai!',
    L('Maine ek automation banayi. Ab wo mujhe hi nurture email bhej rahi hai.', 'Unsubscribe kar.', 'Kiya. Usne “We will miss you” bheja. Ro diya main.', 'Open rate badhiya hai.', 'Sirf main hi khol raha hoon. 100 percent. Appraisal pakka.')),
  priya: C([['Ma’am, main ja raha hoon, synergy saath le ja raha hoon.', 'Wapas laana. Aur chaar guna.'], ['Bye ma’am. CC mat karna.', 'BCC toh ho chuke ho, beta.']], 'WHO THREW THAT?! Ye brand guideline ke khilaaf hai!',
    L('Logo bada karo. Nahi, aur bada. Ab thoda chhota. Haan... pehle wala.', 'Version one hi bhej dun?', 'Shhh! Client ko lagna chahiye humne mehnat ki.', 'Logo hi campaign bana dein.', 'Brave. Stupid. But brave. Deck mein daal do.')),
  ankit: C([['Sir, main hard stop pe hoon.', 'Hard stop? Humare yahan soft bhi nahi milta.'], ['Offline connect karte hain.', 'Matlab kabhi nahi. Smart ladka.']], 'Ye feedback tha? Next time calendar pe bhejo!',
    L('Team, koi pressure nahi hai. Bas kal subah tak ho jaana chahiye. Matlab aaj.', 'Aap bhi rukoge?', 'Main spiritually rukunga. Ghar se.', 'Overtime milega?', 'Milega. Experience. Wo bhi unpaid.')),
  sneha: C([['Final version bhej dena.', 'Kaunsa final? Mat chhedo mujhe.'], ['All the best for launch.', 'Launch nahi, rocket hai. Aur main neeche khadi hoon.']], 'Maine abhi mascara lagaya tha!',
    L('Client bola “make it pop”. Maine balloon attach kar diya. Approve ho gaya.', 'Genius ho tum.', 'Haan, ab har email mein balloon chahiye. Main barbaad ho gayi.', 'Sach mein?', 'Haan. Aur ab helium ka budget maang rahe hain.')),
  karan: C([['Dashboard dekhte rehna.', 'Dashboard mujhe dekhta hai, bro.'], ['Chal, KPI bana ke aata hoon.', 'KPI ka bhi KPI rakhna.']], 'Ye attack dashboard mein red dikhega!',
    L('Maine productivity tool liya. Ab tool chalane mein poora din nikal jata hai.', 'Ek aur tool lo.', 'Order kar diya. Tool manager. Uska training next week.', 'Kaam kab hota hai?', 'Kaam? Wo legacy feature tha. Deprecate kar diya.')),
  riya: C([['Send button se door rehna.', 'Haath kaanp rahe hain. Kal se mouse nahi chhuungi.'], ['Test mail pehle, yaad rakhna.', 'Test mail bhi CEO ko chala gaya tha.']], 'Aaah! Unsubscribe! Unsubscribe!',
    L('Subject line likhi “Last chance”. Ye chhatva last chance hai.', 'Saatvan “pakka last” rakhna.', 'Ooh! Aathva “kasam se last”. Tum toh copywriter ho!', 'Customers bewakoof nahi hain.', 'Open rate 40 percent hai. Thode toh hain.')),
  aman: C([['Bug-free din ho.', 'Gaali mat do yaar.'], ['Chalta hoon, kuch todna mat.', 'Todna meri job hai. Tum apna sambhalo.']], 'Severity one! Priority one! Kaun tha?!',
    L('Developer ne bola “edge case”. Maine poora case hi edge pe la diya.', 'Screen recording hai?', 'Teen angle se. Background music ke saath.', 'Thoda ignore bhi karo.', 'Ignore? Main apne ex ko ignore karta hoon. Bug ko nahi.')),
  rohan: C([['Commit karke jaana.', 'Commitment se hi toh darr lagta hai.'], ['Ctrl S maar lena.', 'Zindagi mein bhi hota toh main engineering nahi leta.']], 'Ouch! Ye null pointer mere sar pe laga!',
    L('Friday ko deploy kiya. Ab phone silent hai aur main pahadon mein shift ho raha hoon.', 'Rollback kar.', 'Rollback ka script bhi maine hi likha tha. Samjha? Pahad.', 'Legend!', 'Legend nahi, evidence. HR dhoondh rahi hai.')),
  raj: C([['Ticket close, bye.', 'Feedback five star dena, warna laptop slow.'], ['Restart karke aata hoon.', 'Aansu aa gaye. Mera beta bada ho gaya.']], 'Hardware damage! Form bharo!',
    L('Ek banda bola mouse kaam nahi kar raha. Wo stapler hila raha tha.', 'Aapne kya kiya?', 'Stapler restart kiya. Ticket resolved. Customer khush.', 'Wo main nahi tha.', 'Tu hi tha. CCTV hai mere paas. Aur backup bhi.')),
  arjun: C([['Code review pe milte hain.', 'Tissue saath laana.'], ['Legacy code sambhal ke.', 'Wo mujhe sambhalta hai.']], 'Arre! Maine production mein bhi itna dard nahi dekha.',
    L('Junior ne poocha documentation kahan hai. Main itna hansa ki chhutti leni padi.', 'Aap likh do na.', 'Likha tha. Ek line: “Good luck”.', 'Main likh dunga.', 'Tum? Aww. Do hafte mein tum bhi hasoge.')),
  neha: C([['Roadmap pe milenge.', 'Roadmap mein U-turn bahut hain, helmet pehenna.'], ['Scope mat badhana.', 'Bas ek chhoti si... theek hai, jao.']], 'Ye user feedback bahut aggressive hai!',
    L('User research hui. User ne bola app band karo. Hum notification bhej rahe hain.', 'Do notification bhejo.', 'Data driven! Teen bhejenge. Raat ko.', 'User ki suno.', 'Suni. Phir roadmap dekha. Phir bhool gayi.')),
  mohit: C([['Sign-off dena, sir.', 'Tumhare exit pe sign-off de sakta hoon.'], ['Test karte raho.', 'Tum mera patience test kar rahe ho. Fail.']], 'Oye! Ye test case mein nahi tha!',
    L('Maine apni shaadi ke card mein bhi do typo log kiye.', 'Fix hua?', 'Printer ne bola next release. Biwi ne bola koi release nahi.', 'Thoda chill karo.', 'Chill? Ye word mere acceptance criteria mein nahi hai.')),
  vikram: C([['Target pe nazar, sir.', 'Target ko mujhpe nazar hai, beta.'], ['Deal pakki karo.', 'Kar di. Product banana baaki hai. Detail hai.']], 'Tu jaanta hai main kaun hoon?! Quarterly topper!',
    L('Client ko bola AI hai. AI matlab Ankit aur intern.', 'Dono ko hike do.', 'Hike? Unko AI bola hai, AI ko salary nahi milti.', 'Ye fraud hai sir.', 'Fraud nahi, roadmap. Ek hi cheez hai.')),
  meera: C([['Client ko hello bolna.', 'Hello bola toh wo “one small change” bolega.'], ['Shanti banaye rakhna.', 'Shanti HR chhod ke chali gayi.']], 'Main abhi client call pe mute thi! Thi!',
    L('Client ne raat do baje likha “Are you there?” Main thi. Yahi dukh hai.', 'Notification band karo.', 'Kiya tha. Unhone courier bhej diya.', 'Aap best ho.', 'Haan, isliye chhutti cancel hai. Best log chhutti nahi lete.')),
  nikhil: C([['LinkedIn pe milte hain.', 'Endorse karna. Skill: napping.'], ['Networking karte raho.', 'Samose wale se ho gayi. Strategic partnership.']], 'Bro! Main isko “humbled to be hit” post karunga!',
    L('Maine aath lead banaye. Saat meri family hai.', 'Aathva kaun?', 'Main. Alag email se. Pipeline strong hai.', 'Impressive.', 'Na? Mummy ne deal close bhi kar di. Zero revenue.')),
  saurabh: C([['Status: ja raha hoon.', 'ETA? Blocker? Ruko! ... chale gaye.'], ['Gantt chart ko pyaar dena.', 'Wahi toh meri family hai.']], 'Ye risk register mein nahi tha!',
    L('Maine sapne mein bhi standup liya. Sab absent the.', 'Follow-up bhejo.', 'Bheja. Subah teen baje. Neend mein. Sab ne seen kiya.', 'Doctor ko dikhao.', 'Appointment li thi. Usko bhi status poochh liya. Bhaag gaya.')),
  ashish: C([['Sir, family ko regards.', 'Tum hi family ho. Sunday aana.'], ['Great vision, sir.', 'Vision nahi hai, chashma ghar pe hai.']], 'Security! Meri hike... matlab meri naak!',
    L('Is saal no increment. Par sabko ek motivational poster milega.', 'Poster framed hoga?', 'Frame ka paisa salary se katega. Teamwork.', 'Sir, aapka bonus?', 'Wo confidential hai. Aur bada hai. Aur confidential hai.')),
  kavita: C([['Policy follow karta hoon.', 'Jhooth bolna bhi policy violation hai.'], ['Main jaaun, ya form bharun?', 'Jaane ka form teen number counter pe.']], 'Ye workplace violence hai. Form 27B!',
    L('Ab chhinkne se pehle manager approval lena hai.', 'Emergency chheenk?', 'Post-facto approval. Do din ke andar. Tissue ki receipt ke saath.', 'Main resign karta hoon.', 'Resignation ka bhi approval chahiye. Reject.')),
  nehahr: C([['Ma’am, mental health break pe ja raha hoon.', 'Unpaid hai. Enjoy your health.'], ['Policy padh lunga.', 'Koi nahi padhta. Maine bhi nahi.']], 'Ye incident PIP mein jayega!',
    L('Exit interview mein sab sach bolte hain. Isliye hum sunte nahi.', 'Record karte ho?', 'Haan. Dustbin mein. Very secure.', 'Mera kab hai?', 'Jaldi karni hai? Note kar liya. Laal pen se.')),
  pooja: C([['Koi achha ninja mile toh batana.', 'Mila tha. Offer letter dekh ke gayab. Real ninja.'], ['Hiring happy ho.', 'Happy aur hiring ek saath? Funny.']], 'Culture fit nahi ho tum!',
    L('Candidate ne salary poochhi. Humne usko “passion” offer kiya.', 'Passion se rent?', 'Landlord ne bhi yahi poochha. Candidate ne humein block kiya.', 'Achha package hai.', 'Haan. Package courier se aata hai. Khali.')),
  varun: C([['Bill sambhal ke rakhna.', 'Tumhari is baat ka bhi invoice banega.'], ['Audit mein milte hain.', 'Awaaz neeche. Wo sun lega.']], 'Depreciation! Meri aankh depreciate ho gayi!',
    L('Tumne pantry se teen biscuit liye. Policy do ki hai.', 'Wapas kar dun?', 'Chaba hua wapas nahi hota. Sixteen paise salary se.', 'CCTV dekhte ho?', 'CCTV nahi. Biscuit pe serial number hai.')),
  simran: C([['Fun karte raho!', 'Mandatory hai, rukne ka option nahi!'], ['Main bhaag raha hoon.', 'Bhaago! Ye bhi team activity hai!']], 'Ooh dodgeball! Sab register karo!',
    L('Aaj ka fun: ek dusre ko compliment do. Deadline paanch minute.', 'Aap great ho.', 'Reject. Generic. Feeling ke saath, warna half day.', 'Kaam bahut hai.', 'Kaam ke beech mein taali bajao. Ab. Main dekh rahi hoon.')),
  deepak: C([['Duty achhe se karna.', 'Tum pe nazar rakhna hi duty hai.'], ['Raam raam, Deepak ji.', 'Raam raam. ID phir bhi dikhana padega.']], 'Oye! Security pe haath? Ruk tu!',
    L('Raat ko printer apne aap chala. Maine usko bhi register mein entry karwayi.', 'Bhoot hai?', 'Bhoot nahi, Sneha thi. Zyada darawni.', 'Aap so rahe the.', 'Main aankh band karke nigrani karta hoon. Advanced hai.')),
  manish: C([['Stapler mubarak.', 'Wapas karna. Serial number yaad hai mujhe.'], ['Chalta hoon, boss.', 'Jaane ka bhi gate pass lagta hai.']], 'Office property se office property ko maara! Do fine!',
    L('AC 16 pe karo toh Sales khush, 26 pe HR. Main remote leke bhaagta hoon.', '21 rakho.', '21 pe dono naraaz. Perfect. Barabari.', 'Remote mujhe do.', 'Haath mat lagana. Iske liye do log shaheed hue hain.'))
};

export const BUMPS = ['Arre! Andha hai kya?', 'Meri chai! Meri emotional support chai!', 'HR ko bolun?', 'Itni jaldi? Salary aa gayi kya?', 'Sprint planning idhar nahi!', 'Bhai, indicator toh de!', 'Ye office hai, Formula One nahi!', 'Mera laptop EMI pe hai!'];
export const PLAYER_HITS = ['Oops. Haath phisal gaya.', 'Feedback deliver ho gaya!', 'Reply all!', 'Ye lo, hard copy.'];

// Each round: attack, then [savage, decent, weak] comebacks.
export const ROASTS = [
  ['Tumhara code dekh ke compiler bhi resign kar de.', 'Aapka dekh ke toh client kar chuka hai.', 'Compiler ko pehle notice period dena padega.', 'Sorry, main try kar raha hoon.'],
  ['Itna late aate ho, attendance system tumhe bhool gaya.', 'Aap itna jaldi aate ho, ghar wale bhool gaye.', 'Traffic ko CC kiya tha.', 'Kal se time pe aaunga.'],
  ['Tumhari presentation mein neend ki goli se zyada power hai.', 'Phir bhi aap jaage? Matlab slide samajh nahi aayi.', 'Animation daal dunga.', 'Haan thodi lambi thi.'],
  ['Tum meeting mein sirf “agreed” bolne aate ho.', 'Agreed. Aur uski bhi salary aapse zyada hai.', 'Kisi ko toh sunna padta hai.', 'Agreed.'],
  ['Tumhari salary dekh ke ATM ko bhi taras aata hai.', 'Aapki dekh ke company ko aata hai, itna kis baat ka?', 'ATM mera dost hai.', 'Haan yaar, sach mein.'],
  ['LinkedIn pe “Thought Leader”, office mein thought hi nahi.', 'Aap toh leader bhi nahi, thought bhi nahi. Clean slate.', 'Thought loading hai.', 'Profile edit kar deta hoon.'],
  ['Tumse toh intern zyada kaam karta hai.', 'Haan, usne aapka bhi kaam kar diya kal.', 'Intern mera trained hai.', 'Wo achha ladka hai.'],
  ['Tumhara desk dekh ke housekeeping ne chhutti le li.', 'Aapka idea dekh ke dustbin ne le li.', 'Organised chaos hai.', 'Saaf kar dunga.'],
  ['Tumko promotion 2040 mein milega.', 'Theek hai, tab tak aap retire. Seat meri.', 'Early bird offer hai?', 'Itna late?'],
  ['Tumhara WFH matlab Wake From Hibernation.', 'Aapka WFO matlab Watching Films Openly.', 'Neend bhi ek process hai.', 'Kabhi kabhi.']
];
