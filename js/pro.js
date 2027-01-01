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
  f.onload=()=>{syncLibraryTheme();const d=f.contentDocument,st=d.createElement('style');
    st.textContent=':root[data-theme=dark]{--bg:#12151F!important;--bg2:#1B2030!important;--bg3:#252B3D!important;--card:#1B2030!important;--border:#2C3247!important;--line:#2C3247!important;--text:#EDEBE4!important;color-scheme:dark}:root[data-theme=dark] body{background:#12151F!important;color:#EDEBE4}:root,:root[data-theme=light]{--bg:#F6F1E7;--bg2:#FFFDF8;--bg3:#EFE8D8;--card:#FFFDF8;--border:#E4DCCB;--line:#E4DCCB;--text:#1B2238;color-scheme:light}body{background:#F6F1E7!important;color:#1B2238}header,.hero{background:#1B2238!important}';
    d.head.append(st);window.applyTheme()};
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
const due=()=>{const by=new Map(words().map(v=>[v.w,v]));return Object.keys(S.cards).filter(w=>by.has(w)&&S.cards[w].due<=date()).map(w=>by.get(w))};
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
  show(el('h2',"Today's goal"),el('p',`Day streak: ${streak()}`),meter('New words',t.new,10),meter('Speaking',t.say,5),meter('Review',t.rev,t.rev+d||1),
    btn(d?`Review ${d} words`:'Learn new words',()=>study(d>0),'main'));
}
function study(review){
  const v=(review?due():fresh())[0];
  if(!v)return show(el('h2',review?"Today's review is done!":'You have learned all the words!'),btn('Home',home,'main'));
  const card=el('div',null,'pro-card big');card.append(el('h1',v.w),el('p',v.ipa),btn('Listen',()=>say(v.w)),el('p',v.ex));
  const mark=ok=>{const old=S.cards[v.w];const lv=ok&&old?Math.min(old.box+1,3):0;
    S.cards[v.w]={box:lv,due:date(Date.now()+GAP[lv]*DAY),miss:(old?old.miss:0)+(ok?0:1)};
    today()[review?'rev':'new']++;save();study(review)};
  if(!review){card.append(el('p','Meaning: '+v.def));return show(el('h2','New word'),card,btn('I understand',()=>mark(true),'main'))}
  const opts=[v.def,...words().filter(x=>x.def!==v.def).sort(()=>Math.random()-.5).slice(0,2).map(x=>x.def)].sort(()=>Math.random()-.5);
  let picked=false;
  show(el('h2','Choose the meaning'),card,...opts.map(o=>{const b=btn(o,()=>{if(picked)return;picked=true;const ok=o===v.def;
    b.textContent=(ok?'✓ ':'✕ ')+o;if(!ok)body.append(el('p','Correct meaning: '+v.def));body.append(btn('Next',()=>mark(ok),'main'))});return b}));
}
function speak(){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  const list=words(),v=list[Math.random()*list.length|0];
  const out=el('div',null,'pro-card'),clean=s=>s.toLowerCase().replace(/[^a-z' ]/g,'').split(/\s+/).filter(Boolean);
  const mic=btn('Press the mic and speak',()=>{
    const r=new R();r.lang='en-US';mic.textContent='Listening…';
    r.onresult=e=>{const heard=clean(e.results[0][0].transcript),want=clean(v.ex);
      const miss=want.filter(w=>!heard.includes(w)),score=Math.round(100*(want.length-miss.length)/want.length);
      out.replaceChildren(el('b',`Score: ${score}%`),el('p','We heard: '+heard.join(' ')),el('p',miss.length?'Practise again: '+miss.join(', '):'Excellent!'));
      if(score>=60){today().say++;save()}};
    r.onerror=e=>out.replaceChildren(el('p','Mic error: '+e.error));
    r.onend=()=>mic.textContent='Speak again';
    r.start();
  },'main');
  show(el('h2','Speaking practice'),el('h3',v.ex),btn('Listen first',()=>say(v.ex)),R?mic:el('p','The microphone does not work in this browser. Please use Chrome.'),out,btn('Next sentence',speak));
}
function stats(){
  const c=Object.entries(S.cards),weak=c.filter(x=>x[1].miss).sort((a,b)=>b[1].miss-a[1].miss).slice(0,8);
  const week=[6,5,4,3,2,1,0].map(i=>{const d=S.days[date(Date.now()-i*DAY)];return d?d.new+d.rev+d.say:0});
  const chart=el('div',null,'pro-chart'),max=Math.max(...week,1);
  week.forEach(n=>{const b=el('i',n);b.style.height=20+n/max*80+'px';chart.append(b)});
  show(el('h2','Progress'),meter('Words learned',c.length,words().length),el('p',`Strong words: ${c.filter(x=>x[1].box===3).length}`),el('h3','Last 7 days'),chart,
    el('h3','Weak words'),el('p',weak.length?weak.map(x=>x[0]).join(', '):'None yet'),
    el('p','Next step: '+(due().length?'finish your review':today().new<10?'learn new words':'practise speaking')));
}
window.EE={S,save,today,date,due,words,streak,active,GAP,DAY};
[['Home',home],['Learn',()=>study(false)],['Speak',speak],['Progress',stats],['Phrases',()=>goPage('phrases')]].forEach(x=>bar.append(btn(x[0],x[1])));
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

  const phrases={'At home':[['I am getting ready.','मैं तैयार हो रहा हूँ।'],['What is for dinner?','रात के खाने में क्या है?'],['Please switch off the light.','लाइट बंद कर दीजिए।'],['I will be back soon.','मैं जल्दी वापस आऊँगा।']],
    'At the market':[['How much is this?','यह कितने का है?'],['Can you lower the price?','क्या दाम कम कर सकते हैं?'],['I will take this one.','मैं यह वाला लूँगा।'],['Do you take cards?','क्या आप कार्ड लेते हैं?']],
    'At the office':[['May I come in?','क्या मैं अंदर आ सकता हूँ?'],['I need some help.','मुझे थोड़ी मदद चाहिए।'],['I will finish it today.','मैं इसे आज पूरा कर दूँगा।'],['Could you say that again?','क्या आप दोबारा बोलेंगे?']]};
  const ph=page('phrases');
  ph.innerHTML='<p class="section-title">Daily Phrases</p><p class="up-note">Tap a sentence to hear it.</p>';
  for(const [name,list] of Object.entries(phrases)){
    const h=document.createElement('h3');h.textContent=name;ph.append(h);
    list.forEach(([en,hi])=>{const b=document.createElement('button');b.className='up-phrase';
      const a=document.createElement('b'),c=document.createElement('span');a.textContent='🔊 '+en;c.textContent=hi;c.className='ph-hi';b.append(a,c);b.onclick=()=>speak(en);ph.append(b)});
  }
  const lib=document.querySelector('.sb-item[data-page="library"]');
  [['pro','🚀','Pro Practice'],['phrases','💬','Daily Phrases']].forEach(([id,icon,label])=>{
    const b=lib.cloneNode(true);b.dataset.page=id;b.classList.remove('active');b.setAttribute('onclick',`goPage('${id}');${id==='pro'?'openPro();':''}closeSidebar()`);
    b.querySelector('.sb-item-icon').textContent=icon;b.querySelector('.sb-item-label').textContent=label;lib.after(b)});

});
;
filterVocab=function(){
 const list=getFilteredVocab();
 document.getElementById('vocab-count').textContent=list.length+' word'+(list.length!==1?'s':'')+' · tap a card to see the meaning';
 document.getElementById('vocab-list').innerHTML=list.map(v=>`<div class="vocab-entry" data-l="${v.lvl}" tabindex="0" aria-expanded="false">
 <div class="vocab-word">${v.w}</div><div class="vocab-ipa">${v.ipa}</div><small>${v.lvl.toUpperCase()}, ${v.cat}</small>
 <div class="more"><div class="vocab-def">${v.def}</div><div class="vocab-example">“${v.ex}”</div><button type="button">🔊 Listen</button></div></div>`).join('');
};
document.getElementById('vocab-list').addEventListener('click',e=>{
 const c=e.target.closest('.vocab-entry');if(!c)return;
 if(e.target.closest('button')){if(window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(c.querySelector('.vocab-word').textContent);u.lang='en-US';speechSynthesis.speak(u)}return}
 c.setAttribute('aria-expanded',c.classList.toggle('open'));
});
document.getElementById('vocab-list').addEventListener('keydown',e=>{if(e.target.matches('.vocab-entry')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.click()}});
filterVocab();
;
(()=>{
const words=COURSE.v.flatMap((l,i)=>l.map(w=>({w:w[0],ipa:[w[3],w[4]].filter(Boolean).join(' · '),def:w[1],ex:w[2],exHi:w[5]||'',cat:w[6],lvl:'a1',part:i})));
for(let i=vocabData.length;i--;)if(vocabData[i].lvl==='a1')vocabData.splice(i,1);
vocabData.push(...words);
grammarData.a1=COURSE.g.flatMap((l,i)=>l.i.map(t=>({t:t.r,badge:'a1',rule:t.h,ex:t.e,x:t.x,part:i,mine:true})));
})();
;
addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id);
const make=(tag,id,html,parent)=>{const e=document.createElement(tag);if(id)e.id=id;e.innerHTML=html||'';(parent||document.body).append(e);return e};
const ICONS={"home":["M5 10l7-6 7 6v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z","M3 11.5L12 4l9 7.5M5 10v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9M10 21v-5a2 2 0 0 1 4 0v5","#FF6B8B","#D6336C"],"library":["M5.5 4h1.5a1.5 1.5 0 0 1 1.5 1.5v13.0a1.5 1.5 0 0 1 -1.5 1.5h-1.5a1.5 1.5 0 0 1 -1.5 -1.5v-13.0a1.5 1.5 0 0 1 1.5 -1.5zM11.5 4h1.5a1.5 1.5 0 0 1 1.5 1.5v13.0a1.5 1.5 0 0 1 -1.5 1.5h-1.5a1.5 1.5 0 0 1 -1.5 -1.5v-13.0a1.5 1.5 0 0 1 1.5 -1.5z","M5.5 4h1.5a1.5 1.5 0 0 1 1.5 1.5v13.0a1.5 1.5 0 0 1 -1.5 1.5h-1.5a1.5 1.5 0 0 1 -1.5 -1.5v-13.0a1.5 1.5 0 0 1 1.5 -1.5zM11.5 4h1.5a1.5 1.5 0 0 1 1.5 1.5v13.0a1.5 1.5 0 0 1 -1.5 1.5h-1.5a1.5 1.5 0 0 1 -1.5 -1.5v-13.0a1.5 1.5 0 0 1 1.5 -1.5zM16 6l3-.8 3 13.8-3 .8zM4 8h4.5M10 16h4.5","#9775FA","#6741D9"],"vocab":["M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3z","M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3zM8.5 15l3.5-8 3.5 8M9.8 12.2h4.4","#FF8787","#E03131"],"grammar":["M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4v-8a4 4 0 0 1 4 -4z","M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4v-8a4 4 0 0 1 4 -4zM8 9h8M8 13h5M14 16.5l1.5 1.5 3-3.5","#38D9A9","#099268"],"listening":["M5.5 13h0.0a2.5 2.5 0 0 1 2.5 2.5v3.0a2.5 2.5 0 0 1 -2.5 2.5h0.0a2.5 2.5 0 0 1 -2.5 -2.5v-3.0a2.5 2.5 0 0 1 2.5 -2.5zM18.5 13h0.0a2.5 2.5 0 0 1 2.5 2.5v3.0a2.5 2.5 0 0 1 -2.5 2.5h0.0a2.5 2.5 0 0 1 -2.5 -2.5v-3.0a2.5 2.5 0 0 1 2.5 -2.5z","M4 15v-3a8 8 0 0 1 16 0v3M5.5 13h0.0a2.5 2.5 0 0 1 2.5 2.5v3.0a2.5 2.5 0 0 1 -2.5 2.5h0.0a2.5 2.5 0 0 1 -2.5 -2.5v-3.0a2.5 2.5 0 0 1 2.5 -2.5zM18.5 13h0.0a2.5 2.5 0 0 1 2.5 2.5v3.0a2.5 2.5 0 0 1 -2.5 2.5h0.0a2.5 2.5 0 0 1 -2.5 -2.5v-3.0a2.5 2.5 0 0 1 2.5 -2.5z","#B197FC","#7048E8"],"reading":["M12 6.5C9.5 4.5 6 4 3 5v13.5c3-1 6.5-.5 9 1.500c2.500-2 6-2.500 9-1.500V5c-3-1-6.500-.5-9 1.500z","M12 6.500C9.500 4.500 6 4 3 5v13.500c3-1 6.500-.5 9 1.500c2.500-2 6-2.500 9-1.500V5c-3-1-6.500-.5-9 1.500zM12 6.500V20M6 9h3M15 9h3","#74C0FC","#1C7ED6"],"lessons":["M4 5h16v11H11l-5 4v-4H4z","M6 5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-5 4v-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01","#66D9E8","#0C8599"],"pronunciation":["M4 9h4l5-4v14l-5-4H4z","M4 9h4l5-4v14l-5-4H4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11","#FFA94D","#E8590C"],"alphabet":["M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1 -5 5h-8a5 5 0 0 1 -5 -5v-8a5 5 0 0 1 5 -5z","M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1 -5 5h-8a5 5 0 0 1 -5 -5v-8a5 5 0 0 1 5 -5zM7 16l3-8 3 8M8 13.500h4M15.500 11v5M15.500 13.500c0-3 3.500-3 3.500 0s-3.500 3-3.500 0","#F783AC","#C2255C"],"quiz":["M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0z","M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .900-1 1.700M12 17h.01","#69DB7C","#2B8A3E"],"dashboard":["M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4v-10a4 4 0 0 1 4 -4z","M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4v-10a4 4 0 0 1 4 -4zM8 16v-4M12 16V8M16 16v-6","#91A7FF","#4263EB"],"notes":["M5 3h10l4 4v14H5z","M7 3h8l4 4v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM15 3v4h4M8.500 12h7M8.500 16h4","#FFD43B","#F08C00"],"srs":["M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z","M20 11a8 8 0 0 0-14-4.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.500l2-2.500M20 20v-5h-5","#FCC419","#E67700"],"goals":["M3 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z","M3 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0zM7.5 13a3.5 3.5 0 1 0 7.0 0a3.5 3.5 0 1 0 -7.0 0zM11 13l8-8M16 4.500V8h3.500","#FF8787","#C92A2A"],"community":["M3 5h12v9H8l-5 3z","M3 17V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8zM18 9h1a2 2 0 0 1 2 2v10l-4-3h-5a2 2 0 0 1-2-1.500","#63E6BE","#087F5B"],"timer":["M4 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z","M4 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0zM12 9v4l3 2M9.500 2h5M18.500 6.500L20 5","#FF922B","#D9480F"],"syllabus":["M8 4h8a3 3 0 0 1 3 3v11a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-11a3 3 0 0 1 3 -3z","M8 4h8a3 3 0 0 1 3 3v11a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-11a3 3 0 0 1 3 -3zM9 2.500h6v3H9zM8.500 11l1 1 2-2M13.500 11h2.500M8.500 16l1 1 2-2M13.500 16h2.500","#A9E34B","#5C940D"],"profile":["M8 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM4 21a8 7 0 0 1 16 0z","M8 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM4 21a8 7 0 0 1 16 0","#748FFC","#3B5BDB"],"pro":["M13 2L4 14h7l-1 8 10-13h-7z","M13 2L4 14h7l-1 8 10-13h-7z","#DA77F2","#9C36B5"],"phrases":["M7 4h10a4 4 0 0 1 4 4v5a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4v-5a4 4 0 0 1 4 -4z","M7 4h10a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-4l-5 4v-4H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM8 9h8M8 13h5","#4DABF7","#1864AB"],"menu":["M5 3h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2zM15.5 13.5h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2z","M5 3h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2zM15.5 3h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2zM5 13.5h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2zM15.5 13.5h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2z","#ADB5BD","#495057"],"search":["M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0z","M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0zM16 16l5 5","#ADB5BD","#495057"],"check":["","M4.500 12.500l5 5L19.500 7","#51CF66","#2B8A3E"]};
const ic=n=>{const d=ICONS[n]||ICONS.home;return `<svg class="ux-ic" viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="${d[0]}"/><path d="${d[1]}"/></svg>`};
/* NihongoZen-style: clean line icons in calm chips */
const TONE={vocab:'#D8452B',srs:'#1B2238',grammar:'#2E3A66',listening:'#7A4B9C',library:'#1B2238',reading:'#2E3A66',phrases:'#D8452B',quiz:'#3E8E5E',check:'#3E8E5E'};
const EMO={home:'🏠',library:'📚',phrases:'💬',reading:'📖',listening:'🎧',lessons:'💬',pronunciation:'🔊',alphabet:'🔤',syllabus:'📋',quiz:'🎯',pro:'🚀',timer:'⏱️',community:'💬',dashboard:'📊',goals:'🎯',notes:'📝',profile:'👤',vocab:'📚',grammar:'📐',srs:'⭐',check:'✅'};
const ART={"home":"<path d=\"M6 14l10-9 10 9v13H6z\" fill=\"#FFE2B8\"/><path d=\"M3 15.5L16 4l13 11.5\" fill=\"none\" stroke=\"#E8553D\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"13\" y=\"18\" width=\"6\" height=\"9\" rx=\"1.5\" fill=\"#33406B\"/><rect x=\"21.5\" y=\"6\" width=\"3.5\" height=\"6\" rx=\"1\" fill=\"#E8553D\"/>","library":"<rect x=\"4\" y=\"5\" width=\"7\" height=\"23\" rx=\"2\" fill=\"#3B82F6\"/><rect x=\"12\" y=\"8\" width=\"7\" height=\"20\" rx=\"2\" fill=\"#E8553D\"/><path d=\"M19.5 7.5l6-1.6 5 20-6 1.6z\" fill=\"#2FAE74\"/><rect x=\"5.5\" y=\"9\" width=\"4\" height=\"2\" rx=\"1\" fill=\"#FFFFFF\"/><rect x=\"13.5\" y=\"12\" width=\"4\" height=\"2\" rx=\"1\" fill=\"#FFFFFF\"/>","vocab":"<rect x=\"6\" y=\"3\" width=\"21\" height=\"26\" rx=\"4\" fill=\"#E8553D\"/><rect x=\"6\" y=\"23\" width=\"21\" height=\"6\" rx=\"3\" fill=\"#FFE2B8\"/><path d=\"M11.5 18l5-11 5 11M13.5 14.5h6\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","grammar":"<rect x=\"5\" y=\"4\" width=\"20\" height=\"25\" rx=\"3\" fill=\"#DCE6FF\"/><path d=\"M10 11h10M10 16h7M10 21h5\" fill=\"none\" stroke=\"#33406B\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19 24l8-8 3.5 3.5-8 8-4.500 1z\" fill=\"#FFC043\"/><path d=\"M27 16l1.500-1.5a2.4 2.4 0 0 1 3.500 3.500L30.500 19.500z\" fill=\"#E8553D\"/>","listening":"<path d=\"M6 20v-4a10 10 0 0 1 20 0v4\" fill=\"none\" stroke=\"#33406B\" stroke-width=\"3.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"3\" y=\"18\" width=\"8\" height=\"11\" rx=\"4\" fill=\"#8B6FE8\"/><rect x=\"21\" y=\"18\" width=\"8\" height=\"11\" rx=\"4\" fill=\"#8B6FE8\"/>","reading":"<path d=\"M16 8C12 5 7 5 3 6.500v19c4-1.500 9-1.500 13 1.500z\" fill=\"#7DB4FF\"/><path d=\"M16 8c4-3 9-3 13-1.500v19c-4-1.500-9-1.500-13 1.500z\" fill=\"#3B82F6\"/><path d=\"M7 12h5M7 16h5M20 12h5M20 16h5\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","phrases":"<path d=\"M8 4h16a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9l-7 6v-6.4A5 5 0 0 1 3 18V9a5 5 0 0 1 5-5z\" fill=\"#3B82F6\"/><path d=\"M9 11h14M9 16h9\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","lessons":"<path d=\"M4 5h16a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-9l-5 4v-4H4a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z\" fill=\"#22B8CF\"/><path d=\"M14 13h14a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-1v4l-5-4h-8a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z\" fill=\"#FFC043\"/><circle cx=\"16\" cy=\"19.5\" r=\"1.5\" fill=\"#33406B\"/><circle cx=\"21\" cy=\"19.5\" r=\"1.5\" fill=\"#33406B\"/><circle cx=\"26\" cy=\"19.5\" r=\"1.5\" fill=\"#33406B\"/>","pronunciation":"<path d=\"M3 12h6l8-7v22l-8-7H3z\" fill=\"#FF8A3D\"/><path d=\"M21 11.5a6 6 0 0 1 0 9M25 7.500a12 12 0 0 1 0 17\" fill=\"none\" stroke=\"#33406B\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","alphabet":"<rect x=\"3\" y=\"3\" width=\"26\" height=\"26\" rx=\"7\" fill=\"#8B6FE8\"/><path d=\"M7 22l5-12 5 12M9 18h6M21 10v12\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 17.500a4 4 0 1 1 0 4\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","syllabus":"<rect x=\"5\" y=\"5\" width=\"22\" height=\"25\" rx=\"4\" fill=\"#FF8A3D\"/><rect x=\"8\" y=\"9\" width=\"16\" height=\"18\" rx=\"2\" fill=\"#FFFFFF\"/><rect x=\"11\" y=\"2\" width=\"10\" height=\"6\" rx=\"2\" fill=\"#33406B\"/><path d=\"M11 15l2 2 3-3.500M11 22l2 2 3-3.500\" fill=\"none\" stroke=\"#2FAE74\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19 16h2M19 23h2\" fill=\"none\" stroke=\"#33406B\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","quiz":"<circle cx=\"16\" cy=\"16\" r=\"13\" fill=\"#2FAE74\"/><path d=\"M12 12.500a4 4 0 1 1 5.500 3.700c-1.200.500-1.500 1.300-1.500 2.800\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"16\" cy=\"24\" r=\"2\" fill=\"#FFFFFF\"/>","pro":"<path d=\"M18 2L6 18h8l-2 12 14-17h-8z\" fill=\"#FFC043\"/><path d=\"M18 2L6 18h8l-2 12 14-17h-8z\" fill=\"none\" stroke=\"#FF8A3D\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","timer":"<rect x=\"13\" y=\"1.5\" width=\"6\" height=\"4\" rx=\"1\" fill=\"#33406B\"/><circle cx=\"16\" cy=\"18\" r=\"12.5\" fill=\"#E8553D\"/><circle cx=\"16\" cy=\"18\" r=\"9\" fill=\"#FFFFFF\"/><path d=\"M16 12v6l4 3\" fill=\"none\" stroke=\"#33406B\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","community":"<circle cx=\"11\" cy=\"10\" r=\"5\" fill=\"#3B82F6\"/><circle cx=\"23\" cy=\"12\" r=\"4\" fill=\"#2FAE74\"/><path d=\"M2 27a9 9 0 0 1 18 0z\" fill=\"#3B82F6\"/><path d=\"M18 27c0-3-.800-5.500-2.500-7.500A7.500 7.500 0 0 1 30 27z\" fill=\"#2FAE74\"/>","dashboard":"<rect x=\"3\" y=\"3\" width=\"26\" height=\"26\" rx=\"6\" fill=\"#E4EAFF\"/><rect x=\"7\" y=\"16\" width=\"4.5\" height=\"9\" rx=\"1.5\" fill=\"#2FAE74\"/><rect x=\"13.8\" y=\"8\" width=\"4.5\" height=\"17\" rx=\"1.5\" fill=\"#3B82F6\"/><rect x=\"20.5\" y=\"13\" width=\"4.5\" height=\"12\" rx=\"1.5\" fill=\"#E8553D\"/>","goals":"<circle cx=\"15\" cy=\"17\" r=\"13\" fill=\"#E8553D\"/><circle cx=\"15\" cy=\"17\" r=\"9\" fill=\"#FFFFFF\"/><circle cx=\"15\" cy=\"17\" r=\"5\" fill=\"#E8553D\"/><circle cx=\"15\" cy=\"17\" r=\"1.8\" fill=\"#FFFFFF\"/><path d=\"M15 17L27 5\" fill=\"none\" stroke=\"#33406B\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M23 3l1.500 5.500L30 10l-4 2.500-4.500-1.500L20 6.500z\" fill=\"#FFC043\"/>","notes":"<path d=\"M6 3h13l7 7v17a2.500 2.500 0 0 1-2.500 2.500h-17A2.500 2.500 0 0 1 4 27V5.500A2.500 2.500 0 0 1 6.500 3z\" fill=\"#FFC043\"/><path d=\"M19 3l7 7h-7z\" fill=\"#E8960C\"/><path d=\"M9 15h12M9 20h12M9 25h7\" fill=\"none\" stroke=\"#7A4E00\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>","profile":"<circle cx=\"16\" cy=\"16\" r=\"14\" fill=\"#DCE6FF\"/><circle cx=\"16\" cy=\"12.5\" r=\"5.5\" fill=\"#33406B\"/><path d=\"M6 26a10.500 9 0 0 1 20 0 14 14 0 0 1-20 0z\" fill=\"#3B82F6\"/>","srs":"<circle cx=\"16\" cy=\"16\" r=\"13\" fill=\"#FFC043\"/><path d=\"M16 7.500l2.500 5.300 5.800.700-4.300 4 1.100 5.800-5.100-2.900-5.100 2.900 1.100-5.800-4.300-4 5.800-.700z\" fill=\"#FFFFFF\"/>","check":"<circle cx=\"16\" cy=\"16\" r=\"13\" fill=\"#2FAE74\"/><path d=\"M10 16.500l4.500 4.500L23 12\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"};
const art=n=>`<svg class="ux-art" viewBox="0 0 32 32" aria-hidden="true">${ART[n]||ART.notes}</svg>`;
const badge=(n,cls)=>`<i class="ux-badge ${cls||''}" aria-hidden="true">${art(n)}</i>`;
const LINE={home:'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',vocab:'M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z',grammar:'M6 3h9l4 4v14H6zM9 11h7M9 15h7',srs:'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',menu:'M4 7h16M4 12h16M4 17h16'};
for(const k in LINE){ICONS[k]=['',LINE[k]]}
document.querySelectorAll('.sb-item').forEach(b=>b.querySelector('.sb-item-icon').innerHTML=badge(b.dataset.page,'sm'));
const E=window.EE;
const ACCENTS={vermilion:['#D8452B','#B3361F'],indigo:['#4456A6','#33427F'],green:['#2F8F5F','#236E49'],plum:['#8A4FA8','#6C3A86']};
let SET={theme:'light',accent:'vermilion',goal:5,speed:0.9,sound:true,vibrate:true,hindi:false};
try{Object.assign(SET,JSON.parse(localStorage.getItem('ee-set')))}catch(e){}
const saveSet=()=>{try{localStorage.setItem('ee-set',JSON.stringify(SET))}catch(e){}};
const dark=matchMedia('(prefers-color-scheme: dark)');
const themeNow=()=>SET.theme==='system'?(dark.matches?'dark':'light'):SET.theme;
function paint(doc){
  const r=doc.documentElement,[a,d]=ACCENTS[SET.accent]||ACCENTS.vermilion;
  r.setAttribute('data-theme',themeNow());
  for(const [k,v] of [['--rose',a],['--accent',a],['--rose-dark',d],['--rose-light',a+'22'],['--rose-mid',a+'66'],['--timer-ring',a]]) r.style.setProperty(k,v);
}
function applySettings(){document.body.classList.toggle('show-hindi',!!SET.hindi);paint(document);const f=document.getElementById('lib-frame');if(f&&f.contentDocument&&f.contentDocument.body)paint(f.contentDocument)}
window.applyTheme=applySettings;
window.toggleTheme=()=>{SET.theme=themeNow()==='dark'?'light':'dark';saveSet();applySettings()};
dark.addEventListener?.('change',applySettings);
applySettings();
const day=()=>E.today();
let audio;
const feel=ok=>{try{if(SET.vibrate)navigator.vibrate?.(ok?15:[30,40,30]);if(!SET.sound)return;audio=audio||new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=ok?660:220;g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.2)}catch(e){}};
const confetti=()=>{for(let i=0;i<40;i++){const c=make('i','','');c.className='ux-conf';c.style.cssText=`left:${Math.random()*100}%;background:${['#D8452B','#1B2238','#3E8E5E','#F4C27A'][i%4]};animation-delay:${Math.random()*.4}s`;setTimeout(()=>c.remove(),2200)}};
const learn=(w,ok)=>{const old=E.S.cards[w];if(!old)day().new++;E.S.cards[w]={box:ok&&old?old.box:0,due:E.date(Date.now()+(ok?E.DAY:0)),miss:(old?old.miss:0)+(ok?0:1),again:!ok};E.save()};
const LV=['starter','a1','a2','b1','b2','c1','c2'], NAME=l=>l==='starter'?'Starter':l.toUpperCase(), SIZE=8, GOAL=10;
let U={rules:{}};
try{const o=JSON.parse(localStorage.getItem('ee-ui'));if(o){U.rules=o.rules||{};Object.keys(o.words||{}).forEach(w=>{if(!E.S.cards[w])E.S.cards[w]={box:0,due:E.date(Date.now()+E.DAY),miss:0}});E.save()}}catch(e){}
const save=()=>{try{localStorage.setItem('ee-ui',JSON.stringify(U))}catch(e){}};
const level=()=>LV.find(l=>document.querySelector('.level-sel-btn.selected.'+l+'-sel'))||'starter';
const setLevel=l=>document.querySelector('.level-sel-btn.'+l+'-sel').click();
const packs=l=>{const w=vocabData.filter(v=>v.lvl===l),out=[];for(let i=0;i<w.length;i+=SIZE)out.push(w.slice(i,i+SIZE));return out};
const known=list=>list.filter(v=>E.S.cards[v.w]&&!E.S.cards[v.w].again).length;
const say=t=>{if(window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=SET.speed;speechSynthesis.speak(u)}};
const chips=()=>`<div class="ux-chips">${LV.map(l=>`<button data-lv="${l}" class="${l===level()?'on':''}">${NAME(l)}</button>`).join('')}</div>`;
const bindChips=(root,after)=>root.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{setLevel(b.dataset.lv);after()});

