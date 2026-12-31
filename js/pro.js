let progressKey = '';
function loadProgress(name) {
    progressKey = 'ee-progress-' + name.toLowerCase();
    try {
        const raw = localStorage.getItem(progressKey);
        if (raw)
            return JSON.parse(raw);
    }
    catch { /* storage unavailable */ }
    return { xp: 0, streak: 1 };
}
function saveProgress() {
    if (!progressKey || !window.eval('currentUser'))
        return;
    const p = { xp: window.eval('userXP'), streak: window.eval('userStreak') };
    try {
        localStorage.setItem(progressKey, JSON.stringify(p));
    }
    catch { /* ignore */ }
}
setInterval(saveProgress, 3000);
addEventListener('pagehide', saveProgress);
function speak(text) {
    if (!('speechSynthesis' in window))
        return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.9;
    speechSynthesis.speak(u);
}
// Double-click any English word to hear it
document.addEventListener('dblclick', () => {
    const s = String(getSelection()).trim();
    if (/^[A-Za-z' -]{1,40}$/.test(s))
        speak(s);
});
addEventListener('DOMContentLoaded', () => {
    const words = window.eval('vocabData');
    const fab = document.createElement('button');
    fab.className = 'px-fab';
    fab.textContent = '🔍';
    fab.setAttribute('aria-label', 'Search words');
    const box = document.createElement('div');
    box.className = 'px-overlay';
    box.innerHTML = '<div class="px-panel"><input class="px-input" placeholder="Search any word… (Esc to close)"><div class="px-list"></div></div>';
    document.body.append(fab, box);
    const input = box.querySelector('input');
    const list = box.querySelector('.px-list');
    const render = () => {
        const q = input.value.trim().toLowerCase();
        list.replaceChildren(...words.filter(v => v.w.toLowerCase().includes(q)).slice(0, 20).map(v => {
            const b = document.createElement('button');
            const t = document.createElement('strong');
            const d = document.createElement('span');
            t.textContent = `🔊 ${v.w}  ${v.ipa}`;
            d.textContent = v.def;
            b.append(t, d);
            b.onclick = () => speak(v.w);
            return b;
        }));
    };
    const open = () => { box.classList.add('show'); input.value = ''; render(); input.focus(); };
    const close = () => { box.classList.remove('show'); };
    fab.onclick = open;
    input.oninput = render;
    box.onclick = e => { if (e.target === box)
        close(); };
    addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            open();
        }
        if (e.key === 'Escape')
            close();
    });
});

