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