/* Home: today's plan */
const home=make('div','ux-home','',$('page-home'));
const newPack=()=>vocabData.filter(v=>v.lvl===level()&&!E.S.cards[v.w]).slice(0,SET.goal);
function plan(){
  const d=day(),due=E.due().length,l=level(),ri=(grammarData[l]||[]).findIndex(g=>!U.rules[l+g.t]);
  return [
    {i:'vocab',t:SET.goal+' new words',s:`${Math.min(d.new,SET.goal)}/${SET.goal}`,done:d.new>=SET.goal||!newPack().length,go:()=>{goPage('vocab');wordLesson(newPack(),0,'New words')}},
    {i:'srs',t:'Review',s:due?`${due} words left`:'Nothing left',done:!due||d.rev>=10,go:()=>goPage('srs')},
    {i:'grammar',t:'1 grammar rule',s:(grammarData[l][ri]||{}).t||'All rules done',done:!!d.gram||ri<0,go:()=>{goPage('grammar');ruleLesson(l,Math.max(ri,0))}},
    {i:'listening',t:'Listen and choose',s:'3 questions',done:!!d.listen,go:listenTask}];
}
function renderHome(){
  const tasks=plan(),n=tasks.filter(t=>t.done).length,next=tasks.find(t=>!t.done),name=currentUser?currentUser.name:'';
  const week=[6,5,4,3,2,1,0].map(i=>{const t=Date.now()-i*E.DAY;return `<div><i class="${E.active(t)?'on':''}"></i>${new Date(t).toLocaleDateString('en',{weekday:'narrow'})}</div>`}).join('');
  const tiles=[['library','Library','All notes'],['reading','Reading','Short stories'],['phrases','Phrases','Everyday sentences'],['quiz','Quiz','Test yourself']];
  home.innerHTML=`<div class="ux-hi"><div><h1 id="ux-name"></h1><p>${E.streak()} day streak</p></div><button class="ux-round" aria-label="Search">${ic('search')}</button></div>
    <div class="ux-goal"><div class="ux-ring" style="--p:0"><b>${n}/4</b></div><div><b>Today’s plan</b><div>${next?'Next: '+next.t:'Today’s plan is complete. Well done!'}</div>${next?'<button id="ux-go">Start →</button>':''}</div></div>
    <div class="ux-week">${week}</div>${chips()}
    ${tasks.map((t,i)=>`<button class="ux-task ${t.done?'done':''}" data-task="${i}">${badge(t.done?'check':t.i)}<span><b>${t.t}</b><small>${t.s}</small></span>›</button>`).join('')}
    <div class="ux-grid" style="margin-top:16px">${tiles.map(t=>`<button class="ux-tile" data-to="${t[0]}" style="--c:var(--rose-light);color:var(--text)">${badge(t[0],'lg')}<b>${t[1]}</b><small>${t[2]}</small></button>`).join('')}</div>
    <div class="ux-acts" style="margin-top:14px"><button id="ux-test">Check your level</button></div>`;
  $('ux-name').textContent=name?`Hello, ${name}`:'Hello';
  const ring=home.querySelector('.ux-ring');requestAnimationFrame(()=>requestAnimationFrame(()=>ring.style.setProperty('--p',n*25)));
  bindChips(home,renderHome);
  home.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>tasks[b.dataset.task].go());
  home.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>goPage(b.dataset.to));
  home.querySelector('.ux-round').onclick=()=>document.querySelector('.px-fab')?.click();
  $('ux-test').onclick=()=>openAssessment();
  if(next)$('ux-go').onclick=next.go;
}

