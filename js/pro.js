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
box.hidden=true;box.append(body,bar);
const show=(...n)=>body.replaceChildren(...n);
function meter(label,n,max){const p=el('progress');p.max=max;p.value=Math.min(n,max);const d=el('div',null,'pro-card');d.append(el('b',`${label}: ${n}/${max}`),p);return d}
function home(){
  const t=today(),d=due().length;
  show(el('h2','Aaj ka goal'),el('p',`Streak: ${streak()} din`),meter('Naye words',t.new,10),meter('Sentences bolna',t.say,5),meter('Review',t.rev,t.rev+d||1),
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
  show(el('h2','Speaking practice'),el('h3',v.ex),btn('Pehle suniye',()=>say(v.ex)),R?mic:el('p','Is browser mein mic feature nahi hai. Chrome use kijiye.'),out,btn('Agla sentence',speak));
}
function stats(){
  const c=Object.entries(S.cards),weak=c.filter(x=>x[1].miss).sort((a,b)=>b[1].miss-a[1].miss).slice(0,8);
  const week=[6,5,4,3,2,1,0].map(i=>{const d=S.days[date(Date.now()-i*DAY)];return d?d.new+d.rev+d.say:0});
  const chart=el('div',null,'pro-chart'),max=Math.max(...week,1);
  week.forEach(n=>{const b=el('i',n);b.style.height=20+n/max*80+'px';chart.append(b)});
  show(el('h2','Progress'),meter('Words seekhe',c.length,words().length),el('p',`Pakke ho gaye: ${c.filter(x=>x[1].box===3).length}`),el('h3','Pichhle 7 din'),chart,
    el('h3','Kamzor words'),el('p',weak.length?weak.map(x=>x[0]).join(', '):'Abhi koi nahi'),
    el('p','Agla kadam: '+(due().length?'review poora kijiye':today().new<10?'naye words seekhiye':'speaking practice kijiye')));
}
[['Home',home],['Seekhein',()=>study(false)],['Bolein',speak],['Progress',stats],['Band',()=>box.hidden=true]].forEach(x=>bar.append(btn(x[0],x[1])));
addEventListener('DOMContentLoaded',()=>{
  document.body.append(box,btn('🚀 Pro',()=>{box.hidden=false;home()},'pro-fab'));
});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
})();