function syncLibraryTheme(){
  const d=document.getElementById('lib-frame').contentDocument;
  if(d&&d.documentElement) d.documentElement.dataset.theme=document.documentElement.getAttribute('data-theme')||'dark';
}
function openLibrary(){
  const f=document.getElementById('lib-frame');
  if(f.srcdoc) return;
  f.onload=syncLibraryTheme;
  f.srcdoc=window.LIBRARY_PAGE;
}
new MutationObserver(syncLibraryTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

(()=>{
const KEY='ee-pro',DAY=864e5,GAP=[1,3,7,21];
let S={cards:{},days:{}};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const date=(t=Date.now())=>new Date(t).toLocaleDateString('en-CA');
const today=()=>S.days[date()]||(S.days[date()]={new:0,rev:0,say:0});
const active=t=>{const d=S.days[date(t)];return !!d&&d.new+d.rev+d.say>0};
const streak=()=>{let n=0,t=Date.now();if(!active(t))t-=DAY;while(active(t)){n++;t-=DAY}return n};
const words=()=>vocabData.filter((v,i,a)=>a.findIndex(x=>x.w===v.w)===i);
const due=()=>words().filter(v=>S.cards[v.w]&&S.cards[v.w].due<=date());
const fresh=()=>words().filter(v=>!S.cards[v.w]);
const el=(t,text,cls)=>{const e=document.createElement(t);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls)=>{const b=el('button',text,cls);b.onclick=fn;return b};
const say=t=>{if(window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)}};
const box=el('div',null,'pro'),body=el('div',null,'pro-body'),bar=el('nav',null,'pro-nav');
box.append(body,bar);
const show=(...n)=>body.replaceChildren(...n);
function meter(label,n,max){const p=el('progress');p.max=max;p.value=Math.min(n,max);const d=el('div',null,'pro-card');d.append(el('b',`${label}: ${n}/${max}`),p);return d}
function home(){
  const t=today(),d=due().length;
  show(el('h2','Aaj ka goal · आज का लक्ष्य'),el('p',`🔥 Streak: ${streak()} din · दिन`),meter('Naye words · नए शब्द',t.new,10),meter('Bolna · बोलना',t.say,5),meter('Review · दोहराना',t.rev,t.rev+d||1),
    btn(d?`${d} words review karein`:'Naye words seekhein',()=>study(d>0),'main'));
}
function study(review){
  const v=(review?due():fresh())[0];
  if(!v)return show(el('h2',review?'Aaj ka review poora!':'Saare words seekh liye!'),btn('Home',home,'main'));
  const card=el('div',null,'pro-card big');card.append(el('h1',v.w),el('p',v.ipa),btn('Suniye',()=>say(v.w)));
  const answer=()=>{
    card.append(el('p',v.def),el('p',v.ex));reveal.remove();
    const mark=ok=>{const old=S.cards[v.w];const lv=ok&&old?Math.min(old.box+1,3):0;
      S.cards[v.w]={box:lv,due:date(Date.now()+GAP[lv]*DAY),miss:(old?old.miss:0)+(ok?0:1)};
      today()[review?'rev':'new']++;save();study(review)};
    body.append(btn('Yaad tha',()=>mark(true),'main'),btn('Bhool gaya',()=>mark(false)));
  };
  const reveal=btn('Meaning dekhein',answer,'main');
  show(el('h2',review?'Review':'Naya word'),card,reveal);
}
function speak(){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  const list=words(),v=list[Math.random()*list.length|0];
  const out=el('div',null,'pro-card'),clean=s=>s.toLowerCase().replace(/[^a-z' ]/g,'').split(/\s+/).filter(Boolean);
  const mic=btn('Mic dabaiye aur boliye',()=>{
    const r=new R();r.lang='en-US';mic.textContent='Sun raha hoon…';
    r.onresult=e=>{const heard=clean(e.results[0][0].transcript),want=clean(v.ex);
      const miss=want.filter(w=>!heard.includes(w)),score=Math.round(100*(want.length-miss.length)/want.length);
      out.replaceChildren(el('b',`Score: ${score}%`),el('p','Suna gaya: '+heard.join(' ')),el('p',miss.length?'Dobara practice: '+miss.join(', '):'Bahut badhiya!'));
      if(score>=60){today().say++;save()}};
    r.onerror=e=>out.replaceChildren(el('p','Mic error: '+e.error));
    r.onend=()=>mic.textContent='Phir se boliye';
    r.start();
  },'main');
  show(el('h2','Speaking practice · बोलने का अभ्यास'),el('h3',v.ex),btn('Pehle suniye',()=>say(v.ex)),R?mic:el('p','Is browser mein mic feature nahi hai. Chrome use kijiye.'),out,btn('Agla sentence',speak));
}
function stats(){
  const c=Object.entries(S.cards),weak=c.filter(x=>x[1].miss).sort((a,b)=>b[1].miss-a[1].miss).slice(0,8);
  const week=[6,5,4,3,2,1,0].map(i=>{const d=S.days[date(Date.now()-i*DAY)];return d?d.new+d.rev+d.say:0});
  const chart=el('div',null,'pro-chart'),max=Math.max(...week,1);
  week.forEach(n=>{const b=el('i',n);b.style.height=20+n/max*80+'px';chart.append(b)});
  show(el('h2','Progress · प्रगति'),meter('Words seekhe',c.length,words().length),el('p',`Pakke ho gaye: ${c.filter(x=>x[1].box===3).length}`),el('h3','Pichhle 7 din'),chart,
    el('h3','Kamzor words'),el('p',weak.length?weak.map(x=>x[0]).join(', '):'Abhi koi nahi'),
    el('p','Agla kadam: '+(due().length?'review poora kijiye':today().new<10?'naye words seekhiye':'speaking practice kijiye')));
}
[['Home',home],['Seekhein',()=>study(false)],['Bolein',speak],['Progress',stats],['Phrases',()=>goPage('phrases')]].forEach(x=>bar.append(btn(x[0],x[1])));
addEventListener('DOMContentLoaded',()=>{
  const pg=el('div',null,'page');pg.id='page-pro';pg.append(box);document.getElementById('pages-wrap').append(pg);
  window.openPro=home;
  document.body.append(btn('🚀 Pro',()=>{goPage('pro');home()},'pro-fab'));
});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
})();

addEventListener('DOMContentLoaded',()=>{
  const wrap=document.getElementById('pages-wrap');
  const page=id=>{const d=document.createElement('div');d.className='page';d.id='page-'+id;wrap.append(d);return d};
  // Focus Timer had a menu item but no page of its own
  const timer=document.querySelector('.timer-section');
  if(timer)page('timer').append(timer);
  // Count by clock time, so the timer stays right in a background tab
  let end=0;const oldToggle=toggleTimer,oldTick=tickTimer;
  toggleTimer=()=>{if(!timerRunning)end=Date.now()+timerSeconds*1000;oldToggle()};
  tickTimer=()=>{const left=Math.ceil((end-Date.now())/1000);if(left>0){timerSeconds=left;updateTimerDisplay()}else{timerSeconds=0;oldTick()}};

  const phrases={'Ghar / घर':[['I am getting ready.','मैं तैयार हो रहा हूँ।'],['What is for dinner?','रात के खाने में क्या है?'],['Please switch off the light.','लाइट बंद कर दीजिए।'],['I will be back soon.','मैं जल्दी वापस आऊँगा।']],
    'Bazaar / बाज़ार':[['How much is this?','यह कितने का है?'],['Can you lower the price?','क्या दाम कम कर सकते हैं?'],['I will take this one.','मैं यह वाला लूँगा।'],['Do you take cards?','क्या आप कार्ड लेते हैं?']],
    'Office / ऑफ़िस':[['May I come in?','क्या मैं अंदर आ सकता हूँ?'],['I need some help.','मुझे थोड़ी मदद चाहिए।'],['I will finish it today.','मैं इसे आज पूरा कर दूँगा।'],['Could you say that again?','क्या आप दोबारा बोलेंगे?']]};
  const ph=page('phrases');
  ph.innerHTML='<p class="section-title">Daily Phrases · रोज़ के वाक्य</p><p class="up-note">Sunne ke liye dabaiye · सुनने के लिए दबाइए</p>';
  for(const [name,list] of Object.entries(phrases)){
    const h=document.createElement('h3');h.textContent=name;ph.append(h);
    list.forEach(([en,hi])=>{const b=document.createElement('button');b.className='up-phrase';
      const a=document.createElement('b'),c=document.createElement('span');a.textContent='🔊 '+en;c.textContent=hi;b.append(a,c);b.onclick=()=>speak(en);ph.append(b)});
  }
  const lib=document.querySelector('.sb-item[data-page="library"]');
  [['pro','🚀','Pro Practice'],['phrases','💬','Daily Phrases']].forEach(([id,icon,label])=>{
    const b=lib.cloneNode(true);b.dataset.page=id;b.classList.remove('active');b.setAttribute('onclick',`goPage('${id}');${id==='pro'?'openPro();':''}closeSidebar()`);
    b.querySelector('.sb-item-icon').textContent=icon;b.querySelector('.sb-item-label').textContent=label;lib.after(b)});

  const HI={'Home':'होम','Edge Library':'लाइब्रेरी','Vocabulary':'शब्द','Grammar':'व्याकरण','Listening':'सुनना','Reading':'पढ़ना','Conversation':'बातचीत','Pronunciation':'उच्चारण','Alphabet Chart':'वर्णमाला','Level Practice':'अभ्यास','Dashboard':'मेरी प्रगति','Smart Notes':'नोट्स','SRS Review':'दोहराना','My Goals':'मेरे लक्ष्य','Community Chat':'ग्रुप चैट','Focus Timer':'पढ़ाई का टाइमर','Syllabus':'पाठ्यक्रम','Profile':'प्रोफ़ाइल','Pro Practice':'प्रो अभ्यास','Daily Phrases':'रोज़ के वाक्य',
    'Welcome to English Edge ✨':'आपका स्वागत है','Your Current Level':'आपका लेवल','The Alphabet':'अक्षर','Structured Lessons':'पाठ','Grammar Guide':'व्याकरण','Word Database':'शब्द भंडार','Practice Quizzes':'क्विज़','Reading Comprehension':'पढ़कर समझिए','Study Dashboard':'मेरी पढ़ाई','Study Timer':'टाइमर','Beginner':'शुरुआत','Intermediate':'मध्यम','Advanced':'ऊँचा स्तर'};
  document.querySelectorAll('.sb-item-label,h2,h3,.section-title').forEach(n=>{const hi=HI[n.textContent.trim()];if(hi){const s=document.createElement('small');s.className='up-hi';s.textContent=hi;n.append(s)}});
});