/* Review: same cards as lessons and Pro Practice */
const review=make('div','ux-review','',$('page-srs'));
function renderReview(){
  const due=E.due(),v=due[0];
  const badgeEl=$('sb-srs-badge');badgeEl.textContent=due.length;badgeEl.style.display=due.length?'':'none';
  if(!v){review.innerHTML=hero('Review','REVISION','All done. Words you study in Vocabulary will come back here at the right time.');return}
  const others=vocabData.filter(x=>x.def!==v.def).sort(()=>Math.random()-.5).slice(0,2).map(x=>x.def),opts=[v.def,...others].sort(()=>Math.random()-.5);
  review.innerHTML=hero('Review','REVISION',`${due.length} ${due.length===1?'word':'words'} left. Read the sentence and choose the meaning.`)+`<div class="sx-card"><h2>${v.w}</h2><p class="nt-ipa">${v.ipa}</p><p class="nt-ex">${mark(v.ex,v.w)}</p>${v.exHi?`<p>${v.exHi}</p>`:''}<div class="lb-row"><button id="rv-say">Listen</button></div></div>${opts.map(o=>`<button class="ux-opt">${o}</button>`).join('')}`;
  $('rv-say').onclick=()=>speakEn(v.w);
  let answered=false;
  review.querySelectorAll('.ux-opt').forEach(b=>b.onclick=()=>{
    if(answered)return;answered=true;
    const ok=b.textContent===v.def,c=E.S.cards[v.w];b.classList.add(ok?'ok':'no');
    review.querySelectorAll('.ux-opt').forEach(x=>{if(x.textContent===v.def)x.classList.add('ok')});
    c.again=!ok;
    if(ok){c.box=Math.min(c.box+1,E.GAP.length-1);c.due=E.date(Date.now()+E.GAP[c.box]*E.DAY);day().rev++}
    else{c.box=0;c.miss=(c.miss||0)+1;c.due=E.date();delete E.S.cards[v.w];E.S.cards[v.w]=c}
    E.save();feel(ok);
    setTimeout(()=>{if(currentPage==='srs'){renderReview();if(!E.due().length)confetti()}},ok?900:2000);
  });
}

/* Lesson lists on Words and Grammar */
const mode={vocab:'lessons',grammar:'lessons'};
function lessons(kind){
  const page=$('page-'+kind);
  let box=page.querySelector(':scope>.ux-lessons');
  if(!box){box=document.createElement('div');box.className='ux-lessons';page.prepend(box)}
  const all=mode[kind]==='all';
  page.classList.toggle('ux-lessons-on',!all);
  const l=level();
  let items,got,total;
  if(l==='a1'){
    const all1=kind==='vocab'?vocabData.filter(v=>v.lvl==='a1'):grammarData.a1;
    items=(kind==='vocab'?COURSE.v:COURSE.g).map((_,i)=>{const p=all1.filter(x=>x.part===i),done=kind==='vocab'?known(p):p.filter(g=>U.rules['a1'+g.t]).length;
      return {done,n:p.length,open:()=>chapters(kind,p,i)}});
    got=items.reduce((s,x)=>s+x.done,0);total=all1.length;
  }else if(kind==='vocab'){
    const ws=vocabData.filter(v=>v.lvl===l);got=known(ws);total=ws.length;
    items=packs(l).map((p,i)=>({done:known(p),n:p.length,open:()=>wordLesson(p,0,`Lesson ${i+1}`)}));
  }else{
    items=(grammarData[l]||[]).map((g,i)=>({done:U.rules[l+g.t]?1:0,n:1,open:()=>ruleLesson(l,i)}));
    got=items.filter(x=>x.done).length;total=items.length;
  }
  const refresh=()=>{if(kind==='grammar'){const t=$('grammar-tabs').children[LV.indexOf(level())];if(t)t.click()} lessons(kind)};
  if(all){
    box.innerHTML=`<button class="jp-back">← Lessons</button>`;
    box.querySelector('button').onclick=()=>{mode[kind]='lessons';lessons(kind)};box.scrollIntoView();
    return;
  }
  const now=items.findIndex(x=>x.done<x.n),X=[50,65,68,55,42,33,36],count=items.length+(l==='a1'?0:1);
  const pin=kind==='vocab'?vocabData.filter((v,i)=>pins().includes(v.w)&&vocabData.findIndex(y=>y.w===v.w)===i):[];
  box.innerHTML=chips()+`<div class="jp-head"><div><h2>${kind==='vocab'?'Vocabulary':'Grammar'} <small>${NAME(l)}</small></h2><div class="jp-bar"><i style="width:${total?got/total*100:0}%"></i></div><span>${got}/${total}</span></div><em>${kind==='vocab'?'Aa':'G'}</em></div>`+
    (kind==='vocab'?`<button class="jp-pinned">Pinned words<em>${pin.length}</em></button>`:'')+
    `<div class="ux-path">${Array.from({length:count},(_,i)=>{const x=items[i],px=X[i%X.length],nx=X[(i+1)%X.length],right=px<=50;
      return `<div class="ux-step"><button class="ux-node ux-lesson-go ${!x?'soon':x.done===x.n?'done':i===now?'now':''}" style="left:${px}%" data-i="${i}" ${x?'':'disabled'} aria-label="Lesson ${i+1}">${i+1}</button>
      <div class="ux-step-t" style="${right?`left:calc(${px}% + 52px)`:`right:calc(${100-px}% + 52px);text-align:right`}">Lesson ${i+1}<small>${x?x.done+'/'+x.n:'Coming soon'}</small></div>
      ${i<count-1?`<svg viewBox="0 0 100 42" preserveAspectRatio="none"><line x1="${px}" y1="2" x2="${nx}" y2="40" stroke="var(--border2)" stroke-width="7" stroke-dasharray="7 7" vector-effect="non-scaling-stroke"/></svg>`:''}</div>`}).join('')}</div>
    <button class="jp-all">${kind==='vocab'?'Browse all words':'See all rules'}</button>`;
  bindChips(box,refresh);
  box.querySelectorAll('.ux-lesson-go:not([disabled])').forEach(b=>b.onclick=()=>items[b.dataset.i].open());
  box.querySelector('.jp-all').onclick=()=>{mode[kind]='all';lessons(kind)};
  const pb=box.querySelector('.jp-pinned');if(pb)pb.onclick=()=>pin.length?wordLesson(pin,0,'Pinned words'):toast_();
  function toast_(){pb.firstChild.textContent='Tap ☆ on a word to pin it'}
}

