// Roster and everyday dialogue. spots: seat ids (sit) or [x,z] points on the home floor.
const P = (id, name, role, dept, floor, spots, look, temper, lines) => ({ id, name, role, dept, floor, spots, look, temper, lines });
// Each line: [what they say, [reply label, their comeback, effects], [reply label, comeback, effects]]
export const ROSTER = [
  P('rahul', 'Rahul', 'MarTech Consultant', 'MarTech', 1, ['martecha', [-9, -4], [0, 0]], { shirt: 0x2f8f6b, style: 'short', glasses: true }, 'chill', [
    ['Lead Marketo se Salesforce gaya hi nahi. Sync bol raha hai “success”. Jhootha.', ['Field mapping check kiya?', 'Kiya. Phir dobara kiya. Ab main field ke saath emotionally mapped hoon.', { network: 1, rel: 6 }], ['Lead ko bolo khud sync ho jaaye.', 'Tu manager material hai. Ye compliment nahi tha.', { kalesh: 4, rel: -3 }]],
    ['Smart campaign chal raha hai. Smart kaun hai, ye abhi confirm nahi.', ['Help chahiye?', 'Bas 2,000 duplicate leads delete karne hain. Haath se. Bhaag ja.', { rep: 2, rel: 5 }], ['All the best.', 'Best wishes se deduplication nahi hota.', {}]]]),
  P('priya', 'Priya', 'Marketing Manager', 'Marketing', 1, ['opsa', [9, 5], 'war1'], { shirt: 0xc0453f, style: 'bun', skirt: true, dupatta: 0xffd166 }, 'sharp', [
    ['Mujhe deck mein “synergy” chahiye. Kam se kam chaar baar.', ['Paanch daal dete hain.', 'Ambitious. I like it. Appraisal mein bhool jaaungi.', { rep: 3, rel: 7 }], ['Synergy ka matlab kya hai?', 'Ye sawaal company culture ke khilaaf hai.', { kalesh: 5, rel: -6 }]],
    ['Client ko “wow” chahiye. Budget “ow” wala hai.', ['Confetti GIF?', 'Finally, strategy.', { rel: 6 }], ['Client ko sach bata dein?', 'Get out. Lovingly.', { kalesh: 4, rel: -4 }]]]),
  P('ankit', 'Ankit', 'Team Lead', 'MarTech', 1, ['martechb', [-9, 1], [3, -5]], { shirt: 0x3f6fb5, style: 'spiky', beard: true }, 'chill', [
    ['Ek quick sync karte hain? 45 minute ka.', ['Invite bhej do, decline main karunga.', 'Honesty. Rare. Scary.', { kalesh: 3, rel: -2 }], ['Sure, agenda kya hai?', 'Agenda hi toh decide karna hai.', { rep: 2, rel: 5 }]]]),
  P('sneha', 'Sneha', 'Campaign Manager', 'Campaign', 1, ['campaigna', [8, -4], 'war2'], { shirt: 0xd9668b, style: 'long', skirt: true }, 'sharp', [
    ['Final_v7_FINAL_approved_new(2).html. Isme se kaunsa final hai?', ['Jo sabse naya hai.', 'Naya kab ka? Kal wala ya aaj subah wala?', { rel: 2 }], ['Rename it “pakka_wala”.', 'Genius. Version control ki maa ki jai.', { rep: 2, rel: 8 }]]]),
  P('karan', 'Karan', 'Marketing Operations', 'Mkt Ops', 1, ['opsb', [19, -3], [4, 3]], { shirt: 0x3c8f8a, style: 'curly', w: 1.18 }, 'chill', [
    ['Main kaam nahi, kaam ka dashboard banata hoon.', ['Dashboard ka dashboard?', 'Q3 roadmap mein hai. Seriously.', { network: 1, rel: 4 }], ['Kaam kab karoge?', 'Dashboard green hai. Sawaal closed.', { kalesh: 3, rel: -4 }]]]),
  P('riya', 'Riya', 'Email Marketing Specialist', 'Email', 1, ['emaila', 'emailc', [-9, 6]], { shirt: 0xe9a23b, style: 'pony', h: .93 }, 'jumpy', [
    ['Maine 40,000 logon ko “Hi {{FirstName}}” bhej diya.', ['Bol do A/B test tha.', 'B group bhi {{FirstName}} hi tha. Par theek hai!', { rep: 2, rel: 9 }], ['Legend. Screenshot bhejo.', 'Already LinkedIn pe viral hai. Main ro rahi hoon.', { kalesh: 6, rel: -5 }]]]),
  P('aman', 'Aman', 'QA Engineer', 'QA', 2, ['qaa', [8, -4], [3, -7]], { shirt: 0x7a9e3f, style: 'short', h: 1.06, w: .9 }, 'sharp', [
    ['Maine bug nahi banaya. Maine bas usse duniya se milwaya.', ['Respect. Bug ka naam?', 'Bunty. Teen sprint se saath hai.', { network: 1, rel: 6 }], ['Ignore kar do, release hai.', 'Likh ke do. Email pe. CC mein HR.', { kalesh: 7, rel: -7 }]]]),
  P('rohan', 'Rohan', 'Developer', 'Development', 2, ['deva', [-9, -3], 'bean1'], { shirt: 0x4a4f63, style: 'curly', glasses: true }, 'chill', [
    ['Mere machine pe chal raha hai.', ['Toh machine client ko bhej do.', 'Docker ne yahi socha tha. Ab do problems hain.', { rep: 2, rel: 6 }], ['Production pe nahi chal raha.', 'Production ka attitude problem hai.', { rel: -2 }]]]),
  P('raj', 'Raj', 'IT Support', 'IT', 2, ['supporta', 'supportb', [-7, 5]], { shirt: 0x2f7fb0, style: 'bald', beard: true, w: 1.12 }, 'chill', [
    ['Ticket raise kiya? Bina ticket ke main sirf ek aadmi hoon.', ['Restart kar loon?', 'Tu seekh gaya beta. Mujhe aankhon mein paani aa gaya.', { energy: 5, rel: 8 }], ['Bhai verbally dekh lo.', 'Verbally dekh liya. Verbally theek hai.', { rel: -4 }]]]),
  P('arjun', 'Arjun', 'Senior Developer', 'Development', 2, ['devb', [-10, 8], 'bean2'], { shirt: 0x6b4f8a, style: 'long', beard: true, h: 1.04 }, 'sharp', [
    ['Ye code kisne likha? ... Oh. Maine. 2023 mein.', ['Refactor karein?', 'Haath mat lagana. Poora billing usi pe tika hai.', { network: 1, rel: 5 }], ['Git blame zindabad.', 'Git blame band karo. Git sympathy chahiye.', { kalesh: 4 }]]]),
  P('neha', 'Neha', 'Product Manager', 'Product', 2, ['producta', [9, 7], [5, -1]], { shirt: 0x8a62b8, style: 'long', skirt: true, glasses: true }, 'chill', [
    ['Ye feature chhota hai. Sirf AI, blockchain aur login.', ['Timeline?', 'Kal. Par pressure mat lena. Lena thoda.', { rel: 3 }], ['Login se shuru karein?', 'MVP thinking! Tum mere favourite ho. Aaj ke liye.', { rep: 3, rel: 7 }]]]),
  P('mohit', 'Mohit', 'QA Lead', 'QA', 2, ['qac', [9, -12], [6, 2]], { shirt: 0x2f8f6b, style: 'turban', turban: 0x1f4f8f, beard: true }, 'sharp', [
    ['Sign-off chahiye? Pehle test cases. Phir meri chai.', ['Chai pehle le aata hoon.', 'Tum aage jaoge. Regression mein bhi.', { rep: 2, rel: 6 }], ['Sign-off pehle, test baad mein.', 'Haww. Ye shabd dobara mat bolna.', { kalesh: 8, rel: -8 }]]]),
  P('vikram', 'Vikram', 'Sales Manager', 'Sales', 3, ['salesa', [-8, -4], 'conf1'], { shirt: 0x222a3b, style: 'short', tie: 0xe0453f, w: 1.15, h: 1.05 }, 'sharp', [
    ['Maine client ko bol diya hai feature ready hai. Ab tum banao.', ['Kab bola?', 'Pichhle quarter mein. Surprise!', { kalesh: 4, rel: 2 }], ['Great selling, sir.', 'Finally koi talent pehchanta hai.', { rep: 2, rel: 9 }]]]),
  P('meera', 'Meera', 'Account Manager', 'Accounts', 3, ['accountsa', [-9, 6], 'conf2'], { shirt: 0x1f8a8a, style: 'bun', glasses: true, dupatta: 0xe85d75, skirt: true }, 'chill', [
    ['Client ka “gentle reminder” aaya hai. Red. Bold. CC mein unke CEO.', ['Gentle hi toh hai.', 'Haan, aur cyclone bhi hawa hi hai.', { rel: 4 }], ['Out of office laga do.', 'Lagaya tha. Unhone phone kar diya.', { network: 1, rel: 3 }]]]),
  P('nikhil', 'Nikhil', 'Business Development', 'BizDev', 3, ['salesb', [-3, -3], [3, -8]], { shirt: 0xc77d2e, style: 'spiky', tie: 0x222a3b }, 'chill', [
    ['Bro, LinkedIn pe mera post dekha? “Humbled to announce” wala.', ['Kya announce kiya?', 'Ki main humbled hoon.', { rel: 3 }], ['Like kar diya.', 'Comment bhi karo, “Inspiring!” Please.', { network: 1, rel: 8 }]]]),
  P('saurabh', 'Saurabh', 'Project Manager', 'Projects', 3, ['projectsa', 'projectsb', [-8, 10]], { shirt: 0x5873c9, style: 'bald', glasses: true }, 'jumpy', [
    ['Status kya hai? Nahi nahi, latest status. Ab wala.', ['Green.', 'Green? Kuch toh chhupa rahe ho.', { rel: -1 }], ['Amber with a plan.', 'Perfect. Tumhe meeting mein bulaunga. Ye saza hai.', { rep: 3, rel: 7 }]]]),
  P('ashish', 'Ashish', 'Director', 'Leadership', 3, ['director', [6, -9]], { shirt: 0x39435a, style: 'short', hair: 0x8d8d95, tie: 0xffd166, w: 1.08 }, 'sharp', [
    ['We are not a company, we are a family.', ['Family mein increment hota hai?', 'Security. Just kidding. Ya shayad nahi.', { rep: -5, kalesh: 10, rel: -10 }], ['So true, sir.', 'Good. Family Sunday ko bhi kaam karti hai.', { rep: 4, energy: -5, rel: 8 }]]]),
  P('kavita', 'Kavita', 'Operations Head', 'Operations', 3, ['opshead', [5, 0]], { shirt: 0x9c3f6e, style: 'long', hair: 0x4a3a38, skirt: true, glasses: true }, 'sharp', [
    ['New policy: washroom break ke liye Jira ticket.', ['Priority kya rakhein?', 'P1 ke liye doctor certificate.', { kalesh: 3, rel: 3 }], ['Ye illegal hai.', 'Policy hai. Dono alag departments hain.', { rep: -2, kalesh: 7, rel: -6 }]]]),
  P('nehahr', 'Neha HR', 'HR Executive', 'HR', 0, ['meet0a', [-6, 3], [-11, -8]], { shirt: 0xe85d75, style: 'bun', skirt: true }, 'chill', [
    ['Emergency leave policy ke hisaab se 14 working days pehle batana hota hai.', ['Toh emergency schedule kar loon?', 'Haan, calendar invite bhej dena. Optional attendee mein mujhe.', { rep: 2, rel: 6 }], ['Ma’am, ye kaise possible hai?', 'Impossible is also a policy.', { kalesh: 5, rel: -3 }]]]),
  P('pooja', 'Pooja', 'Recruiter', 'HR', 0, ['lounge1', [-13, 10], [-5, 13]], { shirt: 0x8a62b8, style: 'pony', dupatta: 0x5ce1d0 }, 'chill', [
    ['Hum rockstar ninja dhoond rahe hain. Budget: intern.', ['Ninja dikhta nahi, isliye mila nahi.', 'JD mein daal rahi hoon.', { network: 1, rel: 6 }], ['Referral bonus?', 'Milega. Teen saal baad. Pro-rata.', { network: 1, money: 10 }]]]),
  P('varun', 'Varun', 'Finance', 'Finance', 0, ['cafe2', [3, -2], [2, 6]], { shirt: 0x506070, style: 'short', glasses: true, w: .9 }, 'sharp', [
    ['₹18 ki chai ka bill? GST invoice kahan hai?', ['Chaiwala GST mein nahi hai.', 'Toh chai bhi nahi hui. Legally.', { kalesh: 3 }], ['Ye lijiye receipt.', 'Receipt! Tum pe main bharosa kar sakta hoon.', { rep: 3, money: 20, rel: 8 }]]]),
  P('simran', 'Simran', 'Employee Engagement', 'HR', 0, ['cafe7', [0, 4], [-3, -9]], { shirt: 0xf2b84b, style: 'curly', skirt: true, h: .95 }, 'jumpy', [
    ['Mandatory FUN Friday! Attendance nahi di toh half day!', ['Yayyy (dead inside).', 'That’s the spirit! Exactly that spirit.', { rep: 3, energy: -6, rel: 9 }], ['Fun mandatory kaise?', 'Sawaal poochne walon ko antakshari lead karni padti hai.', { kalesh: 5, rel: -5 }]]]),
  P('deepak', 'Deepak', 'Security', 'Security', 0, ['security', [4, 9], [-3, 18]], { shirt: 0x1f2f50, style: 'turban', turban: 0x1f2f50, beard: true, w: 1.15, h: 1.08 }, 'chill', [
    ['ID card?', ['Ye raha.', 'Photo mein khush lag rahe ho. Purani hogi.', { rep: 1, rel: 5 }], ['Face hi ID hai.', 'Face expire ho gaya hai. Register mein sign karo.', { kalesh: 3, rel: -2 }]]]),
  P('manish', 'Manish', 'Office Admin', 'Admin', 0, [[-4, -10], [-11, -12], [3, 3]], { shirt: 0x4c8d7a, style: 'short', beard: true, h: .96 }, 'chill', [
    ['Stapler chahiye toh form bharo. Stapler pin ke liye alag form.', ['Kuch kharidna hai.', '__shop__', {}], ['Form ka form kahan milega?', 'Uske liye approval lagta hai. Mera. Aaj nahi.', { kalesh: 3 }]]])
];