/* Full-screen lesson player */
const player=make('div','ux-player');
let back=()=>{};
const close=()=>{player.classList.remove('show');back()};
function frame(pct,body,actions){
  player.classList.add('show');
  player.innerHTML=`<div class="ux-top"><button class="ux-round" aria-label="Close">✕</button><div class="ux-track"><i style="width:${pct}%"></i></div></div><div class="ux-card"><div>${body}</div></div><div class="ux-acts"></div>`;
  player.querySelector('.ux-round').onclick=close;
  actions.forEach(([label,fn,cls])=>{const b=make('button','',label,player.querySelector('.ux-acts'));if(cls)b.className=cls;b.onclick=fn});
}
/* ══════════ STUDY NOTES (no flashcards) ══════════ */
/* title: [meaning, [when], [[form, pattern]], [examples], wrong, right, question, [options], answerIndex] */
const GN={
'Subject Pronouns':['A pronoun is a short word that takes the place of a name. A subject pronoun is the one who does the action.',['You do not want to repeat a name again and again.','We already know who you are talking about.'],[['One person','I, you, he, she, it'],['More than one','we, you, they']],['Riya is my friend. She is kind.','Tom and I play. We are happy.','The dog is hungry. It wants food.'],'Me am a student.','I am a student.','Riya and Sara are here. ___ are my friends.',['She','They','We'],1],
'Singular & Plural Nouns':['A noun names a person, place or thing. Singular means one. Plural means more than one.',['Use singular for one thing.','Use plural for two or more things.'],[['Most nouns','add -s: book, books'],['Ends in s, x, ch, sh','add -es: box, boxes'],['Consonant + y','change to -ies: baby, babies'],['Irregular','child, children / man, men']],['I have one pencil.','I have three pencils.','There are two children in the park.'],'I have two childs.','I have two children.','One bus, two ___.',['buss','buses','bus'],1],
'Articles: A, An, The':['A, an and the are small words placed before a noun.',['Use a or an for one thing that is not a particular one.','Use the for a particular thing that we both know.'],[['a','before a consonant sound: a ball'],['an','before a vowel sound: an egg, an hour'],['the','for a particular or only one: the sun']],['I saw a cat. The cat was black.','She wants an orange.','Close the door, please.'],'He is a honest man.','He is an honest man.','I need ___ umbrella.',['a','an','the'],1],
'The Verb "To Be"':['To be tells who or what someone is, how they are, or where they are.',['To say your name or job.','To talk about feelings.','To say where something is.'],[['Positive','I am / He, she, it is / You, we, they are'],['Negative','add not: She is not here.'],['Question','move the verb first: Are you ready?']],['I am ten years old.','My father is a doctor.','They are at school.'],'She are happy.','She is happy.','We ___ hungry.',['is','am','are'],2],
'Simple Present':['The simple present talks about things that happen again and again, and things that are always true.',['Daily habits.','Facts.','Likes and dislikes.'],[['I, you, we, they','verb: I play.'],['He, she, it','verb + s/es: He plays.'],['Negative','do not / does not + verb'],['Question','Do / Does + subject + verb?']],['I brush my teeth every day.','The sun rises in the east.','She does not like milk.'],'He go to school.','He goes to school.','My mother ___ tea every morning.',['drink','drinks','drinking'],1],
'There is / There are':['We use these to say that something exists or is in a place.',['To describe a room or a picture.','To count what is present.'],[['One thing','There is + a/an + noun'],['Many things','There are + plural noun'],['Question','Is there...? / Are there...?']],['There is a fan in my room.','There are four chairs.','Is there a shop near here?'],'There is many books.','There are many books.','___ a bird on the tree.',['There are','There is','They are'],1],
'Present Continuous':['The present continuous talks about an action that is happening now or for a short time.',['Something happening at this moment.','Something temporary these days.','A fixed plan for the near future.'],[['Positive','am/is/are + verb-ing'],['Negative','am/is/are + not + verb-ing'],['Question','Am/Is/Are + subject + verb-ing?']],['I am reading a book now.','They are playing outside.','We are meeting Ravi tomorrow.'],'She is cook dinner.','She is cooking dinner.','Look! The baby ___.',['sleeps','is sleeping','sleep'],1],
'Past Simple':['The past simple talks about an action that started and finished in the past.',['With yesterday, last week, in 2020, ago.','To tell a story.'],[['Regular verbs','add -ed: play, played'],['Irregular verbs','learn them: go, went / eat, ate'],['Negative','did not + base verb'],['Question','Did + subject + base verb?']],['I watched a film yesterday.','She went to Delhi last week.','Did you finish your homework?'],'I did not went.','I did not go.','We ___ cricket yesterday.',['play','played','playing'],1],
'Object Pronouns':['An object pronoun is the one who receives the action.',['After a verb: call me.','After words like to, for, with: for her.'],[['Subject to object','I, me / he, him / she, her'],['','we, us / they, them / you, you']],['Please help me.','I gave him a pen.','Come with us.'],'She likes he.','She likes him.','This gift is for ___.',['they','them','their'],1],
'Present Perfect':['The present perfect connects something in the past with now.',['Life experiences (no exact time).','Something just finished.','Something that started before and still continues.'],[['Positive','have/has + past participle'],['Negative','have/has not + past participle'],['Question','Have/Has + subject + past participle?']],['I have seen the sea.','She has just left.','We have lived here for five years.'],'I have seen him yesterday.','I saw him yesterday.','He ___ never eaten sushi.',['have','has','is'],1],
'Modal Verbs':['Modal verbs are helping words that add a meaning such as ability, permission, advice or possibility.',['can / could: ability or a polite request.','should: advice.','must: a strong need or rule.','might / may: something is possible.'],[['Form','modal + base verb (no "to", no -s)'],['Negative','modal + not + verb']],['I can swim.','You should drink water.','It might rain today.'],'She can to dance.','She can dance.','You ___ wear a helmet. It is the law.',['might','must','could'],1],
'Comparative Adjectives':['A comparative adjective compares two people or things.',['To say one is bigger, better or more than another.'],[['Short adjectives','add -er + than: taller than'],['Long adjectives','more + adjective + than'],['Irregular','good, better / bad, worse']],['Ravi is taller than Amit.','This bag is more expensive than that one.','Your idea is better than mine.'],'He is more taller.','He is taller.','Gold is ___ than silver.',['expensiver','more expensive','most expensive'],1],
'Passive Voice':['In the passive voice, the action and its receiver are more important than the doer.',['The doer is unknown or not important.','In news, science and formal writing.'],[['Form','object + be + past participle'],['Doer (optional)','by + person']],['The window was broken.','English is spoken here.','The bridge was built by the army.'],'The cake was eat.','The cake was eaten.','This letter ___ by Maya.',['was written','was wrote','has writing'],0],
'Second Conditional':['The second conditional talks about an imaginary situation now or in the future.',['Dreams and wishes.','Giving advice: If I were you...'],[['Form','If + past simple, would + base verb'],['With "be"','were is often used for all persons']],['If I had wings, I would fly.','If I were you, I would rest.','She would travel if she had time.'],'If I would have money, I would help.','If I had money, I would help.','If he ___ harder, he would pass.',['studies','studied','will study'],1],
'Reported Speech':['Reported speech tells what another person said, without quoting the exact words.',['To pass on a message.','To tell what happened in a conversation.'],[['Tense moves back','am/is to was, will to would, can to could'],['Words change','today to that day, I to he/she']],['"I am busy." He said he was busy.','"I will come." She said she would come.'],'He said he is tired yesterday.','He said he was tired.','"I can help." She said she ___ help.',['can','could','will'],1],
'Inversion for Emphasis':['Inversion puts the helping verb before the subject to make a sentence sound stronger.',['In formal speeches and writing.','After never, rarely, seldom, not only at the start.'],[['Form','Negative word + helping verb + subject + verb']],['Never have I felt so proud.','Not only did she sing, but she also danced.'],'Never I have seen this.','Never have I seen this.','Rarely ___ he complain.',['he does','does','is'],1],
'Mixed Conditionals':['A mixed conditional links a past condition with a present result, or the other way round.',['To show how a past action affects the present.'],[['Past to present','If + had + past participle, would + verb'],['Present to past','If + past simple, would have + past participle']],['If I had slept early, I would not be tired now.','If he were careful, he would not have lost it.'],'If I would had left, I would be there.','If I had left, I would be there.','If she had taken the job, she ___ rich now.',['would be','would have','will be'],0],
'Cleft Sentences':['A cleft sentence splits one idea into two parts to highlight the most important part.',['To correct someone.','To stress a person, thing, time or place.'],[['It-cleft','It is/was + focus + who/that...'],['What-cleft','What + clause + is/was + focus']],['It was Ravi who broke the record.','What I need is a good sleep.'],'It was Ravi which called.','It was Ravi who called.','It is practice ___ makes you better.',['who','that','what'],1],
'Subjunctive Mood':['The subjunctive shows a demand, suggestion or wish. The verb stays in its base form.',['After suggest, insist, recommend, demand.','After it is vital / important that.'],[['Form','verb + that + subject + base verb']],['I suggest that she study daily.','It is vital that he be on time.'],'I insist that he goes.','I insist that he go.','The doctor advised that she ___ rest.',['takes','take','took'],1],
'Ellipsis & Substitution':['Ellipsis leaves out words that are already clear. Substitution uses a short word instead of repeating.',['To sound natural and avoid repetition.'],[['Leave out','Yes, I can (swim).'],['Substitute','one, do, so: I think so.']],['I wanted to call, but I forgot to.','I like the red one.','She runs and so do I.'],'I like tea and so likes she.','I like tea and so does she.','"Will it rain?" "I think ___."',['it','so','yes'],1],
'Discourse Cohesion':['Linking words join ideas so that your writing flows and the reader can follow it.',['nevertheless: but still.','hence / therefore: for this reason.','albeit: although.'],[['Between sentences','Idea one; nevertheless, idea two.'],['Result','cause; hence result']],['It was raining; nevertheless, we played.','He practised daily; hence his success.'],'Although it rained, but we went.','Although it rained, we went.','She was ill; ___, she finished the work.',['hence','nevertheless','because'],1]};

/* category: [when to use, how to use] */
const VN={Greetings:['when you meet someone, leave, thank or say sorry.','Say it at the start or end of a conversation.'],Food:['when you talk about eating, cooking or shopping.','I like ___. / Can I have some ___?'],Colors:['when you describe how something looks.','Put it before the noun: a ___ bag.'],Numbers:['when you count, give a price, age or time.','I have ___ books.'],Animals:['when you talk about pets, farms or wild life.','The ___ is big.'],Family:['when you introduce or talk about relatives.','This is my ___.'],People:['when you talk about a person or their job.','He is a ___. / She is my ___.'],Places:['when you say where you are or where you go.','I am at the ___. / I go to the ___.'],Objects:['when you name things around you.','This is a ___. / Please give me the ___.'],Adjectives:['when you describe a person, place or thing.','It is ___. / a ___ day.'],Actions:['when you say what someone does.','I ___ every day. / Please ___.'],Time:['when you say when something happens.','I will come ___.'],Adverbs:['when you say how, when or how often something happens.','Put it near the verb: She speaks ___.'],Nature:['when you talk about weather and the outdoors.','The ___ is beautiful.'],Abstract:['when you talk about ideas and feelings you cannot touch.','___ is important.'],Culture:['when you talk about festivals, art and customs.','We enjoy ___.'],Prepositions:['when you show position, direction or time.','The book is ___ the table.'],Connectives:['when you join two ideas.','Idea one, ___ idea two.'],Work:['when you talk about office and jobs.','At work, I ___.'],Body:['when you talk about health and the body.','My ___ hurts.'],Transport:['when you talk about how you travel.','I go by ___.'],Travel:['when you plan or describe a journey.','I need a ___ for my trip.']};
const NOUNS=['Food','Numbers','Animals','Family','People','Places','Objects','Nature','Abstract','Culture','Body','Transport','Travel','Work'];
const kindOf=c=>c==='Actions'?'Verb (action word)':c==='Adjectives'||c==='Colors'?'Adjective (describing word)':c==='Adverbs'?'Adverb':c==='Prepositions'?'Preposition':c==='Connectives'?'Joining word':c==='Greetings'?'Expression':c==='Time'?'Time word':'Word about '+c.toLowerCase();
const mine=(()=>{try{return JSON.parse(localStorage.getItem('ee-sentences'))||{}}catch(e){return {}}})();
const mark=(text,w)=>H(text).replace(new RegExp('\\b('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\w*)','i'),'<mark>$1</mark>');
const note=(label,body)=>`<div class="nt-sec"><small>${label}</small>${body}</div>`;
function sheetPage(title,sub,html,goBack,backText){
  player.classList.add('show');
  player.innerHTML=`<div class="nt-scroll"><button class="jp-back">← ${backText||'Lessons'}</button><h1 class="jp-title">${title}</h1><p class="jp-sub">${sub}</p>${html}</div>`;
  player.querySelector('.jp-back').onclick=goBack||close;
  return player.querySelector('.nt-scroll');
}
const pins=()=>{try{return JSON.parse(localStorage.getItem('ee-pin'))||[]}catch(e){return []}};
const togglePin=w=>{const a=pins(),i=a.indexOf(w);i<0?a.push(w):a.splice(i,1);try{localStorage.setItem('ee-pin',JSON.stringify(a))}catch(e){}};
const STAR='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>';
function chapters(kind,p,i){
  back=()=>{lessons(kind);renderHome()};
  let parts=[];
  if(kind==='vocab'){const g={};p.forEach(v=>(g[v.cat]=g[v.cat]||[]).push(v));
    for(const [name,list] of Object.entries(g))for(let a=0;a<list.length;a+=10)parts.push({name,info:list.slice(a,a+10).length+' words',done:known(list.slice(a,a+10))===list.slice(a,a+10).length,open:()=>wordLesson(list.slice(a,a+10),0,name)});
  }else parts=p.map(g=>({name:g.t,info:'Grammar',done:U.rules['a1'+g.t],open:()=>ruleNote('a1',grammarData.a1.indexOf(g))}));
  const el=sheetPage(`Lesson ${i+1} · A1`,kind==='vocab'?'10-10 words ke chapters':COURSE.g[i].t,
    parts.map((c,k)=>`<div class="jp-card ${c.done?'done':''}"><button class="jp-main" data-a="open" data-v="${k}"><span class="jp-mean"><b>${H(c.name)}</b><small>${c.info}</small></span></button></div>`).join(''));
  wire(el,{open:k=>parts[+k].open()});
}
function wordLesson(pack,n,title){
  if(!pack.length)return;
  back=()=>{lessons('vocab');renderHome()};
  const head=title||'Lesson 1';
  const el=sheetPage(`${head} · ${NAME(pack[0].lvl)}`,'Tap a word to see its meaning and how to use it',
    pack.map((v,i)=>{const pin=pins().includes(v.w),ok=E.S.cards[v.w]&&!E.S.cards[v.w].again;
      return `<div class="jp-card ${ok?'done':''}"><button class="jp-main" data-a="open" data-v="${i}"><span class="jp-word"><small>${v.ipa}</small>${v.w}</span><span class="jp-mean"><b>${v.def}</b><small>${kindOf(v.cat)}</small></span></button>
      <span class="jp-acts"><button class="jp-ic ${pin?'on':''}" data-a="pin" data-v="${i}" aria-label="Pin word">${STAR}</button><button class="jp-ic" data-a="say" data-v="${i}" aria-label="Listen">${ic('pronunciation')}</button></span></div>`}).join(''));
  wire(el,{open:v=>wordNote(pack,+v,head),say:v=>speakEn(pack[v].w),pin:(v,b)=>{togglePin(pack[v].w);b.classList.toggle('on')}});
}
function wordNote(pack,i,title){
  const v=pack[i],ok=E.S.cards[v.w]&&!E.S.cards[v.w].again,t=VN[v.cat];
  const el=sheetPage(v.w,`${v.ipa} · ${kindOf(v.cat)}`,
    `${note('Meaning',`<p>${v.def}</p>`)}${note('When to use it',`<p>Use it ${t?t[0]:'in daily conversation.'}</p>`)}
    ${note('How to use it',`${t?`<p>Pattern: <b>${t[1]}</b></p>`:''}<p class="nt-ex">${mark(v.ex,v.w)}</p>${v.exHi?`<p>${v.exHi}</p>`:''}<button class="nt-link" data-a="ex">Hear the sentence</button> <button class="nt-link" data-a="word">Hear the word</button>`)}
    ${note('Your turn',`<input class="lb-search" placeholder="Write a sentence with “${H(v.w)}”" value="${H(mine[v.w]||'')}">`)}
    <button class="nt-ok ${ok?'on':''}" data-a="ok">${ok?'✓ Understood':'I understand this word'}</button>
    ${i+1<pack.length?'<button class="lb-more" data-a="next">Next word →</button>':''}`,
    ()=>wordLesson(pack,0,title),title);
  el.querySelector('input').oninput=e=>{mine[v.w]=e.target.value;keep('ee-sentences',mine)};
  wire(el,{ex:()=>speakEn(v.ex),word:()=>speakEn(v.w),next:()=>wordNote(pack,i+1,title),ok:(x,b)=>{learn(v.w,true);feel(true);b.classList.add('on');b.textContent='✓ Understood';if(pack.every(y=>E.S.cards[y.w]))confetti()}});
}
const PAT={'Subject Pronouns':['I / he / they','who does it'],'Singular & Plural Nouns':['~s / ~es','more than one'],'Articles: A, An, The':['a / an / the','before a noun'],'The Verb "To Be"':['am / is / are','to be'],'Simple Present':['verb / verb~s','habits and facts'],'There is / There are':['there is / are','something exists'],'Present Continuous':['am/is/are ~ing','happening now'],'Past Simple':['verb~ed','finished action'],'Object Pronouns':['me / him / them','who receives it'],'Present Perfect':['have/has + V3','past linked to now'],'Modal Verbs':['can / should / must','ability and advice'],'Comparative Adjectives':['~er than / more ~','comparing two'],'Passive Voice':['be + V3','action is done to it'],'Second Conditional':['If ~ed, would ~','imagined situation'],'Reported Speech':['said (that) ~','what someone said'],'Inversion for Emphasis':['Never have I ~','strong emphasis'],'Mixed Conditionals':['If had V3, would ~','past and present'],'Cleft Sentences':['It is ~ that ~','highlighting'],'Subjunctive Mood':['suggest that he be','demand or advice'],'Ellipsis & Substitution':['so do I / the one','avoid repeating'],'Discourse Cohesion':['hence / albeit','linking ideas']};
function ruleLesson(l,i){
  back=()=>{lessons('grammar');renderHome()};
  const g=grammarData[l][i],pt=PAT[g.t]||[g.t,''];
  const el=sheetPage(`Lesson ${i+1} · ${NAME(l)}`,'Tap the pattern to learn it',
    `<div class="jp-card ${U.rules[l+g.t]?'done':''}"><button class="jp-main" data-a="open"><span class="jp-pat">${pt[0]}</span><span class="jp-mean"><b>${pt[1]}</b><small>${g.t}</small></span></button></div>`);
  wire(el,{open:()=>ruleNote(l,i)});
}
function ruleNote(l,i){
  const list=grammarData[l],g=list[i],n=GN[g.t];
  if(g.mine){
    const x=g.x,done=()=>{U.rules['a1'+g.t]=1;try{const o=JSON.parse(localStorage.getItem('ee-ui'))||{};o.rules=U.rules;localStorage.setItem('ee-ui',JSON.stringify(o))}catch(e){}};
    const el=sheetPage(g.t,'A1 · lesson '+(g.part+1),note('Aasaan Hindi mein',`<p>${H(g.rule)}</p>`)+note('Example',`<p><b>${H(g.ex)}</b></p><button class="nt-link" data-a="say">Suniye</button>`)+
      (x?note('Formula',`<p>${H(x[0])}</p>`)+note('Positive · Negative · Question',`<p>${H(x[1])}</p><p>${H(x[2])}</p><p>${H(x[3])}</p>`)+note('Common mistake',`<p class="nt-bad">✕ ${H(x[4])}</p><p class="nt-good">✓ ${H(x[5])}</p>`)+note('Check yourself',`<p><b>${H(x[6])}</b></p>`+[x[8],x[7],x[9]].map(o=>`<button class="ux-opt" data-a="pick" data-v="${H(o).replace(/"/g,'&quot;')}">${H(o)}</button>`).join('')):'')+
      `<button class="ux-opt" data-a="ok">✓ Samajh gaya</button>`);
    wire(el,{say:()=>speakEn(g.ex),ok:(v,b)=>{done();b.textContent='Saved ✓'},pick:(v,b)=>{if(v===x[7]){b.textContent='✓ '+x[7];done()}else b.textContent='✕ Dobara koshish'}});
    return;
  }
  const el=sheetPage(g.t,`${NAME(l)} · lesson ${i+1} of ${list.length}`,
    (n?`${note('What it means',`<p>${n[0]}</p>`)}${note('When do we use it?',`<ul>${n[1].map(x=>`<li>${x}</li>`).join('')}</ul>`)}${note('How do we make it?',`<table>${n[2].map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`)}
      ${note('Examples',n[3].map((x,k)=>`<button class="nt-line" data-a="say" data-v="${k}">${ic('pronunciation')}<span>${H(x)}</span></button>`).join(''))}
      ${note('Common mistake',`<p class="nt-bad">✕ ${H(n[4])}</p><p class="nt-good">✓ ${H(n[5])}</p>`)}
      ${note('Check yourself',`<p><b>${H(n[6])}</b></p>${n[7].map((o,k)=>`<button class="ux-opt" data-a="pick" data-v="${k}">${H(o)}</button>`).join('')}`)}`:note('Rule',`<p>${g.rule}</p><p>${g.ex}</p>`))+
    `<button class="lb-more" data-a="done">${i+1<list.length?'I understand. Next lesson →':'I understand ✓'}</button>`,
    ()=>ruleLesson(l,i),`Lesson ${i+1}`);
  wire(el,{say:v=>speakEn(n[3][v]),pick:(v,b)=>{const ok=+v===n[8];b.classList.add(ok?'ok':'no');feel(ok)},done:()=>{U.rules[l+g.t]=1;save();E.today().gram=1;E.save();i+1<list.length?ruleLesson(l,i+1):close()}});
}

/* Listening mini task */
function listenTask(){
  back=()=>renderHome();
  const pool=shuffle(vocabData.filter(v=>v.lvl===level()));
  let q=0,score=0;
  const show=()=>{
    if(q===3){day().listen=1;E.save();confetti();return frame(100,`<h2>${score}/3 correct</h2><p class="dim">Listening done for today.</p>`,[['Done',close,'main']])}
    const opts=pool.slice(q*3,q*3+3),right=opts[Math.random()*opts.length|0];
    frame(q/3*100,'<h2>Which sentence did you hear?</h2><div id="ux-opts"></div>',[['Listen',()=>say(right.ex),'main']]);
    let answered=false;
    opts.forEach(o=>{const b=make('button','',o.ex,$('ux-opts'));b.className='ux-opt';b.onclick=()=>{
      if(answered)return;answered=true;const ok=o===right;if(ok)score++;feel(ok);
      $('ux-opts').children[opts.indexOf(right)].classList.add('ok');if(!ok)b.classList.add('no');
      setTimeout(()=>{if(player.classList.contains('show')){q++;show()}},1000)}});
    say(right.ex);
  };
  show();
}

/* Settings */
const panel=make('div','ux-settings');
function openSettings(){
  const seg=(key,list)=>`<div class="ux-seg">${list.map(([v,t])=>`<button data-k="${key}" data-v="${v}" class="${String(SET[key])===String(v)?'on':''}">${t}</button>`).join('')}</div>`;
  const row=(id,title,sub,right)=>`<button class="ux-set" id="${id}"><span><b>${title}</b>${sub?`<small>${sub}</small>`:''}</span>${right}</button>`;
  const sw=on=>`<em class="ux-sw ${on?'on':''}"></em>`;
  const y=panel.scrollTop;
  panel.innerHTML=`<div class="ux-set-in"><div class="ux-top"><button class="ux-round" id="st-x" aria-label="Back">←</button><div><h1>Settings</h1><p>How the app looks and works</p></div></div>
    <h3>Appearance</h3><div class="ux-group">${seg('theme',[['light','Light'],['dark','Dark'],['system','System']])}
      <div class="ux-label">Accent colour</div><div class="ux-sws">${Object.entries(ACCENTS).map(([n,c])=>`<button aria-label="${n}" data-k="accent" data-v="${n}" class="${SET.accent===n?'on':''}" style="background:${c[0]}"></button>`).join('')}</div></div>
    <h3>Learning</h3><div class="ux-group">${row('st-level','Level','You can also change it on Home',`<span class="ux-val">${NAME(level())}</span>`)}
      <div class="ux-label">New words per day</div>${seg('goal',[[5,'5'],[10,'10'],[15,'15']])}
      <div class="ux-label">Audio speed</div>${seg('speed',[[0.7,'Slow'],[0.9,'Normal'],[1.1,'Fast']])}</div>
    <h3>Language</h3><div class="ux-group">${row('st-hindi','Show Hindi meanings','The app is in English. Turn this on if you need help.',sw(SET.hindi))}</div>
    <h3>Feedback</h3><div class="ux-group">${row('st-sound','Sound','On right and wrong answers',sw(SET.sound))}${row('st-vib','Vibration','On right and wrong answers',sw(SET.vibrate))}</div>
    <h3>Account</h3><div class="ux-group">${row('st-acc',currentUser?'Sign Out':'Sign In','','<span class="ux-val">›</span>')}</div></div>`;
  panel.classList.add('show');panel.scrollTop=y;
  const redo=()=>{saveSet();applySettings();renderHome();const top=panel.scrollTop;panel.classList.remove('show');void panel.offsetHeight;openSettings();panel.scrollTop=top}; /* re-show so the background repaints */
  panel.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;SET[k]=k==='goal'||k==='speed'?Number(b.dataset.v):b.dataset.v;redo()});
  $('st-x').onclick=()=>panel.classList.remove('show');
  $('st-level').onclick=()=>{setLevel(LV[(LV.indexOf(level())+1)%LV.length]);redo();lessons('vocab');lessons('grammar')};
  $('st-hindi').onclick=()=>{SET.hindi=!SET.hindi;redo()};
  $('st-sound').onclick=()=>{SET.sound=!SET.sound;redo()};
  $('st-vib').onclick=()=>{SET.vibrate=!SET.vibrate;redo()};
  $('st-acc').onclick=()=>{panel.classList.remove('show');currentUser?doSignOut():openLoginModal()};
}
const gear='<svg class="ux-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.4"/><circle cx="10" cy="17" r="2.4"/></svg>';
const topGear=make('button','ux-gear',gear,$('topbar'));topGear.setAttribute('aria-label','Settings');topGear.onclick=openSettings;
const sideGear=make('button','ux-sidegear',gear+' Settings',$('sidebar'));sideGear.onclick=openSettings;

/* ══════════ EDGE LIBRARY 2.0 ══════════ */
const LB={data:null,view:'home',id:null,mode:'list',filter:'all',chap:'',q:'',n:30,hide:'',card:0,quiz:null,last:''};
let done={},stars={};
try{done=JSON.parse(localStorage.getItem('hb'))||{}}catch(e){}
try{stars=JSON.parse(localStorage.getItem('ee-libstar'))||{};LB.last=localStorage.getItem('lib-last')||''}catch(e){}
const put=(k,v)=>{try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(e){}};
const H=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
/* id: [name, Hindi name, what is inside, how to use it, colour] */
const BOOKS={
 s1:['Daily Sentences','','Complete everyday sentences','Read each sentence, listen, then say it aloud.','#E8553D'],
 s4:['Spoken Patterns','','Sentence patterns with examples','Learn the pattern, then make a new sentence with your own words.','#3B82F6'],
 lt:['Late and In a Hurry','','What to say when you are late','Say the sentences for each situation aloud.','#FF8A3D'],
 s10:['Travel','','Sentences for your journey','Listen to all of them before you travel.','#22B8CF'],
 s11:['At the Doctor','','Talking to a doctor','Learn the sentences about your own problem first.','#2FAE74'],
 s12:['Shopping and Restaurant','','At shops and restaurants','Practise as both the seller and the buyer.','#8B6FE8'],
 s13:['Job Interview','','Important interview answers','Practise in front of a mirror.','#33406B'],
 s14:['Office and Phone','','Talking at the office and on the phone','Say them as if you are on a call.','#D6336C'],
 az:['A to Z Vocabulary','','Words, meanings, synonyms and antonyms','Ten words a day. Learn the synonyms together.','#E8553D'],
 uw:['All Words','','Every word once','Use it to find any word quickly.','#3B82F6'],
 roots:['Root Words','','Learn many words from one root','Understand the root, and all its words become easy.','#2FAE74'],
 s6:['Vocabulary Verbs','','New verbs with examples','Always read the example sentence.','#8B6FE8'],
 s7:['Adjectives','','Words that describe people and things','Use each word to describe someone you know.','#FF8A3D'],
 s5:['500 Verbs','','V1, V2, V3 at a glance','Say all three forms aloud together.','#E8553D'],
 s8:['Phrasal Verbs','','Two-word verbs with examples','Learn the whole sentence, not only the verb.','#3B82F6'],
 s9:['Idioms and Expressions','','English idioms and what they mean','Understand the idea; do not translate word by word.','#8B6FE8'],
 ti:['Thematic Idioms','','Idioms grouped by topic','One topic at a time.','#FF8A3D'],
 ph:['Exam Phrases','','Phrases and questions for exams','Read first, then solve the Questions tab.','#33406B'],
 tv:['Top Vocab Practice','','Multiple-choice word questions','Choose an answer and see the result at once.','#2FAE74']};
const SHELVES=[['Speaking','',['s1','s4','lt','s10','s11','s12','s13','s14']],['Vocabulary','',['az','uw','roots','s6','s7']],['Verbs','',['s5','s8']],['Idioms and exams','',['s9','ti','ph']],['Test yourself','',['tv']]];

function readFrame(doc){
  const out={};
  doc.querySelectorAll('section').forEach(sec=>{
    const id=sec.id;if(!BOOKS[id])return;
    const b={items:[],quiz:[],roots:[],chaps:[]};let chap='';
    sec.querySelectorAll('h3,tr,article,details').forEach(el=>{
      if(el.tagName==='H3'){chap=el.textContent.split('—')[0].trim();return}
      if(el.tagName==='TR'){
        const cells=[...el.cells].filter(c=>!c.classList.contains('act'));if(cells.length<2)return;
        const it={k:id+'-'+cells[0].textContent,en:'',hi:[],mean:'',syn:'',ant:'',ex:[],chap};
        cells.slice(1).forEach((td,i)=>{
          const sp=[...td.querySelectorAll('span')],txt=s=>s.textContent.trim();
          if(i===0){it.en=sp.filter(s=>s.className==='en').map(txt).join(' ')||(sp.length?'':td.textContent.trim());it.hi.push(...sp.filter(s=>s.className==='hi').map(txt));return}
          if(td.querySelector('.hi')){it.hi.push(sp.map(txt).filter(t=>!/^[A-Z]{2,4}$/.test(t)).join(' '));return}
          const t=(sp.length?sp.map(txt).join(' '):td.textContent).trim(),m=t.match(/^(Meaning|Synonyms|Antonyms|Example):\s*(.*)$/);
          if(!t)return;
          if(!m)it.ex.push(t);else if(m[1]==='Meaning')it.mean=m[2];else if(m[1]==='Synonyms')it.syn=m[2];else if(m[1]==='Antonyms')it.ant=m[2];else it.ex.push(m[2]);
        });
        it.hi=it.hi.filter(Boolean).join(' / ');
        it.en=it.en.replace(/^[\s.,;:–—-]+(?=[A-Za-z])/,'');if(it.en){b.items.push(it);if(chap&&!b.chaps.includes(chap))b.chaps.push(chap)}
      }else if(el.tagName==='ARTICLE'){
        const opts=[...el.querySelectorAll('button')];
        if(opts.length)b.quiz.push({q:el.querySelector('b').textContent.replace(/^\d+\.\s*/,''),o:opts.map(o=>o.textContent.replace(/^([A-D]|\d+)\.\s*/,'')),a:opts.findIndex(o=>o.dataset.c==='1'),why:el.querySelector('.r')?.textContent.trim()||''});
        else{const w=el.querySelector('b')?.textContent.trim();if(w)b.items.push({k:id+'-'+w,en:w,hi:[...el.querySelectorAll('li')].map(x=>x.textContent.trim()).join(' / '),mean:'',syn:'',ant:'',ex:[],chap:''})}
      }else{
        const sum=el.querySelector('summary');
        b.roots.push({k:id+'-'+b.roots.length,root:sum.querySelector('b')?.textContent||'',note:[...sum.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(),hi:sum.querySelector('em')?.textContent.replace(/[()]/g,'')||'',
          words:[...el.querySelectorAll('p')].map(p=>({w:p.querySelector('b')?.textContent||'',hi:p.querySelector('em')?.textContent.replace(/^अर्थ:\s*/,'')||'',en:[...p.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').replace(/^\s*\(\d+\)\s*/,'').replace('→','·').trim()}))});
      }
    });
    out[id]=b;
  });
  return out;
}

const root=make('div','ux-lib','',$('page-library'));
const size=id=>{const b=LB.data[id];return b.items.length||b.roots.length||b.quiz.length};
const learned=id=>{const b=LB.data[id];return (b.items.length?b.items:b.roots).filter(x=>done[x.k]).length};
const speakEn=t=>{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-IN';u.rate=SET.speed;speechSynthesis.speak(u)};
const mix=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const spkSvg=()=>ic('pronunciation');

function load(){
  const f=$('lib-frame');
  const grab=()=>{const d=f.contentDocument;if(LB.data||!d||!d.querySelector('section td.act'))return;LB.data=readFrame(d);draw()};
  if(!LB.data){f.addEventListener('load',grab);openLibrary();grab();setTimeout(grab,600);setTimeout(grab,2500)}
  draw();
}

function itemCard(it,id,tag){
  const v=id==='s5'&&it.en.match(/^\(([^)]*)\)\s*(\S+)\s+(\S+)\s+(\S+)$/);
  const title=v?`<div class="lb-v3"><div><small>V1</small><b>${H(v[2])}</b></div><div><small>V2</small><b>${H(v[3])}</b></div><div><small>V3</small><b>${H(v[4])}</b></div></div>`:`<h4 class="lb-en">${H(it.en)}</h4>`;
  const chips=(label,t,c)=>t?`<div class="lb-chips ${c}"><small>${label}</small>${t.split(',').filter(x=>x.trim()).map(x=>`<span>${H(x.trim())}</span>`).join('')}</div>`:'';
  return `<article class="lb-item ${done[it.k]?'done':''}" data-k="${H(it.k)}">${tag?`<em class="lb-tag">${H(tag)}</em>`:''}${title}
    ${it.mean?`<p class="lb-mean">${H(it.mean)}</p>`:''}${it.hi?`<p class="lb-hi">${H(it.hi)}</p>`:''}
    ${it.ex.map(x=>`<p class="lb-ex">${H(x)}</p>`).join('')}${chips('Similar words',it.syn,'syn')}${chips('Opposite words',it.ant,'ant')}
    <div class="lb-row">${it.hi&&!SET.hindi?'<button data-act="hindi">Hindi meaning</button>':''}<button data-act="say" aria-label="Listen">${spkSvg()} Listen</button><button data-act="done">${done[it.k]?'✓ Learned':'Mark learned'}</button><button data-act="star" class="lb-star ${stars[it.k]?'on':''}" aria-label="Save">${stars[it.k]?'★':'☆'}</button></div></article>`;
}

function homeView(){
  const ids=Object.keys(LB.data),all=ids.reduce((n,i)=>n+LB.data[i].items.length,0),quiz=ids.reduce((n,i)=>n+LB.data[i].quiz.length,0);
  const total=ids.reduce((n,i)=>n+(LB.data[i].items.length||LB.data[i].roots.length),0),got=ids.reduce((n,i)=>n+learned(i),0),pct=total?got/total*100:0;
  const last=LB.data[LB.last]?LB.last:'';
  return `<div class="lb-hero"><small>EDGE LIBRARY</small><h1>Your English bookshelf</h1><p>${Object.keys(LB.data).length} books · ${all.toLocaleString('en-IN')} entries · ${quiz} questions</p>
      <div class="lb-prog"><i style="width:${Math.max(pct,1)}%"></i></div><small>${got} learned</small></div>
    <input class="lb-search" id="lb-q" type="search" placeholder="Search a word or sentence" value="${H(LB.q)}">
    <div id="lb-res"></div><div id="lb-shelves">
    <div class="lb-how">${[['1','Choose a book'],['2','Read and listen'],['3','Check with a quiz']].map(s=>`<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>
    ${last?`<button class="lb-resume" data-book="${last}"><span><small>Continue where you stopped</small><b>${BOOKS[last][0]}</b></span><i>→</i></button>`:''}
    ${SHELVES.map(([name,hi,list])=>`<div class="lb-shelf-t"><h2>${name}</h2></div><div class="lb-shelf">${list.filter(i=>LB.data[i]).map(i=>{const b=BOOKS[i],n=size(i),g=learned(i);
      return `<button class="lb-book" data-book="${i}" style="--c:${b[4]}"><div class="lb-cover"><b>${b[0]}</b><em>${n}</em></div><p>${b[2]}</p><div class="lb-prog"><i style="width:${n?g/n*100:0}%"></i></div></button>`}).join('')}</div>`).join('')}
    </div>`;
}

function filtered(){
  const b=LB.data[LB.id],q=LB.q.trim().toLowerCase();
  return b.items.filter(x=>(LB.filter==='all'||(LB.filter==='todo'&&!done[x.k])||(LB.filter==='done'&&done[x.k])||(LB.filter==='star'&&stars[x.k]))
    &&(!LB.chap||x.chap===LB.chap)&&(!q||(x.en+' '+x.hi+' '+x.mean+' '+x.syn+' '+x.ex.join(' ')).toLowerCase().includes(q)));
}
function listHTML(){
  const b=LB.data[LB.id],q=LB.q.trim().toLowerCase();
  if(b.roots.length){
    const list=b.roots.filter(r=>!q||JSON.stringify(r).toLowerCase().includes(q));
    return list.map(r=>`<details class="lb-root" data-k="${r.k}" ${q?'open':''}><summary><b>${H(r.root)}</b><span>${H(r.note.replace(/^\(|\)$/g,''))} <i class="lb-hi"> · ${H(r.hi)}</i></span><em>${r.words.length}</em></summary>
      ${r.words.map(w=>`<div class="lb-word"><button data-act="word" data-w="${H(w.w)}" aria-label="Listen">${spkSvg()}</button><span><b>${H(w.w)}</b><small>${H(w.en)}</small><small class="lb-hi">${H(w.hi)}</small></span></div>`).join('')}
      <div class="lb-row" data-k="${r.k}"><button data-act="done">${done[r.k]?'✓ Learned':'Mark learned'}</button></div></details>`).join('')||'<div class="lb-empty">Nothing found</div>';
  }
  const list=filtered();
  if(!list.length)return '<div class="lb-empty">Nothing here yet</div>';
  return list.slice(0,LB.n).map(x=>itemCard(x,LB.id)).join('')+(list.length>LB.n?`<button class="lb-more" data-act="more">Show more (${list.length-LB.n} left)</button>`:'');
}
function makeQuiz(){
  const b=LB.data[LB.id];
  if(b.quiz.length)return {list:mix(b.quiz).slice(0,10),i:0,score:0,pick:null};
  const meant=b.items.filter(x=>x.mean);
  if(meant.length<4){
    const usable=b.items.map(x=>{const text=x.ex[0]||x.en.replace(/^\([^)]*\)\s*/,''),words=(text.match(/[A-Za-z’']{4,}/g)||[]);return words.length&&text.split(' ').length>2?{text,word:words.sort((p,q)=>q.length-p.length)[0]}:null}).filter(Boolean);
    const all=[...new Set(usable.map(u=>u.word.toLowerCase()))];
    return {list:mix(usable).slice(0,10).map(u=>{const right=u.word.toLowerCase(),o=mix([right,...mix(all.filter(w=>w!==right)).slice(0,3)]);return {q:'Fill the gap: '+u.text.replace(u.word,'_____'),o,a:o.indexOf(right),why:u.text}}),i:0,score:0,pick:null};
  }
  const pool=meant;
  return {list:mix(pool).slice(0,10).map(x=>{const right=x.mean,o=mix([right,...mix([...new Set(pool.map(y=>y.mean))].filter(t=>t!==right)).slice(0,3)]);return {q:x.en,o,a:o.indexOf(right),why:x.ex[0]||''}}),i:0,score:0,pick:null};
}
function quizHTML(){
  const z=LB.quiz||(LB.quiz=makeQuiz()),s=z.list[z.i];
  if(!s)return `<div class="lb-result"><h2>${z.score} / ${z.list.length}</h2><p>${z.score>=z.list.length*.8?'Excellent!':'Read once more and try again.'}</p><button class="lb-more" data-act="again">New quiz</button></div>`;
  return `<p class="lb-count">Question ${z.i+1} / ${z.list.length} · Correct ${z.score}</p><div class="lb-prog"><i style="width:${z.i/z.list.length*100}%"></i></div><h3 class="lb-qq">${H(s.q)}</h3>
    ${s.o.map((o,i)=>`<button class="ux-opt ${z.pick===null?'':i===s.a?'ok':i===z.pick?'no':''}" data-act="pick" data-i="${i}">${H(o)}</button>`).join('')}
    ${z.pick===null?'':`${s.why?`<p class="lb-ex">${H(s.why)}</p>`:''}<button class="lb-more" data-act="qnext">Next question</button>`}`;
}

function bookView(){
  const b=LB.data[LB.id],m=BOOKS[LB.id],n=size(LB.id),g=learned(LB.id);
  const modes=b.items.length?[['list','Read'],['quiz',b.quiz.length?'Questions':'Quiz']]:b.quiz.length?[['quiz','Sawaal']]:[];
  return `<button class="lb-back" data-act="home">← Library</button>
    <div class="lb-head" style="--c:${m[4]}"><h1>${m[0]}</h1><p><b>How to study:</b> ${m[3]}</p>${b.items.length||b.roots.length?`<div class="lb-prog"><i style="width:${n?g/n*100:0}%"></i></div><small>${g} / ${n} learned</small>`:''}</div>
    ${modes.length>1?`<div class="ux-seg">${modes.map(x=>`<button data-act="mode" data-v="${x[0]}" class="${LB.mode===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`:''}
    ${LB.mode!=='quiz'&&(b.items.length||b.roots.length)?`<input class="lb-search" id="lb-q" type="search" placeholder="Search in this book" value="${H(LB.q)}">`:''}
    ${LB.mode!=='quiz'&&b.items.length?`<div class="lb-filters">${[['all','All'],['todo','To learn'],['done','Learned'],['star','Saved']].map(x=>`<button data-act="filter" data-v="${x[0]}" class="${LB.filter===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`:''}
    ${LB.mode!=='quiz'&&b.chaps.length>1?`<div class="lb-filters"><button data-act="chap" data-v="" class="${LB.chap?'':'on'}">All topics</button>${b.chaps.map(c=>`<button data-act="chap" data-v="${H(c)}" class="${LB.chap===c?'on':''}">${H(c)}</button>`).join('')}</div>`:''}
    ${LB.mode==='list'&&b.items.length&&SET.hindi?`<div class="lb-filters lb-test"><small>Test yourself:</small>${[['','Show all'],['en','Hide English'],['hi','Hide Hindi']].map(x=>`<button data-act="hide" data-v="${x[0]}" class="${LB.hide===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`:''}
    <div id="lb-body" class="${LB.hide?'hide-'+LB.hide:''}">${LB.mode==='quiz'?quizHTML():listHTML()}</div>`;
}
function search(){
  const res=$('lb-res'),q=LB.q.trim().toLowerCase();$('lb-shelves').hidden=!!q;
  if(!q){res.innerHTML='';return}
  const hit=[];let total=0;
  for(const id in LB.data){const b=LB.data[id];
    for(const x of b.items)if((x.en+' '+x.hi+' '+x.mean).toLowerCase().includes(q)){total++;if(hit.length<40)hit.push([x,id])}
    for(const r of b.roots)for(const w of r.words)if((w.w+' '+w.hi).toLowerCase().includes(q)){total++;if(hit.length<40)hit.push([{k:r.k+'-'+w.w,en:w.w,hi:w.hi,mean:w.en,syn:'',ant:'',ex:[]},id])}}
  res.innerHTML=`<p class="lb-count">${total} results${total>40?' · showing the first 40':''}</p>`+hit.map(([x,id])=>itemCard(x,id,BOOKS[id][0])).join('')||'';
}
function draw(){
  if(!LB.data){root.innerHTML='<div class="lb-empty">Opening the books…</div>';return}
  root.innerHTML=LB.view==='home'?homeView():bookView();
  const q=$('lb-q');if(q)q.oninput=()=>{LB.q=q.value;LB.n=30;LB.card=0;if(LB.view==='home')search();else $('lb-body').innerHTML=listHTML()};
  if(LB.view==='home'&&LB.q)search();
}
const body=()=>{$('lb-body').innerHTML=LB.mode==='quiz'?quizHTML():listHTML()};
const textOf=k=>{for(const id in LB.data){const x=LB.data[id].items.find(i=>i.k===k);if(x)return x.en.replace(/^\([^)]*\)\s*/,'')}return ''};
root.addEventListener('click',e=>{
  const book=e.target.closest('[data-book]');
  if(book){LB.view='book';LB.id=book.dataset.book;LB.mode=LB.data[LB.id].items.length||LB.data[LB.id].roots.length?'list':'quiz';Object.assign(LB,{filter:'all',chap:'',q:'',n:30,hide:'',card:0,quiz:null,last:LB.id});put('lib-last',LB.id);draw();scrollTo(0,0);return}
  const el=e.target.closest('[data-act]'),item=e.target.closest('.lb-item');
  if(!el){if(item&&LB.hide)item.classList.toggle('show');return}
  const a=el.dataset.act,k=e.target.closest('[data-k]')?.dataset.k;
  if(a==='home'){LB.view='home';LB.q='';draw();scrollTo(0,0)}
  else if(a==='say')speakEn(textOf(k)||el.closest('.lb-item')?.querySelector('.lb-en')?.textContent||'');
  else if(a==='word')speakEn(el.dataset.w);
  else if(a==='done'){done[k]=!done[k];put('hb',done);feel(done[k]);el.textContent=done[k]?'✓ Learned':'Mark learned';el.closest('.lb-item')?.classList.toggle('done',!!done[k]);
    const id=LB.view==='book'&&LB.id,p=root.querySelector('.lb-head .lb-prog i');if(id&&p){const n=size(id),g=learned(id);p.style.width=(n?g/n*100:0)+'%';p.parentNode.nextElementSibling.textContent=g+' / '+n+' learned'}}
  else if(a==='star'){stars[k]=!stars[k];put('ee-libstar',stars);el.classList.toggle('on',stars[k]);el.textContent=stars[k]?'★':'☆'}
  else if(a==='mode'){LB.mode=el.dataset.v;LB.quiz=null;draw()}
  else if(a==='filter'||a==='chap'||a==='hide'){LB[a]=el.dataset.v;LB.n=30;LB.card=0;draw()}
  else if(a==='more'){LB.n+=30;body()}
  else if(a==='hindi'){el.closest('.lb-item').classList.add('hi-on');el.remove()}
  else if(a==='pick'){const z=LB.quiz;if(z.pick!==null)return;z.pick=Number(el.dataset.i);const ok=z.pick===z.list[z.i].a;if(ok)z.score++;feel(ok);body()}
  else if(a==='qnext'){LB.quiz.i++;LB.quiz.pick=null;if(LB.quiz.i===LB.quiz.list.length)confetti();body()}
  else if(a==='again'){LB.quiz=null;body()}
  else if(a==='old'){$('page-library').classList.add('lb-showold');scrollTo(0,0)}
});

/* ══════════ SECTIONS 2.0 ══════════ */
const PREF={};
const store=(k,def)=>{try{return JSON.parse(localStorage.getItem(k))??def}catch(e){return def}};
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const mount=id=>{const page=$('page-'+id);page.classList.add('ux-replaced');return page.querySelector(':scope>.ux-new')||Object.assign(page.appendChild(document.createElement('div')),{className:'ux-new'})};
const hero=(t,hi,how)=>`<div class="sx-hero"><small>${hi}</small><h1>${t}</h1><p>${how}</p></div>`;
const week=()=>[0,1,2,3,4,5,6].map(i=>E.S.days[E.date(Date.now()-i*E.DAY)]||{}).reduce((a,d)=>{for(const k in d)a[k]=(a[k]||0)+d[k];return a},{});
const wire=(el,map)=>{el.onclick=e=>{const b=e.target.closest('[data-a]');if(b&&el.contains(b))map[b.dataset.a](b.dataset.v,b)}};
const stopTalk=()=>window.speechSynthesis&&speechSynthesis.cancel();

/* 1. Listening: real audio */
const SCENES=[
 ['At the Supermarket','Starter',[['Cashier','Hello. How are you today?'],['Shopper','I am fine, thank you.'],['Cashier','Do you want a bag?'],['Shopper','Yes, please. One bag.'],['Cashier','That is five dollars.'],['Shopper','Here you are.']],[['What does the shopper want?',['A bag','A box','A cart'],0],['How much is it?',['Two dollars','Five dollars','Nine dollars'],1]]],
 ['Phone Booking','A1',[['Staff','Good evening, Green Garden restaurant.'],['Caller','Hi, I would like to book a table for four.'],['Staff','Sure. What time?'],['Caller','At eight o’clock tonight.'],['Staff','May I have your name?'],['Caller','It is Ravi.']],[['How many people?',['Two','Four','Six'],1],['What time is the booking?',['Seven','Eight','Nine'],1]]],
 ['News Bulletin','B1',[['Reader','Good morning. Heavy rain is expected in the city this afternoon.'],['Reader','Schools will close one hour early.'],['Reader','Train services are running, but with delays of up to twenty minutes.'],['Reader','People are advised to avoid low-lying roads.']],[['What will schools do?',['Stay closed all day','Close early','Open late'],1],['How long can trains be delayed?',['Up to 20 minutes','About 2 hours','They are cancelled'],0]]],
 ['Academic Lecture','B2',[['Lecturer','Today we look at habit formation.'],['Lecturer','A habit usually begins with a cue, such as a time of day or a place.'],['Lecturer','The cue triggers a routine, and the routine is followed by a reward.'],['Lecturer','To change a habit, it is often easier to keep the cue and replace the routine.']],[['What starts a habit?',['A reward','A cue','A lecture'],1],['What is easier to replace?',['The routine','The cue','The place'],0]]],
 ['Business Meeting','C1',[['Manager','Let us get started. Our main concern is the slipping deadline.'],['Developer','The delay stems from last minute changes to the requirements.'],['Manager','Could we prioritise the core features and defer the rest?'],['Developer','That is feasible, provided the client signs off by Friday.']],[['Why is there a delay?',['Staff shortage','Late requirement changes','Budget cuts'],1],['What is needed by Friday?',['Client approval','A new team','A payment'],0]]]];
let scene=null,sceneText=true,sceneAns={},playing=0;
const heard=store('ee-heard',{});
const speakLine=(t,i,then)=>{const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=SET.speed;u.pitch=i%2?1.2:.9;u.onend=then||null;speechSynthesis.speak(u)};
function playScene(from,all){
  if(!window.speechSynthesis)return toast('Audio does not work in this browser');
  stopTalk();const run=++playing,lines=SCENES[scene][2];
  const go=i=>{if(run!==playing||i>=lines.length)return;document.querySelectorAll('.sx-line').forEach((l,j)=>l.classList.toggle('on',j===i));speakLine(lines[i][1],i,all?()=>go(i+1):null)};
  go(from);
}
function listening(){
  const el=mount('listening');
  if(scene===null)el.innerHTML=hero('Listening','LISTEN AND UNDERSTAND','Choose a dialogue, listen, then answer the questions.')+SCENES.map((s,i)=>`<button class="ux-task ${heard[i]?'done':''}" data-a="open" data-v="${i}">${badge(heard[i]?'check':'listening')}<span><b>${s[0]}</b><small>${s[1]} · ${s[2].length} lines · ${s[3].length}questions</small></span>›</button>`).join('');
  else{const s=SCENES[scene];
    el.innerHTML=`<button class="lb-back" data-a="back">← Dialogues</button>`+hero(s[0],s[1],'First listen without reading. Then show the text and listen again.')+
    `<div class="lb-row"><button data-a="all">Play all</button><button data-a="stop">Stop</button><button data-a="text">${sceneText?'Hide text':'Show text'}</button></div>
    <div class="sx-lines ${sceneText?'':'hide'}">${s[2].map((l,i)=>`<button class="sx-line" data-a="line" data-v="${i}"><small>${l[0]}</small><span>${l[1]}</span></button>`).join('')}</div>
    <h2 class="sx-h">Questions</h2>${s[3].map((q,n)=>`<div class="sx-card"><b>${q[0]}</b>${q[1].map((o,i)=>`<button class="ux-opt ${sceneAns[n]===undefined?'':i===q[2]?'ok':i===sceneAns[n]?'no':''}" data-a="ans" data-v="${n}.${i}">${o}</button>`).join('')}</div>`).join('')}`}
  wire(el,{open:v=>{scene=+v;sceneText=false;sceneAns={};listening();scrollTo(0,0)},back:()=>{playing++;stopTalk();scene=null;listening()},all:()=>playScene(0,true),stop:()=>{playing++;stopTalk()},line:v=>playScene(+v,false),
    text:(v,b)=>{sceneText=!sceneText;b.textContent=sceneText?'Hide text':'Show text';el.querySelector('.sx-lines').classList.toggle('hide',!sceneText)},
    ans:v=>{const[n,i]=v.split('.').map(Number);if(sceneAns[n]!==undefined)return;sceneAns[n]=i;feel(i===SCENES[scene][3][n][2]);
      if(Object.keys(sceneAns).length===SCENES[scene][3].length){heard[scene]=1;keep('ee-heard',heard);E.today().listen=1;E.save();confetti()}const y=scrollY;listening();scrollTo(0,y)}});
}

/* 2. Pronunciation: every card opens */
const SOUNDS=[
 ['Vowel Sounds','VOWELS','/iː/ sheep|/ɪ/ ship|/ʊ/ book|/uː/ food|/e/ bed|/ə/ about|/ɜː/ bird|/ɔː/ door|/æ/ cat|/ʌ/ cup|/ɑː/ car|/ɒ/ hot'],
 ['Consonant Sounds','CONSONANTS','/p/ pen|/b/ bag|/t/ tea|/d/ dog|/k/ key|/g/ go|/f/ fish|/v/ van|/θ/ think|/ð/ this|/s/ sun|/z/ zoo|/ʃ/ shoe|/ʒ/ vision|/h/ hat|/tʃ/ chair|/dʒ/ job|/m/ man|/n/ now|/ŋ/ sing|/l/ leg|/r/ red|/w/ wet|/j/ yes'],
 ['Minimal Pairs','SIMILAR SOUNDS','ship / sheep|bit / beat|live / leave|full / fool|bed / bad|cat / cut|fan / van|think / sink|then / den|very / berry|wine / vine|sip / ship'],
 ['Word Stress','WHERE TO STRESS','PHO-to-graph photograph|pho-TOG-ra-phy photography|pho-to-GRAPH-ic photographic|RE-cord (noun) record|to-DAY today|IM-por-tant important|de-VEL-op develop|COM-fort-a-ble comfortable'],
 ['Connected Speech','LINKING WORDS','What are you doing?|I am going to call him.|Pick it up.|Did you eat yet?|Want to come with us?|Let me know.']];
let sound=null;
function hearCheck(word,out){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R){out.textContent='Speaking check does not work in this browser. Open it in Chrome.';return}
  const r=new R();r.lang='en-IN';out.textContent='Speak now…';
  r.onresult=e=>{const got=e.results[0][0].transcript,clean=t=>t.toLowerCase().replace(/[^a-z ]/g,'').trim(),ok=clean(got)===clean(word);out.textContent=(ok?'Correct! ':'You said: ')+got;feel(ok);if(ok){E.today().say++;E.save()}};
  r.onerror=()=>out.textContent='No microphone. Please check the permission.';
  try{r.start()}catch(e){out.textContent='The microphone did not start.'}
}
function pronunciation(){
  const el=mount('pronunciation');
  if(sound===null)el.innerHTML=hero('Pronunciation','SPEAK CLEARLY','Listen, repeat, then check with the microphone.')+SOUNDS.map((s,i)=>`<button class="ux-task" data-a="open" data-v="${i}">${badge('pronunciation')}<span><b>${s[0]}</b><small>${s[1]} · ${s[2].split('|').length} examples</small></span>›</button>`).join('');
  else{const s=SOUNDS[sound];
    el.innerHTML=`<button class="lb-back" data-a="back">← Sounds</button>`+hero(s[0],s[1],'Press Listen, then press Speak and say the same word.')+s[2].split('|').map(x=>{
      let label=x,say=x;const m=x.match(/^(\/[^/]+\/) (.+)$/);if(m){label=`<em>${m[1]}</em> ${m[2]}`;say=m[2]}else if(sound===3){const i=x.lastIndexOf(' ');label=`<em>${x.slice(0,i)}</em> ${x.slice(i+1)}`;say=x.slice(i+1)}
      return `<div class="sx-card sx-sound"><b>${label}</b><div class="lb-row"><button data-a="say" data-v="${say.replace(' / ',', ')}">Listen</button><button data-a="try" data-v="${say}" ${sound===2?'hidden':''}>Speak</button></div><small class="sx-out" aria-live="polite"></small></div>`}).join('')}
  wire(el,{open:v=>{sound=+v;pronunciation();scrollTo(0,0)},back:()=>{sound=null;pronunciation()},say:v=>speakEn(v),try:(v,b)=>hearCheck(v,b.closest('.sx-card').querySelector('.sx-out'))});
}

/* 3. Conversation + honest course checklist */
const TALKS=[
 ['Introducing yourself',[['Hi! What is your name?',['My name is Ravi.','Me Ravi name.']],['Nice to meet you. Where are you from?',['I am from India.','I from India am.']],['What do you do?',['I am a student.','I doing student.']]]],
 ['At a shop',[['Hello, can I help you?',['Yes, I am looking for a shirt.','Yes, I looking shirt.']],['What size do you need?',['Medium, please.','Size is needing medium.']],['It costs ten dollars.',['Can you give me a discount?','You discount give?']]]],
 ['At the doctor',[['What seems to be the problem?',['I have a headache.','I am having head pain is.']],['Since when?',['Since yesterday.','From yesterday since.']],['Any fever?',['Yes, a mild fever.','Yes, fever is coming mild.']]]],
 ['Interview',[['Tell me about yourself.',['I am a hardworking and curious person.','Myself is very hardworking.']],['Why do you want this job?',['I want to learn and grow here.','I am wanting job for growing.']],['When can you join?',['I can join next week.','I can able to join next week.']]]]];
let talk=null,turn=0,log=[],tried=false;
const doneLessons=store('ee-course',{});
function lessonsPage(){
  const el=mount('lessons');
  if(talk!==null){const t=TALKS[talk][1],q=t[turn];
    el.innerHTML=`<button class="lb-back" data-a="back">← Conversation</button>`+hero(TALKS[talk][0],'SPEAKING','Choose the correct English reply.')+log.map(m=>`<div class="sx-msg ${m[0]}">${m[1]}</div>`).join('')+
      (q?`<div class="sx-msg ai">${q[0]}</div>${(tried?q[1]:(q.o||(q.o=mix(q[1])))).map(o=>`<button class="ux-opt" data-a="pick" data-v="${q[1].indexOf(o)}">${o}</button>`).join('')}<div class="lb-row"><button data-a="say">Hear the question</button></div>`:`<div class="lb-empty">Conversation complete.</div><button class="lb-more" data-a="again">Try again</button>`);
  }else{
    const lv=level(),list=lessonsData[lv]||[],n=list.filter(l=>doneLessons[lv+l.n]).length;
    el.innerHTML=hero('Conversation','SPEAKING','Practise with role-play, and track your course below.')+TALKS.map((t,i)=>`<button class="ux-task" data-a="open" data-v="${i}">${badge('lessons')}<span><b>${t[0]}</b><small>${t[1].length} replies</small></span>›</button>`).join('')+
      `<h2 class="sx-h">Course checklist</h2>${chips()}<div class="lb-prog"><i style="width:${list.length?n/list.length*100:0}%;--c:var(--rose)"></i></div><p class="sx-note">${n} / ${list.length} done. Tick a lesson after you study it.</p>`+
      list.map(l=>`<button class="ux-task ${doneLessons[lv+l.n]?'done':''}" data-a="tick" data-v="${l.n}">${badge(doneLessons[lv+l.n]?'check':'syllabus')}<span><b>${l.t}</b><small>${l.d}</small></span></button>`).join('');
    bindChips(el,lessonsPage);
  }
  wire(el,{open:v=>{talk=+v;turn=0;log=[];tried=false;lessonsPage();scrollTo(0,0)},back:()=>{talk=null;lessonsPage()},again:()=>{turn=0;log=[];lessonsPage()},say:()=>speakEn(TALKS[talk][1][turn][0]),
    pick:(v,b)=>{const q=TALKS[talk][1][turn];if(+v===0){log.push(['ai',q[0]],['me',q[1][0]]);turn++;tried=false;feel(true);lessonsPage();el.lastElementChild.scrollIntoView({block:'nearest'})}else{b.classList.add('no');feel(false)}},
    tick:v=>{const k=level()+v;doneLessons[k]=!doneLessons[k];keep('ee-course',doneLessons);const y=scrollY;lessonsPage();scrollTo(0,y)}});
}

/* 4. Dashboard, from real activity */
function dashboard(){
  const el=mount('dashboard'),cards=Object.values(E.S.cards),w=week(),d=E.today(),lib=Object.values(done).filter(Boolean).length;
  const days=[6,5,4,3,2,1,0].map(i=>{const t=Date.now()-i*E.DAY,x=E.S.days[E.date(t)]||{};return [new Date(t).toLocaleDateString('en',{weekday:'short'}),(x.new||0)+(x.rev||0)+(x.say||0)]}),max=Math.max(1,...days.map(x=>x[1]));
  const strong=cards.filter(c=>c.box>=2).length,weak=Object.entries(E.S.cards).filter(([,c])=>c.miss).sort((a,b)=>b[1].miss-a[1].miss).slice(0,5);
  el.innerHTML=hero('Your progress','MY STUDY',`${E.streak()} day streak · today ${(d.new||0)+(d.rev||0)} words`)+
    `<div class="sx-stats">${[[cards.length,'Words learned'],[strong,'Strong words'],[E.due().length,'To review'],[lib,'Library entries'],[Object.keys(heard).length,'Dialogues'],[Object.values(doneLessons).filter(Boolean).length,'Course lessons']].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
    <h2 class="sx-h">Last 7 days</h2><div class="sx-card sx-bars">${days.map(x=>`<div><b>${x[1]||''}</b><i style="height:${x[1]/max*90+3}px"></i><span>${x[0]}</span></div>`).join('')}</div>
    <h2 class="sx-h">Weak words</h2><div class="sx-card">${weak.length?weak.map(x=>`<div class="sx-weak"><b>${H(x[0])}</b><span>${x[1].miss} times missed</span></div>`).join('')+'<button class="lb-more" data-a="review">Review now</button>':'None yet. Words you get wrong in Review appear here.'}</div>`;
  wire(el,{review:()=>goPage('srs')});
}

/* 5. Goals that fill themselves, and stay after reload */
const GOALS={words:['New words this week',30,()=>week().new||0],rev:['Reviews this week',40,()=>week().rev||0],listen:['Dialogues heard',3,()=>Object.keys(heard).length]};
goalsData=store('ee-goals',[]);
function goals(){
  const el=mount('goals');
  el.innerHTML=hero('My Goals','TARGETS','The top goals fill by themselves. Add your own below.')+Object.values(GOALS).map(g=>{const v=g[2]();return `<div class="sx-card"><div class="sx-weak"><b>${g[0]}</b><span>${Math.min(v,g[1])} / ${g[1]}</span></div><div class="lb-prog"><i style="width:${Math.min(100,v/g[1]*100)}%;--c:var(--green)"></i></div></div>`}).join('')+
    `<h2 class="sx-h">My goals</h2>${goalsData.map((g,i)=>`<div class="sx-card sx-goal"><button data-a="tick" data-v="${i}" class="${g.done?'on':''}" aria-label="Done">${g.done?'✓':''}</button><span>${H(g.text)}</span><button data-a="del" data-v="${i}" aria-label="Delete">✕</button></div>`).join('')}
    <input class="lb-search" id="sx-goal" placeholder="Example: speak for 10 minutes daily"><button class="lb-more" data-a="add">Add goal</button>`;
  const save=()=>{keep('ee-goals',goalsData);goals()};
  wire(el,{tick:v=>{goalsData[v].done=!goalsData[v].done;save()},del:v=>{goalsData.splice(v,1);save()},add:()=>{const t=$('sx-goal').value.trim();if(t){goalsData.push({text:t,done:false});save()}}});
}

/* 6. Notes are saved */
notesData.splice(0,notesData.length,...store('ee-notes',notesData.slice()));
for(const name of ['addNote','deleteNote']){const old=window[name];if(old)window[name]=(...a)=>{old(...a);keep('ee-notes',notesData)}}

/* 7. Reading: listen to the passage */
const oldPassage=window.renderReadingPassage;
window.renderReadingPassage=(...a)=>{oldPassage(...a);
  const page=$('page-reading'),p=(readingData[readingLevel]||[])[readingPassageIdx];page.querySelector('.sx-audio')?.remove();if(!p)return;
  const bar=document.createElement('div');bar.className='lb-row sx-audio';bar.innerHTML='<button data-a="play">Play passage</button><button data-a="stop">Stop</button>';
  $('reading-level-tabs').after(bar);wire(bar,{play:()=>speakEn(p.text),stop:stopTalk});
};

/* Community: say plainly that these messages are samples */
$('page-community').insertAdjacentHTML('afterbegin','<div class="sx-warn"><b>Sample chat:</b> these messages are examples, not real people. Your message is visible only on this phone. A real chat needs a server.</div>');

/* 8. Profile shows the same real numbers */
const profile=()=>{$('profile-streak').textContent=E.streak();$('profile-words').textContent=Object.keys(E.S.cards).length};
const PAGES2={listening,pronunciation,lessons:lessonsPage,dashboard,goals,profile};

/* Bottom tabs and menu sheet (phone) */
const tabs=make('nav','ux-tabs',[['home','Home'],['vocab','Words'],['grammar','Grammar'],['srs','Review'],['menu','Menu']].map(t=>`<button data-t="${t[0]}"><i class="ux-emo" aria-hidden="true">${t[0]==='menu'?ic('menu'):art(t[0])}</i>${t[1]}</button>`).join(''));
const sheet=make('div','ux-sheet','<div></div>');
sheet.onclick=e=>{if(e.target===sheet)sheet.classList.remove('show')};
function openMenu(){
  const panel=sheet.firstChild;panel.innerHTML='';
  const items=[...document.querySelectorAll('#sidebar .sb-item')];
  const group=(title,ids)=>{make('h3','',title,panel);const g=make('div','','',panel);g.className='ux-apps';
    ids.forEach(id=>{const src=items.find(x=>x.dataset.page===id);if(!src)return;
      const b=make('button','',`${badge(id,'lg')}${src.querySelector('.sb-item-label').firstChild.textContent}`,g);
      b.onclick=()=>{sheet.classList.remove('show');src.click()}})};
  group('Learn',['library','phrases','reading','listening','lessons','pronunciation','alphabet','syllabus']);
  group('Practise',['quiz','pro','timer','community']);
  group('You',['dashboard','goals','notes','profile']);
  const a=make('div','','',panel);a.className='ux-acts';a.style.marginTop='16px';
  
  make('button','',gear+' Settings',a).onclick=()=>{sheet.classList.remove('show');openSettings()};
  sheet.classList.add('show');
}
const sync=id=>tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===id||(b.dataset.t==='menu'&&!['home','vocab','grammar','srs'].includes(id))));
tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>b.dataset.t==='menu'?openMenu():goPage(b.dataset.t));

const oldGo=goPage;
goPage=id=>{playing++;stopTalk();oldGo(id);if(PAGES2[id])PAGES2[id]();if(id==='library'){LB.view='home';LB.q='';$('page-library').classList.remove('lb-showold');load()}panel.classList.remove('show');sheet.classList.remove('show');player.classList.remove('show');if(id==='home')renderHome();if(id==='srs')renderReview();if(mode[id])lessons(id);sync(id);scrollTo({top:0,behavior:'instant'})};
for(const name of ['loginUser','applyAssessLevel']){const old=window[name];window[name]=(...a)=>{old(...a);renderHome()}}
renderHome();renderReview();lessons('vocab');lessons('grammar');sync('home');

const EMOJI=/(?![©®™✓✕★☆▶◀⏸⏹↗↩↪‼])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{20E3}\u{2726}]/gu;
const BUTTON_ICON={'🔊':'pronunciation','🔍':'search','🎧':'listening'};
const strip=t=>t.replace(EMOJI,'').replace(/ {2,}/g,' ').replace(/^ (?=\S)/,'');
function cleanText(n){
  const t=n.nodeValue,el=n.parentElement;
  if(!el||/^(SCRIPT|STYLE|TEXTAREA)$/.test(el.tagName)||el.closest('.ux-badge,.ux-emo'))return;
  EMOJI.lastIndex=0;if(!EMOJI.test(t))return;
  const out=strip(t);
  if(!out.trim()&&el.childNodes.length===1){
    if(el.closest('button')){
      const k=Object.keys(BUTTON_ICON).find(e=>t.includes(e));
      el.setAttribute('aria-label',el.getAttribute('aria-label')||el.title||k&&BUTTON_ICON[k]||'button');
      if(el.ownerDocument===document&&k){el.innerHTML=ic(BUTTON_ICON[k]);return}
      n.nodeValue=k==='🔊'?'Listen':k==='🔍'?'Search':'✕';return;
    }
    el.style.display='none';
  }
  n.nodeValue=out;
}
function clean(root){
  if(root.nodeType===3)return cleanText(root);
  if(root.nodeType!==1)return;
  const w=root.ownerDocument.createTreeWalker(root,4),list=[];
  while(w.nextNode())list.push(w.currentNode);
  list.forEach(cleanText);
  [root,...root.querySelectorAll('[placeholder]')].forEach(e=>{const p=e.getAttribute&&e.getAttribute('placeholder');if(p){const c=strip(p);if(c!==p)e.setAttribute('placeholder',c)}});
}
function watch(doc){
  clean(doc.body);
  new MutationObserver(list=>list.forEach(m=>m.type==='characterData'?cleanText(m.target):m.addedNodes.forEach(clean))).observe(doc.body,{subtree:true,childList:true,characterData:true});
}
watch(document);
const frameEl=$('lib-frame');
const watchFrame=()=>{const d=frameEl.contentDocument;if(d&&d.body&&!d.body.dataset.clean){d.body.dataset.clean=1;watch(d)}};
frameEl.addEventListener('load',watchFrame);
});
